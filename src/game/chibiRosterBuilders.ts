import * as THREE from 'three';
import type { ChibiArticulatedJoints } from './chibiAnimations';
import type { ChibiMaterialSet } from './chibiMaterials';
import {
  addOpenFaceHairShell,
  addStandardAnimeBangs,
  createChibiSculptedHead,
  createContouredTorso,
  createCurvedHairSpike,
  createFeatheredWing,
  createFlaredSkirt,
  createRibbonBow,
  createSculptedChibiBoot,
  createSculptedHand,
  createSculptedLimbSegment,
} from './chibiPrimitives';

function attachStandardLeg(
  legGrp: THREE.Group,
  shinGrp: THREE.Group,
  thighMat: THREE.Material,
  bootMat: THREE.Material,
  soleMat: THREE.Material,
  trimMat: THREE.Material,
  cuffHeight = 0.18,
  slim = false,
  stockingMat?: THREE.Material
): void {
  const rTop = slim ? 0.072 : 0.082;
  const rBot = slim ? 0.058 : 0.066;
  const hipBall = new THREE.Mesh(new THREE.SphereGeometry(rTop * 0.96, 12, 10), thighMat);
  legGrp.add(hipBall);

  const thigh = createSculptedLimbSegment(rTop, rBot, 0.24, thighMat);
  legGrp.add(thigh);

  if (stockingMat) {
    const garter = new THREE.Mesh(new THREE.TorusGeometry(rBot + 0.008, 0.012, 6, 14), trimMat);
    garter.rotation.x = Math.PI / 2;
    garter.position.y = -0.14;
    legGrp.add(garter);

    const shinSkin = createSculptedLimbSegment(rBot, rBot * 0.88, 0.12, stockingMat);
    shinGrp.add(shinSkin);
  } else {
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), bootMat);
    kneePad.scale.set(0.95, 1.0, 1.12);
    kneePad.position.z = 0.012;
    shinGrp.add(kneePad);
  }

  const boot = createSculptedChibiBoot(bootMat, soleMat, trimMat, cuffHeight);
  boot.position.y = stockingMat ? -0.04 : -0.02;
  shinGrp.add(boot);
}

// ============================================================================
// 1. AKACHI — Jeet Kune Do Martial Artist
// ============================================================================
export function buildAkachiChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // Martial pants hip & knotted black sash belt with hanging ends
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.215, 0.16, 16), mats.outfitPrimary);
  hip.position.y = 0.04;
  pelvis.add(hip);

  const waistBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.212, 0.068, 18), mats.leather);
  waistBelt.position.y = 0.05;
  pelvis.add(waistBelt);

  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.leather);
  knot.position.set(0.03, 0.05, 0.21);
  pelvis.add(knot);

  for (const side of [-1, 1] as const) {
    const tail = new THREE.Group();
    tail.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    tail.position.set(0.03 + side * 0.045, 0.03, 0.2);
    const sashEnd = createCurvedHairSpike(0.042, 0.28, 0.018, side * 0.05, 0.04, mats.leather);
    sashEnd.position.y = -0.14;
    sashEnd.rotation.set(Math.PI + 0.12, 0, side * 0.2);
    tail.add(sashEnd);
    pelvis.add(tail);
    if (side === -1) joints.cloakL = tail;
    else joints.cloakR = tail;
  }

  // Charcoal Kung-Fu Gi torso with high mandarin collar & golden frog buttons
  const torsoGrp = createContouredTorso(mats.outfitPrimary, mats.skin, mats.trimGold, false);
  torso.add(torsoGrp);

  for (let i = 0; i < 4; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.016, 0.024), mats.trimGold);
    bar.position.set(0, 0.36 - i * 0.075, 0.185 - Math.abs(i - 1.5) * 0.01);
    torso.add(bar);
  }
  const hemPipe = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.014, 8, 20), mats.trimGold);
  hemPipe.rotation.x = Math.PI / 2;
  hemPipe.position.y = 0.03;
  torso.add(hemPipe);

  // Tousled dark spiky hair
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.0, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const akachiSpikes: Array<[number, number, number, number, number, number, number]> = [
    [0, 0.72, 0.02, 0.15, 0.28, 0, -0.18],
    [-0.2, 0.67, -0.04, 0.14, 0.26, 0.5, -0.25],
    [0.2, 0.67, -0.04, 0.14, 0.26, -0.5, -0.25],
    [-0.32, 0.52, -0.14, 0.13, 0.26, 0.85, -0.35],
    [0.32, 0.52, -0.14, 0.13, 0.26, -0.85, -0.35],
    [0, 0.5, -0.35, 0.18, 0.3, 0, -0.95],
    [-0.22, 0.34, -0.34, 0.14, 0.28, 0.42, -1.15],
    [0.22, 0.34, -0.34, 0.14, 0.28, -0.42, -1.15],
  ];
  for (const [sx, sy, sz, sw, sh, rz, rx] of akachiSpikes) {
    const sp = createCurvedHairSpike(sw, sh, sw * 1.1, -rz * 0.04, -0.05, mats.hair);
    sp.position.set(sx, sy, sz);
    sp.rotation.set(rx, 0, rz);
    headGroup.add(sp);
  }

  // Sleeved upper arms + white wrapped martial forearm bandages & taped fists
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), mats.outfitPrimary));
    armGrp.add(createSculptedLimbSegment(0.068, 0.058, 0.22, mats.outfitPrimary));
    const sleeveTrim = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.012, 6, 14), mats.trimGold);
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.y = -0.2;
    armGrp.add(sleeveTrim);

    fGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), mats.whiteFabric));
    fGrp.add(createSculptedLimbSegment(0.056, 0.048, 0.2, mats.whiteFabric));
    const hand = createSculptedHand(mats.whiteFabric, mats.trimGold, side, true);
    hand.position.y = -0.2;
    fGrp.add(hand);
  }

  // Loose martial pants + white ankle wraps + black-and-gold sneakers
  attachStandardLeg(legL, shinL, mats.outfitPrimary, mats.leather, mats.trimGold, mats.whiteFabric, 0.17);
  attachStandardLeg(legR, shinR, mats.outfitPrimary, mats.leather, mats.trimGold, mats.whiteFabric, 0.17);

  return { headMesh: faceMesh };
}

// ============================================================================
// 2. ANGELA — Seraphic Angel with Feathered Wings & Halo
// ============================================================================
export function buildAngelaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // White & gold corset dress + flared side-slit skirt panels
  const skirt = createFlaredSkirt(mats.whiteFabric, mats.trimGold, 0.185, 0.31, 0.3);
  pelvis.add(skirt);

  const waistChain = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.018, 8, 22), mats.trimGold);
  waistChain.rotation.x = Math.PI / 2;
  waistChain.position.y = 0.075;
  pelvis.add(waistChain);

  const frontMedallion = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), mats.emissiveAccent);
  frontMedallion.position.set(0, 0.07, 0.2);
  pelvis.add(frontMedallion);

  for (const side of [-1, 1] as const) {
    const flap = new THREE.Group();
    flap.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    flap.position.set(side * 0.15, 0.04, -0.08);
    const panel = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.44, 6), mats.whiteFabric);
    panel.scale.set(1.1, 1.0, 0.22);
    panel.position.y = -0.22;
    panel.rotation.set(0.24, side * 0.3, Math.PI + side * 0.16);
    flap.add(panel);
    pelvis.add(flap);
    if (side === -1) joints.cloakL = flap;
    else joints.cloakR = flap;
  }

  const torsoGrp = createContouredTorso(mats.whiteFabric, mats.skin, mats.trimGold, true);
  torso.add(torsoGrp);

  // Gold bodice waist sash trim + chest gem
  const bodiceGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), mats.emissiveAccent);
  bodiceGem.position.set(0, 0.34, 0.192);
  torso.add(bodiceGem);

  // Articulated Feathered Angelic Wings (`wingL` / `wingR`)
  const wingL = createFeatheredWing(mats.whiteFabric, mats.trimGold, -1);
  const wingR = createFeatheredWing(mats.whiteFabric, mats.trimGold, 1);
  torso.add(wingL, wingR);
  joints.wingL = wingL;
  joints.wingR = wingR;

  // Long blonde wavy hair + Winged Gold Tiara + Luminous Halo
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.05, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  // Winged Golden Tiara
  const tiaraBand = new THREE.Mesh(new THREE.TorusGeometry(0.355, 0.016, 8, 28, Math.PI * 1.15), mats.trimGold);
  tiaraBand.rotation.set(Math.PI / 2 - 0.15, 0, -Math.PI * 0.075);
  tiaraBand.position.set(0, 0.48, 0.02);
  headGroup.add(tiaraBand);
  for (const side of [-1, 1] as const) {
    const tWing = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.18, 5), mats.trimGold);
    tWing.position.set(side * 0.37, 0.48, 0.04);
    tWing.rotation.set(-0.35, 0, side * -0.55);
    headGroup.add(tWing);
  }

  // Floating Sacred Halo
  const halo = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.022, 10, 28), mats.emissiveAccent);
  halo.rotation.x = Math.PI / 2 - 0.18;
  halo.position.set(0, 0.84, -0.08);
  headGroup.add(halo);

  // Long flowing wavy golden back hair (`hairTail`)
  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.28, -0.32);
  for (const [hx, hw, hl, rz] of [
    [-0.18, 0.14, 0.56, -0.14],
    [0, 0.18, 0.62, 0],
    [0.18, 0.14, 0.56, 0.14],
  ]) {
    const lock = createCurvedHairSpike(hw, hl, 0.08, rz * 0.2, -0.08, mats.hair);
    lock.position.set(hx, -0.26, -0.02);
    lock.rotation.set(Math.PI - 0.14, 0, rz);
    hairTail.add(lock);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // Sheer bell-sleeves & gentle open hands
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mats.whiteFabric));
    armGrp.add(createSculptedLimbSegment(0.056, 0.048, 0.22, mats.skin));
    const bellSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 12, 1, true), mats.whiteFabric);
    bellSleeve.position.y = -0.11;
    fGrp.add(bellSleeve);
    const hand = createSculptedHand(mats.skin, mats.trimGold, side, false);
    hand.position.y = -0.2;
    fGrp.add(hand);
  }

  attachStandardLeg(legL, shinL, mats.skin, mats.whiteFabric, mats.trimGold, mats.trimGold, 0.19, true, mats.whiteFabric);
  attachStandardLeg(legR, shinR, mats.skin, mats.whiteFabric, mats.trimGold, mats.trimGold, 0.19, true, mats.whiteFabric);

  return { headMesh: faceMesh };
}

// ============================================================================
// 3. AYUMI — Black Cat Witch on Flying Broomstick
// ============================================================================
export function buildAyumiChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // Starry purple witch tunic skirt + curved black cat tail
  const skirt = createFlaredSkirt(mats.outfitPrimary, mats.trimGold, 0.18, 0.29, 0.24);
  pelvis.add(skirt);

  const catTailGrp = new THREE.Group();
  catTailGrp.name = 'chibi_hairTail';
  catTailGrp.position.set(0, 0.04, -0.2);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.08, 0.12, -0.22),
    new THREE.Vector3(-0.04, 0.34, -0.3),
    new THREE.Vector3(0.06, 0.44, -0.22),
  ]);
  const tailMesh = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 16, 0.032, 8, false), mats.skin);
  catTailGrp.add(tailMesh);
  pelvis.add(catTailGrp);
  joints.hairTail = catTailGrp;

  // Flying Wooden Witch Broomstick cleanly beneath pelvis/skirt
  const broomGrp = new THREE.Group();
  broomGrp.position.set(0, -0.17, 0.04);
  broomGrp.rotation.x = -0.1;
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.034, 1.46, 10), mats.leather);
  shaft.rotation.x = Math.PI / 2;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.016, 8, 14), mats.trimGold);
  collar.position.z = -0.44;
  const bristle = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.44, 14), mats.trimGold);
  bristle.rotation.x = -Math.PI / 2;
  bristle.position.z = -0.66;
  const frontStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.052, 0), mats.emissiveAccent);
  frontStar.position.z = 0.74;
  broomGrp.add(shaft, collar, bristle, frontStar);
  pelvis.add(broomGrp);

  // Starry Purple Witch Capelet Torso
  const torsoGrp = createContouredTorso(mats.outfitPrimary, mats.skin, mats.trimGold, true);
  torso.add(torsoGrp);
  const caplet = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.34, 16, 1, true), mats.outfitPrimary);
  caplet.position.y = 0.3;
  const capletTrim = new THREE.Mesh(new THREE.TorusGeometry(0.315, 0.013, 6, 22), mats.trimGold);
  capletTrim.rotation.x = Math.PI / 2;
  capletTrim.position.y = 0.14;
  torso.add(caplet, capletTrim);
  const diamondClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), mats.emissiveAccent);
  diamondClasp.position.set(0, 0.37, 0.21);
  torso.add(diamondClasp);

  // Sculpted Beveled 'R' Grimoire strapped neatly to right hip satchel
  const tomeGrp = new THREE.Group();
  tomeGrp.position.set(0.24, -0.02, 0.06);
  tomeGrp.rotation.set(0.12, -Math.PI / 2 + 0.18, 0.16);
  const coverShape = new THREE.Shape();
  coverShape.moveTo(-0.085, -0.11);
  coverShape.lineTo(0.085, -0.11);
  coverShape.lineTo(0.085, 0.11);
  coverShape.lineTo(-0.085, 0.11);
  coverShape.closePath();
  const coverGeo = new THREE.ExtrudeGeometry(coverShape, {
    depth: 0.036,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 2,
  });
  coverGeo.translate(0, 0, -0.018);
  const cover = new THREE.Mesh(coverGeo, mats.outfitSecondary);
  const spine = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 10), mats.trimGold);
  spine.position.set(-0.09, 0, 0);
  const pages = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.205, 0.034), mats.whiteFabric);
  pages.position.x = 0.008;
  const runeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), mats.emissiveAccent);
  runeGem.position.z = 0.032;
  tomeGrp.add(cover, spine, pages, runeGem);
  pelvis.add(tomeGrp);

  // Black Cat Head with 3D Cat Ears + Pointy Starry Witch Hat perched cleanly behind ears
  const { headGroup, faceMesh } = createChibiSculptedHead(mats, { cat: true });
  headPivot.add(headGroup);

  const hatGrp = new THREE.Group();
  hatGrp.position.set(0, 0.59, -0.08);
  hatGrp.rotation.set(-0.22, 0, -0.07);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.026, 24), mats.outfitPrimary);
  const brimTrim = new THREE.Mesh(new THREE.TorusGeometry(0.565, 0.014, 6, 28), mats.trimGold);
  brimTrim.rotation.x = Math.PI / 2;
  const hatRibbon = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.026, 8, 24), mats.outfitSecondary);
  hatRibbon.rotation.x = Math.PI / 2;
  hatRibbon.position.y = 0.04;
  const coneLower = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.44, 18), mats.outfitPrimary);
  coneLower.position.y = 0.22;
  const coneTip = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.3, 12), mats.outfitPrimary);
  coneTip.position.set(0.06, 0.45, -0.13);
  coneTip.rotation.set(-0.78, 0, -0.35);
  const moonEmblem = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.013, 8, 14, Math.PI * 1.35), mats.trimGold);
  moonEmblem.position.set(0, 0.13, 0.3);
  moonEmblem.rotation.z = 0.6;
  hatGrp.add(brim, brimTrim, hatRibbon, coneLower, coneTip, moonEmblem);
  headGroup.add(hatGrp);

  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.outfitPrimary));
    armGrp.add(createSculptedLimbSegment(0.054, 0.046, 0.21, mats.outfitPrimary));
    fGrp.add(createSculptedLimbSegment(0.05, 0.044, 0.18, mats.outfitPrimary));
    const paw = createSculptedHand(mats.skin, mats.trimGold, side, false);
    paw.position.y = -0.18;
    fGrp.add(paw);
  }

  attachStandardLeg(legL, shinL, mats.skin, mats.outfitPrimary, mats.trimGold, mats.trimGold, 0.16, true);
  attachStandardLeg(legR, shinR, mats.skin, mats.outfitPrimary, mats.trimGold, mats.trimGold, 0.16, true);

  return { headMesh: faceMesh };
}

// ============================================================================
// 4. BABARA — Cheerful Idol Songstress with Twin Braids & Tome
// ============================================================================
export function buildBabaraChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const skirt = createFlaredSkirt(mats.whiteFabric, mats.trimGold, 0.19, 0.33, 0.28);
  pelvis.add(skirt);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.195, 0.022, 8, 20), mats.trimGold);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.07;
  pelvis.add(belt);

  const bow = createRibbonBow(mats.whiteFabric, 1.05);
  bow.position.set(0, 0.06, -0.2);
  pelvis.add(bow);

  const torsoGrp = createContouredTorso(mats.whiteFabric, mats.skin, mats.trimGold, true);
  torso.add(torsoGrp);
  const chestBow = createRibbonBow(mats.accentColor, 0.65);
  chestBow.position.set(0, 0.35, 0.195);
  torso.add(chestBow);

  // Twin braided golden pigtails with white ribbons & gold wing hairclips
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.02, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const ahoge = createCurvedHairSpike(0.05, 0.17, 0.04, 0.05, 0.02, mats.hairHighlight);
  ahoge.position.set(0, 0.72, 0.02);
  headGroup.add(ahoge);

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.32, -0.08);
  for (const side of [-1, 1] as const) {
    const clip = createRibbonBow(mats.whiteFabric, 0.75);
    clip.position.set(side * 0.36, 0.08, -0.04);
    clip.rotation.y = side * -0.5;
    const braidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.34, 0.05, -0.04),
      new THREE.Vector3(side * 0.42, -0.18, -0.08),
      new THREE.Vector3(side * 0.38, -0.44, -0.02),
    ]);
    const braid = new THREE.Mesh(new THREE.TubeGeometry(braidCurve, 14, 0.055, 8, false), mats.hair);
    const tip = createCurvedHairSpike(0.062, 0.16, 0.055, side * 0.04, 0.02, mats.hairHighlight);
    tip.position.set(side * 0.37, -0.5, 0);
    tip.rotation.z = Math.PI;
    hairTail.add(clip, braid, tip);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // Arms + Open Golden Songbook Tome held in Left Hand
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mats.whiteFabric));
    armGrp.add(createSculptedLimbSegment(0.056, 0.046, 0.22, mats.skin));
    fGrp.add(createSculptedLimbSegment(0.048, 0.042, 0.19, mats.skin));
    const hand = createSculptedHand(mats.skin, mats.trimGold, side, side === -1);
    hand.position.y = -0.19;
    fGrp.add(hand);

    if (side === -1) {
      const book = new THREE.Group();
      book.position.set(0.04, -0.04, 0.09);
      book.rotation.set(-0.3, 0.2, 0.2);
      const lCover = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.022), mats.trimGold);
      lCover.position.x = -0.07;
      lCover.rotation.y = 0.32;
      const rCover = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.2, 0.022), mats.trimGold);
      rCover.position.x = 0.07;
      rCover.rotation.y = -0.32;
      const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.18, 0.018), mats.whiteFabric);
      pageL.position.set(-0.068, 0, 0.012);
      pageL.rotation.y = 0.32;
      const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.18, 0.018), mats.whiteFabric);
      pageR.position.set(0.068, 0, 0.012);
      pageR.rotation.y = -0.32;
      const noteGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mats.emissiveAccent);
      noteGem.position.set(0, 0.15, 0.06);
      book.add(lCover, rCover, pageL, pageR, noteGem);
      hand.add(book);
    }
  }

  attachStandardLeg(legL, shinL, mats.skin, mats.whiteFabric, mats.trimGold, mats.trimGold, 0.17, true, mats.whiteFabric);
  attachStandardLeg(legR, shinR, mats.skin, mats.whiteFabric, mats.trimGold, mats.trimGold, 0.17, true, mats.whiteFabric);

  return { headMesh: faceMesh };
}

// ============================================================================
// 5. BUTTERFLY — Tactical Assassin with High Ponytail & Cyan Crystal Sword
// ============================================================================
export function buildButterflyChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const skirt = createFlaredSkirt(mats.outfitPrimary, mats.accentColor, 0.18, 0.28, 0.22);
  pelvis.add(skirt);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.2, 0.048, 16), mats.leather);
  belt.position.y = 0.06;
  pelvis.add(belt);

  // Waist scabbard on left hip
  const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.018, 0.62, 8), mats.leather);
  scabbard.position.set(-0.22, -0.05, -0.05);
  scabbard.rotation.set(0.7, 0, -0.22);
  pelvis.add(scabbard);

  // Cropped navy jacket over crisp white blouse + neck ribbon
  const torsoGrp = createContouredTorso(mats.outfitPrimary, mats.skin, mats.whiteFabric, true);
  torso.add(torsoGrp);
  const blouseV = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 4), mats.whiteFabric);
  blouseV.rotation.z = Math.PI;
  blouseV.scale.set(1.0, 1.0, 0.35);
  blouseV.position.set(0, 0.34, 0.18);
  const neckRibbon = createRibbonBow(mats.outfitSecondary, 0.52);
  neckRibbon.position.set(0, 0.38, 0.195);
  torso.add(blouseV, neckRibbon);

  // Blonde high ponytail with dark navy bow ribbon
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 0.98, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.56, -0.32);
  const bow = createRibbonBow(mats.outfitSecondary, 0.95);
  bow.position.set(0, 0.02, 0.02);
  const ponyCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.04, -0.18, -0.2),
    new THREE.Vector3(0.02, -0.52, -0.22),
  ]);
  const pony = new THREE.Mesh(new THREE.TubeGeometry(ponyCurve, 14, 0.088, 10, false), mats.hair);
  const ponyTip = createCurvedHairSpike(0.09, 0.26, 0.08, 0.02, -0.04, mats.hairHighlight);
  ponyTip.position.set(0.02, -0.62, -0.22);
  ponyTip.rotation.z = Math.PI;
  hairTail.add(bow, pony, ponyTip);
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // Arms + Glowing Cyan Crystal Longsword in Right Hand
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mats.outfitPrimary));
    armGrp.add(createSculptedLimbSegment(0.056, 0.046, 0.22, mats.outfitPrimary));
    fGrp.add(createSculptedLimbSegment(0.048, 0.04, 0.19, mats.skin));
    const hand = createSculptedHand(mats.leather, mats.trimGold, side, side === 1);
    hand.position.y = -0.19;
    fGrp.add(hand);

    if (side === 1) {
      const sword = new THREE.Group();
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.2, 8), mats.leather);
      const guard = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.036, 0.045), mats.trimGold);
      guard.position.y = 0.1;
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.034, 0.11);
      bladeShape.lineTo(-0.044, 0.72);
      bladeShape.lineTo(0, 0.94);
      bladeShape.lineTo(0.044, 0.72);
      bladeShape.lineTo(0.034, 0.11);
      bladeShape.closePath();
      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.018,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.005,
        bevelSegments: 2,
      });
      bladeGeo.translate(0, 0, -0.009);
      const blade = new THREE.Mesh(bladeGeo, mats.emissiveAccent);
      sword.add(grip, guard, blade);
      sword.position.set(0.02, -0.03, 0.04);
      sword.rotation.set(Math.PI * 0.44, -0.12, -0.52);
      hand.add(sword);
    }
  }

  attachStandardLeg(legL, shinL, mats.skin, mats.leather, mats.outfitPrimary, mats.trimGold, 0.18, true, mats.outfitPrimary);
  attachStandardLeg(legR, shinR, mats.skin, mats.leather, mats.outfitPrimary, mats.trimGold, 0.18, true, mats.outfitPrimary);

  return { headMesh: faceMesh };
}

// ============================================================================
// 6. CAPTAIN — Sci-Fi Vanguard with Tech Glasses, White Trench Coat & Laser Cannon
// ============================================================================
export function buildCaptainChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.16, 16), mats.outfitPrimary);
  hip.position.y = 0.04;
  pelvis.add(hip);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.218, 0.222, 0.06, 18), mats.leather);
  belt.position.y = 0.04;
  pelvis.add(belt);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.055, 0.03), mats.emissiveAccent);
  buckle.position.set(0, 0.04, 0.22);
  pelvis.add(buckle);

  // Flowing white gold-hemmed long trench coat tails
  for (const side of [-1, 1] as const) {
    const tail = new THREE.Group();
    tail.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    tail.position.set(side * 0.16, 0.03, -0.09);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.42, 0.024), mats.whiteFabric);
    panel.position.y = -0.21;
    panel.rotation.set(0.18, side * 0.45, 0);
    const goldHem = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.032, 0.028), mats.trimGold);
    goldHem.position.y = -0.4;
    goldHem.rotation.set(0.18, side * 0.45, 0);
    tail.add(panel, goldHem);
    pelvis.add(tail);
    if (side === -1) joints.cloakL = tail;
    else joints.cloakR = tail;
  }

  // White armored trench coat over dark cyan-lit cyber undersuit
  const torsoGrp = createContouredTorso(mats.whiteFabric, mats.skin, mats.trimGold, false);
  torso.add(torsoGrp);
  const cyberCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), mats.emissiveAccent);
  cyberCore.position.set(0, 0.31, 0.2);
  torso.add(cyberCore);

  // Left Armored Shoulder Pauldron
  const pauldron = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.56),
    mats.whiteFabric
  );
  pauldron.position.set(-0.25, 0.39, 0);
  pauldron.rotation.z = 0.42;
  const pGlow = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 16), mats.emissiveAccent);
  pGlow.rotation.set(Math.PI / 2, -0.42, 0);
  pGlow.position.set(-0.25, 0.37, 0);
  torso.add(pauldron, pGlow);

  // Tousled dark navy hair + 3D Rectangular Tech Glasses
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.0, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  // Subtle 3D tech visor bridge & temples so glasses read sharply from side & 3/4 angles
  const visorTempleL = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.025, 0.24), mats.emissiveAccent);
  visorTempleL.position.set(-0.34, 0.34, 0.14);
  const visorTempleR = visorTempleL.clone();
  visorTempleR.position.x = 0.34;
  headGroup.add(visorTempleL, visorTempleR);

  for (const [sx, sy, sz, sw, sh, rz, rx] of [
    [0, 0.72, 0.02, 0.14, 0.24, 0, -0.18],
    [-0.22, 0.65, -0.06, 0.13, 0.24, 0.55, -0.25],
    [0.22, 0.65, -0.06, 0.13, 0.24, -0.55, -0.25],
  ]) {
    const sp = createCurvedHairSpike(sw, sh, sw, -rz * 0.04, -0.05, mats.hair);
    sp.position.set(sx, sy, sz);
    sp.rotation.set(rx, 0, rz);
    headGroup.add(sp);
  }

  // Arms + Heavy White & Cyan Sci-Fi Laser Cannon on Right Arm
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mats.whiteFabric));
    armGrp.add(createSculptedLimbSegment(0.064, 0.054, 0.22, mats.whiteFabric));
    fGrp.add(createSculptedLimbSegment(0.058, 0.048, 0.2, mats.outfitPrimary));
    const hand = createSculptedHand(mats.outfitPrimary, mats.emissiveAccent, side, true);
    hand.position.y = -0.2;
    fGrp.add(hand);

    if (side === 1) {
      const cannon = new THREE.Group();
      // Sculpted beveled sci-fi chassis (replaces blocky box)
      const chassisShape = new THREE.Shape();
      chassisShape.moveTo(-0.2, -0.055);
      chassisShape.lineTo(0.24, -0.065);
      chassisShape.lineTo(0.32, 0.01);
      chassisShape.lineTo(0.26, 0.085);
      chassisShape.lineTo(-0.14, 0.085);
      chassisShape.lineTo(-0.24, 0.02);
      chassisShape.closePath();
      const chassisGeo = new THREE.ExtrudeGeometry(chassisShape, {
        depth: 0.095,
        bevelEnabled: true,
        bevelThickness: 0.018,
        bevelSize: 0.016,
        bevelSegments: 2,
      });
      chassisGeo.translate(0, 0, -0.0475);
      chassisGeo.rotateY(-Math.PI / 2);
      const body = new THREE.Mesh(chassisGeo, mats.whiteFabric);

      const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.24, 8), mats.outfitPrimary);
      handleBar.rotation.x = Math.PI / 2;
      handleBar.position.set(0, 0.115, 0.04);
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.056, 0.36, 12), mats.steel);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.015, 0.42);
      const shroud = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.072, 0.18, 8), mats.outfitPrimary);
      shroud.rotation.x = Math.PI / 2;
      shroud.position.set(0, 0.015, 0.28);
      const coreTube = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.26, 12), mats.emissiveAccent);
      coreTube.rotation.x = Math.PI / 2;
      coreTube.position.set(0, 0.055, 0.08);
      const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 8, 14), mats.emissiveAccent);
      muzzleRing.position.set(0, 0.015, 0.6);
      cannon.add(body, handleBar, barrel, shroud, coreTube, muzzleRing);
      cannon.position.set(0.06, -0.02, 0.08);
      cannon.rotation.set(0.88, -0.18, -0.14);
      hand.add(cannon);
    }
  }

  attachStandardLeg(legL, shinL, mats.outfitPrimary, mats.outfitPrimary, mats.steel, mats.emissiveAccent, 0.2);
  attachStandardLeg(legR, shinR, mats.outfitPrimary, mats.outfitPrimary, mats.steel, mats.emissiveAccent, 0.2);

  return { headMesh: faceMesh };
}

// ============================================================================
// 7. CAROLINE — Rose Gunner with Pink Bow, Lace Skirt & Twin-Barrel Shotgun
// ============================================================================
export function buildCarolineChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const skirt = createFlaredSkirt(mats.outfitSecondary, mats.whiteFabric, 0.18, 0.3, 0.23);
  pelvis.add(skirt);

  const pinkBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.195, 0.05, 16), mats.accentColor);
  pinkBelt.position.y = 0.07;
  pelvis.add(pinkBelt);

  // Black gold-studded corset + cropped white bolero jacket
  const torsoGrp = createContouredTorso(mats.outfitSecondary, mats.skin, mats.trimGold, true);
  torso.add(torsoGrp);
  const boleroL = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.24, 0.2), mats.whiteFabric);
  boleroL.position.set(-0.14, 0.32, 0.02);
  const boleroR = boleroL.clone();
  boleroR.position.x = 0.14;
  const roseBrooch = new THREE.Mesh(new THREE.DodecahedronGeometry(0.042, 0), mats.accentColor);
  roseBrooch.position.set(0.11, 0.35, 0.16);
  torso.add(boleroL, boleroR, roseBrooch);

  // Warm peach-blonde wavy hair + pink bow ribbon & rose hairpin
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.04, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const hairBow = createRibbonBow(mats.accentColor, 0.88);
  hairBow.position.set(-0.28, 0.56, 0.12);
  hairBow.rotation.set(0.1, 0.55, 0.35);
  const rosePin = new THREE.Mesh(new THREE.DodecahedronGeometry(0.05, 0), mats.emissiveAccent);
  rosePin.position.set(0.28, 0.48, 0.18);
  headGroup.add(hairBow, rosePin);

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.28, -0.32);
  for (const [hx, hw, hl, rz] of [
    [-0.17, 0.13, 0.48, -0.14],
    [0, 0.17, 0.52, 0],
    [0.17, 0.13, 0.48, 0.14],
  ]) {
    const lock = createCurvedHairSpike(hw, hl, 0.08, rz * 0.2, -0.06, mats.hair);
    lock.position.set(hx, -0.22, -0.02);
    lock.rotation.set(Math.PI - 0.16, 0, rz);
    hairTail.add(lock);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // Arms + Wood-Stock Twin-Barrel Shotgun in Right Hand
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mats.whiteFabric));
    armGrp.add(createSculptedLimbSegment(0.054, 0.044, 0.21, mats.whiteFabric));
    fGrp.add(createSculptedLimbSegment(0.046, 0.04, 0.19, mats.skin));
    const hand = createSculptedHand(mats.leather, mats.accentColor, side, side === 1);
    hand.position.y = -0.19;
    fGrp.add(hand);

    if (side === 1) {
      const gun = new THREE.Group();
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.085, 0.28), mats.leather);
      stock.position.z = -0.1;
      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.072, 0.16), mats.trimGold);
      receiver.position.z = 0.06;
      const barrelL = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.48, 8), mats.steel);
      barrelL.rotation.x = Math.PI / 2;
      barrelL.position.set(-0.018, 0.02, 0.34);
      const barrelR = barrelL.clone();
      barrelR.position.x = 0.018;
      const charm = new THREE.Mesh(new THREE.DodecahedronGeometry(0.028, 0), mats.accentColor);
      charm.position.set(0.042, -0.02, 0.08);
      gun.add(stock, receiver, barrelL, barrelR, charm);
      gun.position.set(0.02, -0.02, 0.06);
      gun.rotation.set(0.58, -0.15, 0);
      hand.add(gun);
    }
  }

  attachStandardLeg(legL, shinL, mats.skin, mats.outfitSecondary, mats.trimGold, mats.accentColor, 0.2, true, mats.outfitSecondary);
  attachStandardLeg(legR, shinR, mats.skin, mats.outfitSecondary, mats.trimGold, mats.accentColor, 0.2, true, mats.outfitSecondary);

  return { headMesh: faceMesh };
}

// ============================================================================
// 8. KOICHI — Peaked-Cap Officer Sniper with Trench Coat & Scoped Rifle
// ============================================================================
export function buildKoichiChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.21, 0.16, 16), mats.outfitPrimary);
  hip.position.y = 0.04;
  pelvis.add(hip);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.208, 0.212, 0.056, 16), mats.leather);
  belt.position.y = 0.045;
  pelvis.add(belt);

  // Silver Handcuffs on right hip + Trench coat tails
  const cuffs = new THREE.Group();
  cuffs.position.set(0.22, 0.02, 0.05);
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12), mats.steel);
  const ring2 = ring1.clone();
  ring2.position.y = -0.068;
  cuffs.add(ring1, ring2);
  pelvis.add(cuffs);

  for (const side of [-1, 1] as const) {
    const tail = new THREE.Group();
    tail.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    tail.position.set(side * 0.15, 0.03, -0.08);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.4, 0.022), mats.outfitPrimary);
    panel.position.y = -0.2;
    panel.rotation.set(0.16, side * 0.42, 0);
    tail.add(panel);
    pelvis.add(tail);
    if (side === -1) joints.cloakL = tail;
    else joints.cloakR = tail;
  }

  // Navy double-breasted trench coat over white collar & tie
  const torsoGrp = createContouredTorso(mats.outfitPrimary, mats.skin, mats.whiteFabric, false);
  torso.add(torsoGrp);
  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.2, 4), mats.outfitSecondary);
  tie.rotation.z = Math.PI;
  tie.scale.set(1.0, 1.0, 0.3);
  tie.position.set(0, 0.34, 0.195);
  torso.add(tie);
  for (const rowY of [0.34, 0.22]) {
    for (const bx of [-0.075, 0.075]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.016, 8, 8), mats.trimGold);
      btn.position.set(bx, rowY, 0.205);
      torso.add(btn);
    }
  }

  // Short dark hair + Navy Peaked Officer Cap with Silver Crest & Gold Piping
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 0.98, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const capGrp = new THREE.Group();
  capGrp.position.set(0, 0.56, 0.02);
  capGrp.rotation.x = 0.08;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.415, 0.345, 0.16, 20), mats.outfitPrimary);
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.352, 0.352, 0.06, 20), mats.leather);
  capBand.position.y = -0.06;
  const capGoldCord = new THREE.Mesh(new THREE.TorusGeometry(0.356, 0.012, 6, 24), mats.trimGold);
  capGoldCord.rotation.x = Math.PI / 2;
  capGoldCord.position.y = -0.032;
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.4, 0.02, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
    mats.leather
  );
  visor.position.set(0, -0.08, 0.14);
  visor.rotation.x = 0.22;
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), mats.trimGold);
  crest.scale.set(1.15, 1.0, 0.42);
  crest.position.set(0, 0.015, 0.385);
  capGrp.add(crown, capBand, capGoldCord, visor, crest);
  headGroup.add(capGrp);

  // Arms + Long Scoped Precision Sniper Rifle
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.066, 10, 8), mats.outfitPrimary));
    armGrp.add(createSculptedLimbSegment(0.06, 0.05, 0.22, mats.outfitPrimary));
    fGrp.add(createSculptedLimbSegment(0.054, 0.045, 0.2, mats.outfitPrimary));
    const hand = createSculptedHand(mats.leather, mats.trimGold, side, true);
    hand.position.y = -0.2;
    fGrp.add(hand);

    if (side === 1) {
      const rifle = new THREE.Group();
      const stock = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.09, 0.32), mats.outfitPrimary);
      stock.position.z = -0.14;
      const body = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.08, 0.32), mats.steel);
      body.position.z = 0.16;
      const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.02, 0.62, 10), mats.steel);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(0, 0.018, 0.62);
      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.24, 10), mats.leather);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.075, 0.18);
      const scopeLens = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), mats.emissiveAccent);
      scopeLens.position.set(0, 0.075, 0.3);
      rifle.add(stock, body, barrel, scope, scopeLens);
      rifle.position.set(-0.04, -0.02, 0.08);
      rifle.rotation.set(0.62, -0.45, 0);
      hand.add(rifle);
    }
  }

  attachStandardLeg(legL, shinL, mats.outfitPrimary, mats.leather, mats.outfitPrimary, mats.steel, 0.2);
  attachStandardLeg(legR, shinR, mats.outfitPrimary, mats.leather, mats.outfitPrimary, mats.steel, 0.2);

  return { headMesh: faceMesh };
}

// ============================================================================
// 9. MINH Ý — Eastern Sakura Mage with Topknot Bun & Bamboo Parasol
// ============================================================================
export function buildMinhyChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // Dark hakama trousers under layered white/blush-pink eastern skirt flaps
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.21, 0.16, 16), mats.outfitSecondary);
  hip.position.y = 0.04;
  pelvis.add(hip);

  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.198, 0.205, 0.08, 18), mats.accentColor);
  obi.position.y = 0.07;
  pelvis.add(obi);

  for (const side of [-1, 1] as const) {
    const flap = new THREE.Group();
    flap.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    flap.position.set(side * 0.15, 0.04, -0.06);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.36, 0.022), mats.whiteFabric);
    panel.position.y = -0.18;
    panel.rotation.set(0.2, side * 0.48, 0);
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.028, 0.025), mats.trimGold);
    goldEdge.position.y = -0.35;
    goldEdge.rotation.set(0.2, side * 0.48, 0);
    flap.add(panel, goldEdge);
    pelvis.add(flap);
    if (side === -1) joints.cloakL = flap;
    else joints.cloakR = flap;
  }

  // White & Blush-Pink Eastern Haori Torso with Sakura Clasp Bow
  const torsoGrp = createContouredTorso(mats.whiteFabric, mats.skin, mats.accentColor, true);
  torso.add(torsoGrp);
  const chestBow = createRibbonBow(mats.accentColor, 0.56);
  chestBow.position.set(0, 0.36, 0.19);
  const sakuraGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), mats.emissiveAccent);
  sakuraGem.position.set(0, 0.36, 0.215);
  torso.add(chestBow, sakuraGem);

  // Indigo-Black Hair + Sculpted Topknot Bun + Sakura Hairpin + Long Strands
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.05, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.145, 16, 12), mats.hair);
  bun.position.set(0, 0.715, -0.06);
  const bunBand = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.019, 8, 18), mats.trimGold);
  bunBand.rotation.x = Math.PI / 2;
  bunBand.position.set(0, 0.64, -0.06);
  const sakuraPin = new THREE.Mesh(new THREE.DodecahedronGeometry(0.056, 0), mats.emissiveAccent);
  sakuraPin.position.set(0.16, 0.65, 0.02);
  headGroup.add(bun, bunBand, sakuraPin);

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.28, -0.32);
  for (const [hx, hw, hl, rz] of [
    [-0.17, 0.12, 0.52, -0.12],
    [0, 0.16, 0.58, 0],
    [0.17, 0.12, 0.52, 0.12],
  ]) {
    const lock = createCurvedHairSpike(hw, hl, 0.075, rz * 0.2, -0.06, mats.hair);
    lock.position.set(hx, -0.24, -0.02);
    lock.rotation.set(Math.PI - 0.15, 0, rz);
    hairTail.add(lock);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // Flowing Wide Kimono Bell-Sleeves + Painted Sakura Bamboo Parasol held upright over shoulder
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mats.whiteFabric));
    armGrp.add(createSculptedLimbSegment(0.056, 0.048, 0.22, mats.whiteFabric));
    const kimonoSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.26, 12, 1, true), mats.accentColor);
    kimonoSleeve.position.y = -0.12;
    fGrp.add(kimonoSleeve);
    const hand = createSculptedHand(mats.skin, mats.trimGold, side, side === 1);
    hand.position.y = -0.2;
    fGrp.add(hand);

    if (side === 1) {
      const parasol = new THREE.Group();
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 1.18, 8), mats.leather);
      shaft.position.y = 0.45;
      const handleCap = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), mats.trimGold);
      handleCap.position.y = -0.14;
      // Contoured solid double-walled dome canopy visible from every camera angle
      const domePts = [
        new THREE.Vector2(0.002, 0.175),
        new THREE.Vector2(0.17, 0.135),
        new THREE.Vector2(0.34, 0.055),
        new THREE.Vector2(0.42, 0.0),
        new THREE.Vector2(0.4, -0.015),
        new THREE.Vector2(0.17, 0.105),
        new THREE.Vector2(0.002, 0.15),
      ];
      const canopy = new THREE.Mesh(new THREE.LatheGeometry(domePts, 20), mats.whiteFabric);
      canopy.position.y = 0.96;
      const pinkRim = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.018, 8, 24), mats.accentColor);
      pinkRim.rotation.x = Math.PI / 2;
      pinkRim.position.y = 0.955;
      const petalTop = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.05, 8), mats.accentColor);
      petalTop.position.y = 1.13;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.trimGold);
      finial.position.y = 1.17;
      parasol.add(shaft, handleCap, canopy, pinkRim, petalTop, finial);
      parasol.position.set(0.04, -0.01, 0.02);
      parasol.rotation.set(1.12, 0.08, -0.74);
      hand.add(parasol);
    }
  }

  attachStandardLeg(legL, shinL, mats.outfitSecondary, mats.outfitSecondary, mats.trimGold, mats.trimGold, 0.18, true);
  attachStandardLeg(legR, shinR, mats.outfitSecondary, mats.outfitSecondary, mats.trimGold, mats.trimGold, 0.18, true);

  return { headMesh: faceMesh };
}

// ============================================================================
// 10. MUSA — Norman School Idol & Songstress (Navy Blazer, Headphones & Music Badge)
// ============================================================================
export function buildMusaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // Pleated navy Norman High School skirt with golden hem trim
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.19, 0.14, 16), mats.outfitPrimary);
  hip.position.y = 0.05;
  pelvis.add(hip);

  const skirt = createFlaredSkirt(mats.outfitPrimary, mats.trimGold, 0.18, 0.3, 0.23);
  skirt.position.y = 0.03;
  pelvis.add(skirt);

  // Navy blazer over white double-breasted vest + sailor collar + golden treble clef chest badge
  const torsoGrp = createContouredTorso(mats.outfitPrimary, mats.skin, mats.whiteFabric, true);
  torso.add(torsoGrp);

  const whiteVest = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.25, 0.045), mats.whiteFabric);
  whiteVest.position.set(0, 0.21, 0.175);
  torso.add(whiteVest);

  for (const bx of [-0.036, 0.036]) {
    for (const by of [0.16, 0.25]) {
      const btn = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 8), mats.trimGold);
      btn.position.set(bx, by, 0.2);
      torso.add(btn);
    }
  }

  // Sailor collar flaps & neck tie
  const collarBack = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.045, 0.16), mats.whiteFabric);
  collarBack.position.set(0, 0.425, -0.07);
  collarBack.rotation.x = 0.18;
  const chestTie = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.1, 0.028), mats.outfitSecondary);
  chestTie.position.set(0, 0.36, 0.186);
  torso.add(collarBack, chestTie);

  // Signature Golden Treble Clef Music Badge on chest (right chest / viewer's left)
  const chestBadge = new THREE.Group();
  chestBadge.position.set(-0.095, 0.31, 0.192);
  const badgeRim = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 16), mats.trimGold);
  const badgeCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), mats.emissiveAccent);
  const badgeRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.05, 0.012), mats.whiteFabric);
  badgeRibbon.position.y = -0.042;
  chestBadge.add(badgeRim, badgeCore, badgeRibbon);
  torso.add(chestBadge);

  // Metallic Over-Ear Headphones resting around neck (band + twin silver circular earcups)
  const neckBand = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.018, 8, 18, Math.PI * 1.2),
    mats.steel
  );
  neckBand.rotation.set(Math.PI / 2 + 0.16, 0, Math.PI * 0.9);
  neckBand.position.set(0, 0.455, -0.01);
  torso.add(neckBand);

  for (const side of [-1, 1] as const) {
    const earCup = new THREE.Group();
    earCup.position.set(side * 0.145, 0.435, 0.085);
    earCup.rotation.set(0.25, side * -0.45, side * 0.25);
    const outerShell = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.034, 14), mats.steel);
    outerShell.rotation.z = Math.PI / 2;
    const cushion = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.024, 14), mats.leather);
    cushion.rotation.z = Math.PI / 2;
    cushion.position.x = side * -0.018;
    const ledRing = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.006, 6, 14), mats.emissiveAccent);
    ledRing.rotation.y = Math.PI / 2;
    ledRing.position.x = side * 0.018;
    earCup.add(outerShell, cushion, ledRing);
    torso.add(earCup);
  }

  // Cheerful Face + Wavy Chestnut Hair + Twin Silver Star Hairpins
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.05, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  for (const [px, py, pz, ry] of [
    [-0.19, 0.52, 0.28, -0.42],
    [0.21, 0.49, 0.26, 0.45],
  ] as const) {
    const pin = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), mats.steel);
    pin.scale.set(1.2, 1.2, 0.4);
    pin.position.set(px, py, pz);
    pin.rotation.y = ry;
    headGroup.add(pin);
  }

  // Shoulder-length wavy back hair locks
  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.28, -0.3);
  for (const [hx, hw, hl, rz] of [
    [-0.18, 0.13, 0.36, -0.22],
    [0, 0.17, 0.38, 0],
    [0.18, 0.13, 0.36, 0.22],
  ]) {
    const wave = createCurvedHairSpike(hw, hl, 0.085, rz * 0.25, -0.08, mats.hair);
    wave.position.set(hx, -0.15, -0.02);
    wave.rotation.set(Math.PI - 0.18, 0, rz);
    hairTail.add(wave);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // Blazer Sleeves + Sculpted Hands + Floating Golden Music Badge Emblem in Right Hand
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mats.outfitPrimary));
    armGrp.add(createSculptedLimbSegment(0.056, 0.048, 0.22, mats.outfitPrimary));
    fGrp.add(createSculptedLimbSegment(0.052, 0.044, 0.2, mats.outfitPrimary));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 6, 14), mats.trimGold);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.19;
    fGrp.add(cuff);
    const hand = createSculptedHand(mats.skin, mats.trimGold, side, side === 1);
    hand.position.y = -0.2;
    fGrp.add(hand);

    if (side === 1) {
      const musicCharm = new THREE.Group();
      const outerCrest = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.016, 8, 22), mats.trimGold);
      const innerStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), mats.emissiveAccent);
      const noteHead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mats.trimGold);
      noteHead.position.set(-0.025, -0.02, 0.025);
      const noteStem = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.11, 6), mats.trimGold);
      noteStem.position.set(0.008, 0.03, 0.025);
      musicCharm.add(outerCrest, innerStar, noteHead, noteStem);
      musicCharm.position.set(0.05, -0.02, 0.1);
      hand.add(musicCharm);
    }
  }

  // Fair thighs + Dark knee socks + Dark school loafers
  attachStandardLeg(legL, shinL, mats.skin, mats.leather, mats.outfitSecondary, mats.trimGold, 0.12, true, mats.outfitSecondary);
  attachStandardLeg(legR, shinR, mats.skin, mats.leather, mats.outfitSecondary, mats.trimGold, 0.12, true, mats.outfitSecondary);

  return { headMesh: faceMesh };
}

// ============================================================================
// 11. NAHIDA — Priest of the Temple of Light (White/Gold Mantle, Sun-Rune Broadsword)
// ============================================================================
export function buildNahidaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // Dark charcoal-navy trousers hip + brown/gold belt + golden tassel & flowing white-gold coat-tails
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.2, 0.15, 16), mats.outfitSecondary);
  hip.position.y = 0.04;
  pelvis.add(hip);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.196, 0.202, 0.055, 18), mats.leather);
  belt.position.y = 0.05;
  pelvis.add(belt);

  const beltTrim = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.012, 6, 18), mats.trimGold);
  beltTrim.rotation.x = Math.PI / 2;
  beltTrim.position.y = 0.052;
  pelvis.add(beltTrim);

  const tasselCord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.016, 0.16, 6), mats.trimGold);
  tasselCord.position.set(-0.15, -0.02, 0.15);
  tasselCord.rotation.z = 0.22;
  const tasselHead = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.11, 8), mats.trimGold);
  tasselHead.position.set(-0.17, -0.11, 0.15);
  pelvis.add(tasselCord, tasselHead);

  for (const side of [-1, 1] as const) {
    const coatGrp = new THREE.Group();
    coatGrp.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    coatGrp.position.set(side * 0.16, 0.04, -0.06);

    const shape = new THREE.Shape();
    shape.moveTo(-0.09, 0);
    shape.lineTo(0.1, 0);
    shape.quadraticCurveTo(0.15, -0.22, 0.12, -0.44);
    shape.lineTo(0.02, -0.39);
    shape.lineTo(-0.06, -0.45);
    shape.quadraticCurveTo(-0.11, -0.22, -0.09, 0);
    const panelGeo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.02,
      bevelEnabled: true,
      bevelThickness: 0.004,
      bevelSize: 0.004,
      bevelSegments: 1,
    });
    const panel = new THREE.Mesh(panelGeo, mats.outfitPrimary);
    panel.rotation.y = side * 0.5;
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.022, 0.028), mats.trimGold);
    goldEdge.position.set(0.01, -0.38, 0);
    goldEdge.rotation.y = side * 0.5;
    coatGrp.add(panel, goldEdge);
    pelvis.add(coatGrp);
    if (side === -1) joints.cloakL = coatGrp;
    else joints.cloakR = coatGrp;
  }

  // White priest tunic torso + high mandarin collar + blue throat clasp + shoulder capelet + cross-cords
  const torsoGrp = createContouredTorso(mats.outfitPrimary, mats.skin, mats.trimGold, false);
  torso.add(torsoGrp);

  const highCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.125, 0.09, 14), mats.whiteFabric);
  highCollar.position.set(0, 0.445, 0.01);
  const collarGoldRim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.012, 6, 16), mats.trimGold);
  collarGoldRim.rotation.x = Math.PI / 2;
  collarGoldRim.position.set(0, 0.485, 0.01);
  const throatGem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.028, 0),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  throatGem.scale.set(0.9, 1.25, 0.55);
  throatGem.position.set(0, 0.435, 0.125);
  torso.add(highCollar, collarGoldRim, throatGem);

  // Hooded white-and-gold priest shoulder capelet with sun medallion
  const capelet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.135, 0.305, 0.19, 18, 1, true),
    mats.whiteFabric
  );
  capelet.scale.set(1.06, 1.0, 0.86);
  capelet.position.set(0, 0.365, -0.01);
  const capeletTrim = new THREE.Mesh(new THREE.TorusGeometry(0.292, 0.014, 6, 20), mats.trimGold);
  capeletTrim.rotation.x = Math.PI / 2;
  capeletTrim.scale.set(1.06, 0.86, 1);
  capeletTrim.position.set(0, 0.275, -0.01);
  torso.add(capelet, capeletTrim);

  // Cross-chest golden priest chains + central diamond crest
  for (const dir of [-1, 1] as const) {
    const chain = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.26, 6), mats.trimGold);
    chain.position.set(dir * 0.055, 0.3, 0.185);
    chain.rotation.z = dir * 0.55;
    torso.add(chain);
  }
  const sunCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), mats.trimGold);
  sunCrest.scale.set(1.0, 1.25, 0.45);
  sunCrest.position.set(0, 0.255, 0.195);
  const shoulderSun = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), mats.emissiveAccent);
  shoulderSun.scale.set(0.95, 0.95, 0.4);
  shoulderSun.position.set(-0.22, 0.37, 0.06);
  shoulderSun.rotation.y = -0.8;
  torso.add(sunCrest, shoulderSun);

  // Warm gentle face + fluffy golden-blonde anime hair + ahoge + white winged hairpin
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.03, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const hairSpikes: Array<[number, number, number, number, number, number, number]> = [
    [0, 0.72, 0.04, 0.14, 0.24, 0, -0.18],
    [-0.2, 0.66, -0.02, 0.14, 0.24, 0.48, -0.22],
    [0.2, 0.66, -0.02, 0.14, 0.24, -0.48, -0.22],
    [-0.31, 0.5, -0.12, 0.13, 0.25, 0.82, -0.32],
    [0.31, 0.5, -0.12, 0.13, 0.25, -0.82, -0.32],
    [0, 0.46, -0.34, 0.18, 0.28, 0, -0.95],
    [-0.2, 0.3, -0.32, 0.14, 0.26, 0.4, -1.12],
    [0.2, 0.3, -0.32, 0.14, 0.26, -0.4, -1.12],
  ];
  for (const [sx, sy, sz, sw, sh, rz, rx] of hairSpikes) {
    const sp = createCurvedHairSpike(sw, sh, 0.12, -rz * 0.04, -0.05, mats.hair);
    sp.position.set(sx, sy, sz);
    sp.rotation.set(rx, 0, rz);
    headGroup.add(sp);
  }

  // Signature Ahoge curl on crown + White Feathered Hairpin on left temple
  const ahoge = createCurvedHairSpike(0.055, 0.18, 0.055, 0.05, -0.03, mats.hairHighlight);
  ahoge.position.set(0.02, 0.76, 0.03);
  ahoge.rotation.set(-0.25, 0, -0.28);
  headGroup.add(ahoge);

  const hairpin = createFeatheredWing(mats.whiteFabric, mats.trimGold, 1);
  hairpin.scale.setScalar(0.24);
  hairpin.position.set(0.25, 0.56, 0.2);
  hairpin.rotation.set(-0.25, 0.45, 0.35);
  headGroup.add(hairpin);

  // White sleeves + gold cuffs + white gloved hands + ornate Light Runed Single Sword in right hand
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mats.outfitPrimary));
    armGrp.add(createSculptedLimbSegment(0.058, 0.05, 0.22, mats.outfitPrimary));
    fGrp.add(createSculptedLimbSegment(0.054, 0.046, 0.2, mats.outfitPrimary));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.011, 6, 14), mats.trimGold);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.185;
    fGrp.add(cuff);

    const hand = createSculptedHand(mats.whiteFabric, mats.trimGold, side, side === 1);
    hand.position.y = -0.2;
    fGrp.add(hand);

    if (side === 1) {
      const sword = new THREE.Group();
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), mats.trimGold);
      pommel.position.y = -0.12;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.19, 8), mats.leather);
      grip.position.y = -0.02;

      const guardBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.045, 0.052), mats.trimGold);
      guardBar.position.y = 0.085;
      const guardJewel = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mats.emissiveAccent);
      guardJewel.scale.set(1, 1.25, 0.65);
      guardJewel.position.set(0, 0.09, 0);

      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.042, 0.1);
      bladeShape.lineTo(-0.052, 0.68);
      bladeShape.lineTo(0, 0.96);
      bladeShape.lineTo(0.052, 0.68);
      bladeShape.lineTo(0.042, 0.1);
      bladeShape.closePath();
      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.02,
        bevelEnabled: true,
        bevelThickness: 0.006,
        bevelSize: 0.005,
        bevelSegments: 2,
      });
      bladeGeo.translate(0, 0, -0.01);
      bladeGeo.rotateY(Math.PI / 2);
      const blade = new THREE.Mesh(bladeGeo, mats.steel);

      const lightCore = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.72, 0.024), mats.emissiveAccent);
      lightCore.position.y = 0.5;
      const goldFuller = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.54, 0.036), mats.trimGold);
      goldFuller.position.y = 0.36;

      sword.add(pommel, grip, guardBar, guardJewel, blade, goldFuller, lightCore);
      sword.position.set(0.02, -0.03, 0.03);
      sword.rotation.set(Math.PI * 0.44, 0.12, -0.14);
      hand.add(sword);
    }
  }

  // Charcoal trousers thighs + tall white-and-gold cuffed boots
  attachStandardLeg(legL, shinL, mats.outfitSecondary, mats.whiteFabric, mats.outfitSecondary, mats.trimGold, 0.2, true);
  attachStandardLeg(legR, shinR, mats.outfitSecondary, mats.whiteFabric, mats.outfitSecondary, mats.trimGold, 0.2, true);

  return { headMesh: faceMesh };
}

// ============================================================================
// 13. OLIVIA — Medical Support Nurse with Medical Dart Blaster & Nurse Cap
// ============================================================================
export function buildOliviaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const darkTightsMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f2f,
    roughness: 0.72,
    metalness: 0.04,
  });

  // Mint pleated underskirt peeking out below crisp white overskirt with gold piping
  const underSkirt = createFlaredSkirt(mats.outfitSecondary, mats.outfitSecondary, 0.19, 0.36, 0.34);
  underSkirt.position.y = 0.06;
  pelvis.add(underSkirt);

  const overSkirt = createFlaredSkirt(mats.outfitPrimary, mats.trimGold, 0.195, 0.34, 0.27);
  overSkirt.position.y = 0.085;
  pelvis.add(overSkirt);

  // Subtle front split trim stripes framing the mint underskirt reveal
  for (const side of [-1, 1] as const) {
    const frontPiping = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.24, 0.025), mats.trimGold);
    frontPiping.position.set(side * 0.052, -0.05, 0.255);
    frontPiping.rotation.set(-0.34, side * 0.14, side * -0.14);
    pelvis.add(frontPiping);
  }

  // Brown leather waist belt + diagonal cross-strap + gold buckle
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.206, 0.214, 0.052, 18), mats.leather);
  belt.position.y = 0.078;
  pelvis.add(belt);

  const crossStrap = new THREE.Mesh(new THREE.TorusGeometry(0.222, 0.018, 8, 20), mats.leather);
  crossStrap.rotation.set(Math.PI / 2 - 0.24, 0.18, 0.15);
  crossStrap.position.y = 0.035;
  pelvis.add(crossStrap);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.028), mats.trimGold);
  buckle.position.set(0, 0.078, 0.215);
  pelvis.add(buckle);

  // Two brown leather side medical pouches + two glowing mint potion vials at front hips
  for (const side of [-1, 1] as const) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.11, 0.075), mats.leather);
    pouch.position.set(side * 0.235, 0.025, 0.04);
    pouch.rotation.z = side * -0.18;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.094, 0.036, 0.08), mats.leather);
    flap.position.set(side * 0.238, 0.068, 0.042);
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.024, 0.024), mats.trimGold);
    clasp.position.set(side * 0.242, 0.045, 0.082);
    pelvis.add(pouch, flap, clasp);

    const vial = new THREE.Group();
    const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.088, 10), mats.emissiveAccent);
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.023, 0.018, 10), mats.trimGold);
    collar.position.y = 0.042;
    const cork = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.02, 8), mats.leather);
    cork.position.y = 0.058;
    vial.add(glass, collar, cork);
    vial.position.set(side * 0.135, 0.025, 0.21);
    vial.rotation.set(-0.22, 0, side * -0.14);
    pelvis.add(vial);
  }

  // Contoured white nurse tunic + standing collar + mint cravat bow + gold double-breasted buttons
  torso.add(createContouredTorso(mats.outfitPrimary, mats.skin, mats.trimGold, false));

  const standingCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.118, 0.056, 14), mats.whiteFabric);
  standingCollar.position.y = 0.455;
  torso.add(standingCollar);

  const cravatBow = createRibbonBow(mats.outfitSecondary, 0.56);
  cravatBow.position.set(0, 0.39, 0.178);
  torso.add(cravatBow);

  const pinCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.012, 0.016), mats.trimGold);
  const pinCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.036, 0.016), mats.trimGold);
  pinCrossH.position.set(0, 0.39, 0.205);
  pinCrossV.position.set(0, 0.39, 0.205);
  torso.add(pinCrossH, pinCrossV);

  for (let i = 0; i < 4; i++) {
    const btn = new THREE.Mesh(new THREE.SphereGeometry(0.015, 8, 6), mats.trimGold);
    btn.position.set(0.052, 0.31 - i * 0.072, 0.175 - Math.abs(i - 1.5) * 0.008);
    torso.add(btn);
  }

  // Gentle face + chestnut brown hair + low chignon bun + folded white & mint Nurse Cap
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 0.98, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  // Soft low chignon hair bun at nape
  const bunPivot = new THREE.Group();
  bunPivot.name = 'chibi_hairTail';
  bunPivot.position.set(0, 0.23, -0.35);
  const bunBall = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), mats.hair);
  bunBall.scale.set(1.12, 0.92, 0.88);
  const bunBand = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.016, 8, 16), mats.outfitSecondary);
  bunBand.rotation.x = Math.PI / 2;
  bunPivot.add(bunBall, bunBand);
  headGroup.add(bunPivot);
  joints.hairTail = bunPivot;

  // Classic crisp white Nurse Cap with mint-green band & medical cross crest
  const nurseCap = new THREE.Group();
  nurseCap.position.set(0, 0.675, -0.02);
  nurseCap.rotation.x = -0.14;

  const capBody = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.13, 0.12), mats.whiteFabric);
  capBody.position.y = 0.04;
  const capArch = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.21, 0.11, 14, 1, false, -Math.PI * 0.5, Math.PI),
    mats.whiteFabric
  );
  capArch.rotation.y = Math.PI;
  capArch.scale.set(1, 1, 0.45);
  capArch.position.y = 0.055;

  const capMintTrim = new THREE.Mesh(new THREE.BoxGeometry(0.386, 0.028, 0.128), mats.outfitSecondary);
  capMintTrim.position.y = 0.098;

  const capCrossFrame = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.022), mats.trimGold);
  capCrossFrame.position.set(0, 0.045, 0.064);
  const capCrossH = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.02, 0.028), mats.outfitSecondary);
  const capCrossV = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.058, 0.028), mats.outfitSecondary);
  capCrossH.position.set(0, 0.045, 0.068);
  capCrossV.position.set(0, 0.045, 0.068);
  nurseCap.add(capBody, capArch, capMintTrim, capCrossFrame, capCrossH, capCrossV);
  headGroup.add(nurseCap);

  // Short puff sleeves with mint cuffs + bare forearms + short white cuffed gloves + Medical Dart Blaster
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), mats.outfitPrimary);
    puff.scale.set(1.0, 1.12, 1.0);
    puff.position.y = -0.04;
    const sleeveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.014, 8, 14), mats.outfitSecondary);
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.11;
    const shoulderBadge = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.048, 0.048), mats.outfitSecondary);
    shoulderBadge.position.set(side * 0.08, -0.03, 0);
    armGrp.add(puff, sleeveCuff, shoulderBadge);

    const lowerUpperArm = createSculptedLimbSegment(0.052, 0.046, 0.12, mats.skin);
    lowerUpperArm.position.y = -0.22;
    armGrp.add(lowerUpperArm);

    fGrp.add(createSculptedLimbSegment(0.048, 0.042, 0.11, mats.skin));
    const gloveSleeve = createSculptedLimbSegment(0.048, 0.044, 0.095, mats.whiteFabric);
    gloveSleeve.position.y = -0.2;
    fGrp.add(gloveSleeve);

    const gloveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.01, 6, 14), mats.trimGold);
    gloveCuff.rotation.x = Math.PI / 2;
    gloveCuff.position.y = -0.105;
    fGrp.add(gloveCuff);

    const hand = createSculptedHand(mats.whiteFabric, mats.trimGold, side, side === 1);
    hand.position.y = -0.2;
    fGrp.add(hand);

    if (side === 1) {
      // Sculpted Medical Dart Blaster matching Olivia's reference artwork
      const blaster = new THREE.Group();
      const grip = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.16, 0.075), mats.steel);
      grip.position.set(0, -0.06, -0.02);
      grip.rotation.x = 0.25;

      const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.11, 0.34), mats.whiteFabric);
      receiver.position.set(0, 0.045, 0.12);

      const frameRail = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.048, 0.28), mats.steel);
      frameRail.position.set(0, 0.015, 0.11);

      const vialTank = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.22, 12), mats.emissiveAccent);
      vialTank.rotation.x = Math.PI / 2;
      vialTank.position.set(0, 0.065, 0.15);

      const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.028, 0.17, 10), mats.steel);
      scope.rotation.x = Math.PI / 2;
      scope.position.set(0, 0.135, 0.1);
      const scopeRing = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.007, 6, 12), mats.trimGold);
      scopeRing.position.set(0, 0.135, 0.185);

      const nozzleCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.042, 0.055, 10), mats.trimGold);
      nozzleCollar.rotation.x = Math.PI / 2;
      nozzleCollar.position.set(0, 0.055, 0.31);

      const dartNeedle = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.24, 10), mats.emissiveAccent);
      dartNeedle.rotation.x = Math.PI / 2;
      dartNeedle.position.set(0, 0.055, 0.45);

      blaster.add(grip, receiver, frameRail, vialTank, scope, scopeRing, nozzleCollar, dartNeedle);
      blaster.position.set(0.02, -0.04, 0.05);
      blaster.rotation.set(0.08, 0.04, 0);
      hand.add(blaster);
    }
  }

  // Dark sheer brown-charcoal tights + low-cut brown Mary-Jane loafers
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), darkTightsMat));
    legGrp.add(createSculptedLimbSegment(0.072, 0.058, 0.24, darkTightsMat));
    shinGrp.add(createSculptedLimbSegment(0.058, 0.048, 0.2, darkTightsMat));

    const shoe = new THREE.Group();
    shoe.position.y = -0.2;
    const shoeBody = new THREE.Mesh(new THREE.SphereGeometry(0.062, 12, 10), mats.leather);
    shoeBody.scale.set(0.95, 0.65, 1.55);
    shoeBody.position.set(0, -0.025, 0.036);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.175), darkTightsMat);
    sole.position.set(0, -0.055, 0.036);
    const ankleStrap = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.009, 6, 12), mats.leather);
    ankleStrap.rotation.x = Math.PI / 2;
    ankleStrap.position.set(0, 0.015, 0.005);
    shoe.add(shoeBody, sole, ankleStrap);
    shinGrp.add(shoe);
  }

  return { headMesh: faceMesh };
}

// ============================================================================
// 14. RAIVEN — Royal Military Academy Commander with Massive Greatsword
// ============================================================================
export function buildRaivenChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // 1. Pelvis, Heavy Brown Leather Belt, Steel Buckle, Hip Pouch & Split Coat-tails
  const hipTrousers = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.215, 0.16, 16),
    mats.outfitPrimary
  );
  hipTrousers.position.y = 0.04;
  pelvis.add(hipTrousers);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.212, 0.218, 0.068, 18),
    mats.leather
  );
  belt.position.y = 0.055;
  pelvis.add(belt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.068, 0.032), mats.steel);
  beltBuckle.position.set(0, 0.055, 0.214);
  const buckleTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.034, 0.036), mats.trimGold);
  buckleTrim.position.set(0, 0.055, 0.216);
  pelvis.add(beltBuckle, buckleTrim);

  // Right-hip leather commander pouch
  const hipPouch = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.115, 0.068), mats.leather);
  hipPouch.position.set(0.205, 0.0, 0.055);
  hipPouch.rotation.z = -0.14;
  const pouchFlap = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.046, 0.072), mats.leather);
  pouchFlap.position.set(0.208, 0.036, 0.058);
  pouchFlap.rotation.z = -0.14;
  const pouchClasp = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.022, 0.018), mats.trimGold);
  pouchClap(pouchClasp);
  function pouchClap(m: THREE.Mesh) {
    m.position.set(0.218, 0.012, 0.088);
  }
  pelvis.add(hipPouch, pouchFlap, pouchClasp);

  // Side Coat Tails (static hip flaps with gold border)
  for (const side of [-1, 1] as const) {
    const tailShape = new THREE.Shape();
    tailShape.moveTo(0, 0.06);
    tailShape.lineTo(side * 0.14, 0.04);
    tailShape.lineTo(side * 0.18, -0.26);
    tailShape.lineTo(side * 0.05, -0.3);
    tailShape.lineTo(0, -0.22);
    tailShape.closePath();
    const tailGeo = new THREE.ExtrudeGeometry(tailShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    const tailMesh = new THREE.Mesh(tailGeo, mats.outfitPrimary);
    tailMesh.position.set(side * 0.12, 0.02, -0.08);
    tailMesh.rotation.y = side * -0.52;
    pelvis.add(tailMesh);
  }

  // 2. Broad Tailored Double-Breasted Military Commander Coat + Scarf + Medals + Cross-Belt
  const torsoGrp = createContouredTorso(mats.outfitPrimary, mats.skin, mats.trimGold, false);
  torso.add(torsoGrp);

  // Slate-blue tactical inner vest V-panel + neck scarf
  const vestV = new THREE.Mesh(new THREE.ConeGeometry(0.082, 0.19, 4), mats.outfitSecondary);
  vestV.rotation.set(Math.PI, Math.PI / 4, 0);
  vestV.scale.set(1.0, 1.0, 0.38);
  vestV.position.set(0, 0.34, 0.178);
  torso.add(vestV);

  // High military standing collar piped in gold
  const highCollar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.122, 0.136, 0.095, 14, 1, true, Math.PI * 0.18, Math.PI * 1.64),
    mats.outfitPrimary
  );
  highCollar.rotation.y = Math.PI;
  highCollar.position.set(0, 0.455, 0.005);
  const collarGoldTop = new THREE.Mesh(new THREE.TorusGeometry(0.123, 0.011, 6, 16), mats.trimGold);
  collarGoldTop.rotation.x = Math.PI / 2;
  collarGoldTop.position.set(0, 0.5, 0.005);
  const collarScarf = new THREE.Mesh(new THREE.TorusGeometry(0.108, 0.026, 8, 16), mats.outfitSecondary);
  collarScarf.rotation.x = Math.PI / 2;
  collarScarf.position.set(0, 0.43, 0.012);
  torso.add(highCollar, collarGoldTop, collarScarf);

  // Gold coat lapel trim & 2 columns of 3 brass military buttons
  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.28, 0.018), mats.trimGold);
    lapel.position.set(side * 0.068, 0.25, 0.192);
    lapel.rotation.z = side * -0.1;
    torso.add(lapel);

    for (let r = 0; r < 3; r++) {
      const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.014, 10), mats.trimGold);
      btn.rotation.x = Math.PI / 2;
      btn.position.set(side * 0.048, 0.31 - r * 0.085, 0.198);
      torso.add(btn);
    }
  }

  // 3 Left-Chest Military Ribbon Medals (Crimson / Gold / Cobalt)
  const medalColors = [0xdc2626, 0xf59e0b, 0x2563eb];
  for (let i = 0; i < 3; i++) {
    const ribbonBar = new THREE.Mesh(
      new THREE.BoxGeometry(0.024, 0.018, 0.014),
      new THREE.MeshStandardMaterial({ color: medalColors[i], roughness: 0.45, metalness: 0.2 })
    );
    ribbonBar.position.set(-0.085 + i * 0.028, 0.34, 0.194);
    const medalDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.01, 10), mats.trimGold);
    medalDisc.rotation.x = Math.PI / 2;
    medalDisc.position.set(-0.085 + i * 0.028, 0.315, 0.195);
    torso.add(ribbonBar, medalDisc);
  }

  // Diagonal brown leather cross-chest belt with golden shoulder brooch
  const crossStrap = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.44, 0.022), mats.leather);
  crossStrap.position.set(0.01, 0.24, 0.184);
  crossStrap.rotation.z = -0.68;
  const shoulderBrooch = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), mats.trimGold);
  shoulderBrooch.scale.set(1, 1, 0.45);
  shoulderBrooch.position.set(0.145, 0.37, 0.155);
  torso.add(crossStrap, shoulderBrooch);

  // Flowing Tattered Commander Back Cape (split cloakL / cloakR joints on upper back)
  for (const side of [-1, 1] as const) {
    const capePivot = new THREE.Group();
    capePivot.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    capePivot.position.set(side * 0.06, 0.43, -0.155);

    const capeShape = new THREE.Shape();
    capeShape.moveTo(0, 0.02);
    capeShape.lineTo(side * 0.26, -0.05);
    capeShape.lineTo(side * 0.34, -0.62);
    capeShape.lineTo(side * 0.2, -0.55);
    capeShape.lineTo(side * 0.11, -0.68);
    capeShape.lineTo(0, -0.58);
    capeShape.closePath();

    const capeGeo = new THREE.ExtrudeGeometry(capeShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    const capeMesh = new THREE.Mesh(capeGeo, mats.outfitPrimary);
    capeMesh.rotation.x = 0.24;
    capeMesh.rotation.y = side * -0.12;
    capePivot.add(capeMesh);

    // Subtle slate-grey inner lining accent
    const innerRim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, 0.024), mats.trimGold);
    innerRim.position.set(side * 0.12, -0.03, -0.01);
    innerRim.rotation.z = side * -0.22;
    capePivot.add(innerRim);

    torso.add(capePivot);
    if (side === -1) joints.cloakL = capePivot;
    else joints.cloakR = capePivot;
  }

  // 3. Sculpted Rugged Head + Dark Charcoal Hair with Silvered Temples
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.0, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const silverTempleMat = new THREE.MeshStandardMaterial({
    color: 0x94a3b8,
    roughness: 0.55,
    metalness: 0.12,
  });

  const raivenCrownSpikes: Array<[number, number, number, number, number, number, number]> = [
    [0, 0.72, -0.04, 0.15, 0.25, 0, -0.45],
    [-0.17, 0.67, -0.08, 0.13, 0.24, 0.42, -0.42],
    [0.17, 0.67, -0.08, 0.13, 0.24, -0.42, -0.42],
    [0, 0.52, -0.34, 0.17, 0.26, 0, -1.0],
    [-0.22, 0.38, -0.33, 0.13, 0.24, 0.38, -1.12],
    [0.22, 0.38, -0.33, 0.13, 0.24, -0.38, -1.12],
  ];
  for (const [sx, sy, sz, sw, sh, rz, rx] of raivenCrownSpikes) {
    const sp = createCurvedHairSpike(sw, sh, sw * 0.95, -rz * 0.03, -0.06, mats.hair);
    sp.position.set(sx, sy, sz);
    sp.rotation.set(rx, 0, rz);
    headGroup.add(sp);
  }

  // Silvered temple side-swept hair streaks matching Raiven's 37-year-old look
  for (const side of [-1, 1] as const) {
    const templeStreak = createCurvedHairSpike(0.085, 0.22, 0.08, side * 0.04, -0.05, silverTempleMat);
    templeStreak.position.set(side * 0.315, 0.45, 0.04);
    templeStreak.rotation.set(-0.35, side * 0.25, side * -0.72);
    headGroup.add(templeStreak);
  }

  // 4. Heavy Steel & Gold Shoulder Pauldrons, Arm Gauntlets & Massive Cyan-Core Greatsword
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    // Curved steel shoulder pauldron with gold border
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
      mats.steel
    );
    pauldron.scale.set(1.12, 0.92, 1.08);
    pauldron.position.set(side * 0.015, 0.03, 0);
    pauldron.rotation.z = side * -0.28;
    const pauldronRim = new THREE.Mesh(new THREE.TorusGeometry(0.106, 0.014, 6, 16), mats.trimGold);
    pauldronRim.rotation.x = Math.PI / 2;
    pauldronRim.position.set(side * 0.015, 0.018, 0);
    pauldronRim.rotation.y = side * -0.28;
    armGrp.add(pauldron, pauldronRim);

    // Winged gold academy crest on right pauldron
    if (side === 1) {
      const wingCrest = createFeatheredWing(mats.trimGold, mats.trimGold, 1);
      wingCrest.scale.setScalar(0.14);
      wingCrest.position.set(0.08, 0.05, 0.06);
      wingCrest.rotation.set(0.2, 0.85, -0.35);
      armGrp.add(wingCrest);
    }

    // Military coat sleeve upper arm
    armGrp.add(createSculptedLimbSegment(0.072, 0.062, 0.22, mats.outfitPrimary));

    // Heavy steel-and-gold forearm gauntlet
    fGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.steel));
    fGrp.add(createSculptedLimbSegment(0.066, 0.056, 0.2, mats.steel));
    const gauntletTrim = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 6, 14), mats.trimGold);
    gauntletTrim.rotation.x = Math.PI / 2;
    gauntletTrim.position.y = -0.17;
    fGrp.add(gauntletTrim);

    const gloveHand = createSculptedHand(mats.leather, mats.skin, side, side === 1);
    gloveHand.position.y = -0.2;
    fGrp.add(gloveHand);

    // Massive Two-Handed Greatsword (Trọng kiếm lớn) in right hand
    if (side === 1) {
      const greatsword = new THREE.Group();

      // Heavy pommel + long two-handed leather hilt
      const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), mats.trimGold);
      pommel.position.y = -0.2;
      const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.3, 10), mats.leather);
      grip.position.y = -0.05;
      const gripRing = new THREE.Mesh(new THREE.TorusGeometry(0.029, 0.008, 6, 12), mats.trimGold);
      gripRing.rotation.x = Math.PI / 2;
      gripRing.position.y = -0.05;

      // Swept Golden Winged Crossguard + Cyan Focus Crystal Core
      const guardShape = new THREE.Shape();
      guardShape.moveTo(-0.2, 0.06);
      guardShape.quadraticCurveTo(-0.09, 0.01, 0, 0.05);
      guardShape.quadraticCurveTo(0.09, 0.01, 0.2, 0.06);
      guardShape.quadraticCurveTo(0.14, 0.14, 0, 0.155);
      guardShape.quadraticCurveTo(-0.14, 0.14, -0.2, 0.06);
      const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
        depth: 0.054,
        bevelEnabled: true,
        bevelThickness: 0.009,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      guardGeo.center();
      const guard = new THREE.Mesh(guardGeo, mats.trimGold);
      guard.position.y = 0.115;

      const coreGemFront = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), mats.emissiveAccent);
      coreGemFront.scale.set(0.95, 1.35, 0.6);
      coreGemFront.position.set(0, 0.12, 0.028);
      const coreGemBack = coreGemFront.clone();
      coreGemBack.position.z = -0.028;

      // Broad Heavy Beveled Greatsword Blade
      const bladeShape = new THREE.Shape();
      bladeShape.moveTo(-0.095, 0.13);
      bladeShape.lineTo(-0.105, 0.96);
      bladeShape.lineTo(0, 1.28);
      bladeShape.lineTo(0.105, 0.96);
      bladeShape.lineTo(0.095, 0.13);
      bladeShape.closePath();

      const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
        depth: 0.032,
        bevelEnabled: true,
        bevelThickness: 0.01,
        bevelSize: 0.008,
        bevelSegments: 2,
      });
      bladeGeo.translate(0, 0, -0.016);
      bladeGeo.rotateY(Math.PI / 2);
      const blade = new THREE.Mesh(bladeGeo, mats.steel);

      // Glowing cyan fuller channel down center of greatsword
      const fullerGlow = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.84, 0.036), mats.emissiveAccent);
      fullerGlow.position.y = 0.62;
      const goldSpine = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.42, 0.052), mats.trimGold);
      goldSpine.position.y = 0.34;

      greatsword.add(pommel, grip, gripRing, guard, coreGemFront, coreGemBack, blade, fullerGlow, goldSpine);
      greatsword.position.set(0.02, -0.04, 0.04);
      greatsword.rotation.set(Math.PI * 0.54, 0.18, -0.2);
      gloveHand.add(greatsword);
    }
  }

  // 5. Charcoal Trousers + Thigh Straps + Steel-Gold Knee Pads & Shin Greaves + Brown Combat Boots
  attachStandardLeg(legL, shinL, mats.outfitPrimary, mats.leather, mats.outfitSecondary, mats.trimGold, 0.2);
  attachStandardLeg(legR, shinR, mats.outfitPrimary, mats.leather, mats.outfitSecondary, mats.trimGold, 0.2);

  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    const thighStrap = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.011, 6, 14), mats.leather);
    thighStrap.rotation.x = Math.PI / 2;
    thighStrap.position.y = -0.11;
    legGrp.add(thighStrap);

    const kneeArmor = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.09, 0.065), mats.steel);
    kneeArmor.position.set(0, 0.01, 0.045);
    const kneeGold = new THREE.Mesh(new THREE.BoxGeometry(0.116, 0.024, 0.068), mats.trimGold);
    kneeGold.position.set(0, 0.046, 0.046);
    const shinGreave = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.15, 0.055), mats.steel);
    shinGreave.position.set(0, -0.11, 0.045);
    shinGrp.add(kneeArmor, kneeGold, shinGreave);
  }

  return { headMesh: faceMesh };
}

// ============================================================================
// 15. OMEGA — Norman Mechanical Transforming Automaton (Mecha Armor & Rail-Cannon)
// ============================================================================
export function buildOmegaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // 1. Armored Mechanical Pelvis, Hip Tassets & Gold Front Belt Emblem
  const pelvisCore = new THREE.Mesh(
    new THREE.CylinderGeometry(0.185, 0.205, 0.16, 12),
    mats.outfitSecondary
  );
  pelvisCore.position.y = 0.04;
  pelvis.add(pelvisCore);

  const waistBelt = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.068, 0.34), mats.outfitPrimary);
  waistBelt.position.y = 0.06;
  pelvis.add(waistBelt);

  const codpiece = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.15, 0.14), mats.outfitPrimary);
  codpiece.position.set(0, 0.02, 0.145);
  const codpieceGold = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.032, 0.045), mats.trimGold);
  codpieceGold.position.set(0, 0.08, 0.195);
  const codpieceCore = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.06, 0.025), mats.emissiveAccent);
  codpieceCore.position.set(0, 0.015, 0.208);
  pelvis.add(codpiece, codpieceGold, codpieceCore);

  for (const side of [-1, 1] as const) {
    const tasset = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.19, 0.26), mats.outfitPrimary);
    tasset.position.set(side * 0.225, 0.0, 0.01);
    tasset.rotation.z = side * -0.22;
    const tassetGold = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.16, 0.27), mats.trimGold);
    tassetGold.position.set(side * 0.275, -0.01, 0.01);
    tassetGold.rotation.z = side * -0.22;
    const hipTrim = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.05, 0.05), mats.emissiveAccent);
    hipTrim.position.set(side * 0.16, 0.06, 0.175);
    pelvis.add(tasset, tassetGold, hipTrim);
  }

  // 2. Layered Titanium-White & Gunmetal Mech Torso + Central Cyan Arc Reactor + Jet Thruster Pack + Shoulder Rail-Cannon
  const innerSpine = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.135, 0.42, 12), mats.outfitSecondary);
  innerSpine.position.y = 0.22;
  torso.add(innerSpine);

  const upperChest = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.26, 0.34), mats.outfitPrimary);
  upperChest.position.set(0, 0.32, 0.01);
  torso.add(upperChest);

  // Angled chest armor plates framing the Arc Reactor
  for (const side of [-1, 1] as const) {
    const pecPlate = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.17, 0.09), mats.whiteFabric);
    pecPlate.position.set(side * 0.125, 0.33, 0.16);
    pecPlate.rotation.y = side * -0.22;
    const pecGold = new THREE.Mesh(new THREE.BoxGeometry(0.195, 0.026, 0.096), mats.trimGold);
    pecGold.position.set(side * 0.125, 0.415, 0.162);
    pecGold.rotation.y = side * -0.22;
    const ribVent = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.024, 0.04), mats.emissiveAccent);
    ribVent.position.set(side * 0.13, 0.18, 0.145);
    ribVent.rotation.z = side * 0.26;
    torso.add(pecPlate, pecGold, ribVent);
  }

  // Collar yoke & glowing cyan Arc Reactor chest core
  const collarYoke = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.032, 8, 16), mats.trimGold);
  collarYoke.rotation.x = Math.PI / 2;
  collarYoke.position.y = 0.455;
  const reactorBezel = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.02, 10, 20), mats.trimGold);
  reactorBezel.position.set(0, 0.31, 0.188);
  const reactorSteelRing = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.014, 8, 20), mats.outfitSecondary);
  reactorSteelRing.position.set(0, 0.31, 0.194);
  const reactorCore = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), mats.emissiveAccent);
  reactorCore.scale.set(1, 1, 0.48);
  reactorCore.position.set(0, 0.31, 0.195);
  torso.add(collarYoke, reactorBezel, reactorSteelRing, reactorCore);

  // Twin Boost Jet Thruster Backpack (Chibi back thrusters)
  const backpack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.16), mats.outfitSecondary);
  backpack.position.set(0, 0.32, -0.2);
  torso.add(backpack);
  for (const side of [-1, 1] as const) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.08, 0.18, 10), mats.outfitPrimary);
    pod.position.set(side * 0.12, 0.28, -0.26);
    pod.rotation.x = 0.42;
    const nozzleGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.038, 0.04, 10), mats.emissiveAccent);
    nozzleGlow.position.set(side * 0.12, 0.19, -0.3);
    nozzleGlow.rotation.x = 0.42;
    torso.add(pod, nozzleGlow);
  }

  // Right-Shoulder Heavy Rail-Cannon (Pháo trụ trên vai phải)
  const shoulderCannon = new THREE.Group();
  shoulderCannon.position.set(0.24, 0.46, -0.14);

  const cannonMount = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.14), mats.outfitSecondary);
  cannonMount.position.set(0, 0.04, -0.02);
  const cannonReceiver = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.36), mats.outfitPrimary);
  cannonReceiver.position.set(0, 0.13, 0.08);
  const cannonGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.138, 0.04, 0.26), mats.trimGold);
  cannonGoldTrim.position.set(0, 0.18, 0.08);
  const cannonBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.068, 0.42, 12), mats.outfitSecondary);
  cannonBarrel.rotation.x = Math.PI / 2;
  cannonBarrel.position.set(0, 0.135, 0.38);
  const cannonJacket = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.11, 0.22), mats.whiteFabric);
  cannonJacket.position.set(0, 0.135, 0.32);
  const muzzleRing = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.014, 8, 16), mats.emissiveAccent);
  muzzleRing.position.set(0, 0.135, 0.59);
  const muzzleCore = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), mats.emissiveAccent);
  muzzleCore.position.set(0, 0.135, 0.575);
  shoulderCannon.add(cannonMount, cannonReceiver, cannonGoldTrim, cannonBarrel, cannonJacket, muzzleRing, muzzleCore);
  shoulderCannon.rotation.set(0.06, -0.08, -0.04);
  torso.add(shoulderCannon);

  // 3. Sculpted Mecha Helmet over Head (maintaining headMesh contract while concealing organic face)
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);

  const helmetDome = new THREE.Mesh(new THREE.SphereGeometry(0.415, 22, 18), mats.outfitPrimary);
  helmetDome.scale.set(1.03, 1.0, 1.04);
  helmetDome.position.set(0, 0.34, 0);
  headGroup.add(helmetDome);

  // Recessed gunmetal mecha faceplate with glowing cyan twin optic visor slits & chin guard
  const faceMask = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.29, 0.16), mats.outfitSecondary);
  faceMask.position.set(0, 0.28, 0.34);
  headGroup.add(faceMask);

  const browRidge = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.11, 0.2), mats.whiteFabric);
  browRidge.position.set(0, 0.45, 0.34);
  const foreheadCrest = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.16, 0.18), mats.outfitPrimary);
  foreheadCrest.position.set(0, 0.54, 0.32);
  const foreheadGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), mats.emissiveAccent);
  foreheadGem.scale.set(0.8, 1.25, 0.65);
  foreheadGem.position.set(0, 0.5, 0.415);
  const chinGuard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.11, 0.18), mats.outfitPrimary);
  chinGuard.position.set(0, 0.12, 0.36);
  const chinGold = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, 0.19), mats.trimGold);
  chinGold.position.set(0, 0.11, 0.365);
  headGroup.add(browRidge, foreheadCrest, foreheadGem, chinGuard, chinGold);

  for (const side of [-1, 1] as const) {
    // Glowing cyan angular optic visor eyes
    const opticEye = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.048, 0.05), mats.emissiveAccent);
    opticEye.position.set(side * 0.115, 0.32, 0.415);
    opticEye.rotation.z = side * 0.16;

    // Cheek ear pods + swept V-crest antennae
    const earPod = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.09, 12), mats.outfitSecondary);
    earPod.rotation.z = Math.PI / 2;
    earPod.position.set(side * 0.41, 0.31, 0.04);
    const earGlow = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10), mats.emissiveAccent);
    earGlow.rotation.z = Math.PI / 2;
    earGlow.position.set(side * 0.415, 0.31, 0.04);

    const antenna = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.24, 6), mats.whiteFabric);
    antenna.position.set(side * 0.38, 0.54, 0.08);
    antenna.rotation.z = side * -0.22;
    antenna.rotation.x = -0.18;
    const antennaBase = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.08, 0.08), mats.trimGold);
    antennaBase.position.set(side * 0.37, 0.42, 0.06);
    headGroup.add(opticEye, earPod, earGlow, antenna, antennaBase);
  }

  // 4. Heavy Shoulder Pauldrons with Cyan Cores, Gunmetal Pistons & Armored Mech Gauntlets
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.145, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      mats.outfitPrimary
    );
    pauldron.scale.set(1.16, 0.96, 1.12);
    pauldron.position.set(side * 0.02, 0.02, 0);
    pauldron.rotation.z = side * -0.32;

    const pauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.132, 0.018, 8, 16), mats.trimGold);
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.position.set(side * 0.02, 0.012, 0);
    pauldronTrim.rotation.y = side * -0.32;

    const shoulderCoreBezel = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 12), mats.trimGold);
    shoulderCoreBezel.rotation.z = Math.PI / 2;
    shoulderCoreBezel.position.set(side * 0.145, -0.005, 0.02);

    const shoulderCore = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.05, 12), mats.emissiveAccent);
    shoulderCore.rotation.z = Math.PI / 2;
    shoulderCore.position.set(side * 0.15, -0.005, 0.02);

    armGrp.add(pauldron, pauldronTrim, shoulderCoreBezel, shoulderCore);

    // Gunmetal articulated bicep cylinder
    armGrp.add(createSculptedLimbSegment(0.072, 0.062, 0.22, mats.outfitSecondary));

    // White & gold armored mech gauntlet + forearm energy node
    fGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), mats.outfitSecondary));
    fGrp.add(createSculptedLimbSegment(0.078, 0.068, 0.2, mats.outfitPrimary));

    const cuffGold = new THREE.Mesh(new THREE.TorusGeometry(0.07, 0.014, 6, 14), mats.trimGold);
    cuffGold.rotation.x = Math.PI / 2;
    cuffGold.position.y = -0.17;
    const wristNode = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.055, 0.04), mats.emissiveAccent);
    wristNode.position.set(side * 0.065, -0.1, 0.015);
    fGrp.add(cuffGold, wristNode);

    const mechFist = createSculptedHand(mats.outfitSecondary, mats.outfitPrimary, side, false);
    mechFist.scale.setScalar(1.16);
    mechFist.position.y = -0.2;
    fGrp.add(mechFist);
  }

  // 5. Heavy Armored Mech Thighs, Gold-Trimmed Knees, Greaves & Wide Robotic Sabatons
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.082, 12, 10), mats.outfitSecondary));
    legGrp.add(createSculptedLimbSegment(0.095, 0.08, 0.24, mats.outfitPrimary));

    const thighVent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.04), mats.emissiveAccent);
    thighVent.position.set(0, -0.1, 0.082);
    legGrp.add(thighVent);

    const kneeGuard = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.105, 0.075), mats.outfitPrimary);
    kneeGuard.position.set(0, 0.015, 0.055);
    const kneeGold = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.028, 0.08), mats.trimGold);
    kneeGold.position.set(0, 0.055, 0.056);

    const shinArmor = createSculptedLimbSegment(0.082, 0.07, 0.21, mats.outfitPrimary);
    const shinPlate = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.16, 0.068), mats.whiteFabric);
    shinPlate.position.set(0, -0.1, 0.05);
    const ankleNode = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.14, 10), mats.emissiveAccent);
    ankleNode.rotation.z = Math.PI / 2;
    ankleNode.position.set(0, -0.175, 0.01);

    const mechBoot = createSculptedChibiBoot(mats.outfitSecondary, mats.leather, mats.steel, 0.12);
    mechBoot.scale.set(1.12, 1.0, 1.14);
    mechBoot.position.y = -0.04;
    shinGrp.add(kneeGuard, kneeGold, shinArmor, shinPlate, ankleNode, mechBoot);
  }

  return { headMesh: faceMesh };
}

// ============================================================================
// 16. SKAI — Norman Academy Dual-Pistol Marksman (Blazer, Cyan Tie, Thigh Holster & Dual Pistols)
// ============================================================================
function createSkaiPistol(mats: ChibiMaterialSet): THREE.Group {
  const gun = new THREE.Group();

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.125, 0.056), mats.leather);
  grip.position.set(0, -0.055, -0.045);
  grip.rotation.x = 0.24;

  const frame = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.04, 0.24), mats.steel);
  frame.position.set(0, 0.005, 0.06);
  const triggerGuard = new THREE.Mesh(new THREE.TorusGeometry(0.024, 0.006, 6, 10), mats.steel);
  triggerGuard.rotation.y = Math.PI / 2;
  triggerGuard.position.set(0, -0.026, 0.028);

  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.054, 0.28), mats.outfitSecondary);
  slide.position.set(0, 0.042, 0.068);
  const barrelTip = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.017, 0.05, 10), mats.steel);
  barrelTip.rotation.x = Math.PI / 2;
  barrelTip.position.set(0, 0.04, 0.22);

  const frontSight = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.018, 0.02), mats.emissiveAccent);
  frontSight.position.set(0, 0.074, 0.19);
  const rearSight = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.016, 0.016), mats.trimGold);
  rearSight.position.set(0, 0.074, -0.055);

  gun.add(grip, frame, triggerGuard, slide, barrelTip, frontSight, rearSight);
  return gun;
}

export function buildSkaiChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // 1. Tactical Dark Trousers Pelvis, Utility Belt, Ammo Loops & Blazer Coat-Tails
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.205, 0.15, 16), mats.outfitSecondary);
  hip.position.y = 0.04;
  pelvis.add(hip);

  const utilBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.196, 0.202, 0.055, 18), mats.leather);
  utilBelt.position.y = 0.055;
  pelvis.add(utilBelt);

  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.052, 0.028), mats.steel);
  beltBuckle.position.set(0, 0.055, 0.202);
  pelvis.add(beltBuckle);

  for (let i = 0; i < 3; i++) {
    const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.05, 8), mats.trimGold);
    shell.position.set(-0.11 - i * 0.028, 0.058, 0.178 - i * 0.016);
    pelvis.add(shell);
  }

  for (const side of [-1, 1] as const) {
    const tail = new THREE.Group();
    tail.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    tail.position.set(side * 0.145, 0.04, -0.075);
    const panel = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.34, 0.022), mats.outfitPrimary);
    panel.position.y = -0.17;
    panel.rotation.set(0.22, side * 0.42, 0);
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.024, 0.026), mats.trimGold);
    goldEdge.position.y = -0.33;
    goldEdge.rotation.set(0.22, side * 0.42, 0);
    tail.add(panel, goldEdge);
    pelvis.add(tail);
    if (side === -1) joints.cloakL = tail;
    else joints.cloakR = tail;
  }

  // 2. Navy Norman Blazer Torso over Crisp White Shirt, Cyan Necktie, Academy Crest & Shoulder Harness
  const torsoGrp = createContouredTorso(mats.outfitPrimary, mats.skin, mats.trimGold, false);
  torso.add(torsoGrp);

  const whiteShirtV = new THREE.Mesh(new THREE.BoxGeometry(0.135, 0.28, 0.042), mats.whiteFabric);
  whiteShirtV.position.set(0, 0.29, 0.178);
  torso.add(whiteShirtV);

  const tie = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.22, 4), mats.accentColor);
  tie.rotation.z = Math.PI;
  tie.scale.set(1.0, 1.0, 0.32);
  tie.position.set(0, 0.3, 0.202);
  const tieKnot = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.044, 0.034), mats.accentColor);
  tieKnot.position.set(0, 0.4, 0.202);
  const tieBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.014, 0.014), mats.trimGold);
  tieBar.position.set(0, 0.3, 0.214);
  torso.add(tie, tieKnot, tieBar);

  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.24, 0.032), mats.trimGold);
    lapel.position.set(side * 0.072, 0.3, 0.19);
    lapel.rotation.z = side * -0.18;

    const epaulet = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.024, 0.072), mats.outfitPrimary);
    epaulet.position.set(side * 0.195, 0.445, 0);
    epaulet.rotation.z = side * -0.22;
    const epauletTrim = new THREE.Mesh(new THREE.BoxGeometry(0.114, 0.012, 0.076), mats.trimGold);
    epauletTrim.position.set(side * 0.195, 0.456, 0);
    epauletTrim.rotation.z = side * -0.22;

    const harness = new THREE.Mesh(new THREE.BoxGeometry(0.034, 0.38, 0.28), mats.leather);
    harness.position.set(side * 0.11, 0.25, 0.01);
    harness.rotation.z = side * 0.08;
    torso.add(lapel, epaulet, epauletTrim, harness);
  }

  const crestRim = new THREE.Mesh(new THREE.TorusGeometry(0.038, 0.008, 6, 16), mats.trimGold);
  crestRim.position.set(-0.115, 0.33, 0.198);
  const crestStar = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), mats.emissiveAccent);
  crestStar.position.set(-0.115, 0.33, 0.205);
  torso.add(crestRim, crestStar);

  // 3. Cheerful Sculpted Head + Tousled Warm-Blonde Anime Hair
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.03, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const skaiSpikes: Array<[number, number, number, number, number, number, number, number]> = [
    [0.02, 0.67, 0.01, 0.14, 0.17, 0.16, -0.22, -0.24],
    [-0.17, 0.62, -0.02, 0.13, 0.17, 0.15, 0.54, -0.26],
    [0.18, 0.61, -0.02, 0.13, 0.17, 0.15, -0.56, -0.26],
    [-0.29, 0.46, -0.08, 0.12, 0.18, 0.14, 0.88, -0.34],
    [0.29, 0.46, -0.08, 0.12, 0.18, 0.14, -0.88, -0.34],
    [0, 0.47, -0.31, 0.16, 0.19, 0.14, 0, -0.95],
    [-0.2, 0.33, -0.29, 0.14, 0.19, 0.13, 0.52, -1.12],
    [0.2, 0.33, -0.29, 0.14, 0.19, 0.13, -0.52, -1.12],
    [0, 0.21, -0.32, 0.18, 0.2, 0.13, 0, -1.35],
  ];
  for (const [sx, sy, sz, sw, sh, sd, rz, rx] of skaiSpikes) {
    const spike = createCurvedHairSpike(
      sw,
      sh,
      sd,
      -rz * 0.04,
      -0.06,
      sy > 0.66 ? mats.hairHighlight : mats.hair
    );
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx, 0, rz);
    headGroup.add(spike);
  }

  // 4. Navy Blazer Sleeves with Gold Double-Stripe Cuffs + Tactical Gloves + Dual Semi-Auto Pistols
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mats.outfitPrimary));
    armGrp.add(createSculptedLimbSegment(0.058, 0.048, 0.22, mats.outfitPrimary));

    if (side === -1) {
      const rankPatch = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.05, 0.06), mats.trimGold);
      rankPatch.position.set(-0.055, -0.09, 0);
      armGrp.add(rankPatch);
    }

    fGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), mats.outfitPrimary));
    fGrp.add(createSculptedLimbSegment(0.054, 0.044, 0.2, mats.outfitPrimary));
    const cuffGold = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.009, 6, 14), mats.trimGold);
    cuffGold.rotation.x = Math.PI / 2;
    cuffGold.position.y = -0.175;
    fGrp.add(cuffGold);

    const glovedHand = createSculptedHand(mats.leather, mats.trimGold, side, true);
    glovedHand.position.y = -0.2;
    fGrp.add(glovedHand);

    const pistol = createSkaiPistol(mats);
    pistol.position.set(side * 0.015, -0.02, 0.055);
    pistol.rotation.set(Math.PI * 0.44, side * -0.08, side * -0.08);
    glovedHand.add(pistol);
  }

  // 5. Charcoal Trousers + Thigh Straps + Right-Thigh Holster + Tall Lace Combat Boots
  attachStandardLeg(legL, shinL, mats.outfitSecondary, mats.leather, mats.outfitSecondary, mats.steel, 0.22);
  attachStandardLeg(legR, shinR, mats.outfitSecondary, mats.leather, mats.outfitSecondary, mats.steel, 0.22);

  for (const [side, legGrp] of [
    [-1, legL],
    [1, legR],
  ] as const) {
    const thighStrap = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.01, 6, 14), mats.leather);
    thighStrap.rotation.x = Math.PI / 2;
    thighStrap.position.y = -0.11;
    legGrp.add(thighStrap);

    if (side === 1) {
      const holster = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.12, 0.07), mats.leather);
      holster.position.set(0.082, -0.12, 0.01);
      const holsterBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.054, 0.022, 0.076), mats.steel);
      holsterBuckle.position.set(0.082, -0.08, 0.01);
      legGrp.add(holster, holsterBuckle);
    }
  }

  return { headMesh: faceMesh };
}

// ============================================================================
// 17. UPMAX — Boy Mechanical Genius with Twin Transforming Robot Bikes
// ============================================================================
function createUpmaxTechBlaster(mats: ChibiMaterialSet): THREE.Group {
  const grp = new THREE.Group();

  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.088, 0.046), mats.leather);
  grip.position.set(0, -0.025, 0.012);
  grip.rotation.x = 0.24;

  const receiver = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.056, 0.165), mats.outfitSecondary);
  receiver.position.set(0, 0.028, 0.072);

  const upperShroud = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.032, 0.155), mats.steel);
  upperShroud.position.set(0, 0.054, 0.074);

  const powerCore = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.018, 0.085), mats.emissiveAccent);
  powerCore.position.set(0, 0.038, 0.09);

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.016, 0.072, 10), mats.trimGold);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.036, 0.178);

  const muzzleGlow = new THREE.Mesh(new THREE.TorusGeometry(0.016, 0.0045, 6, 12), mats.emissiveAccent);
  muzzleGlow.position.set(0, 0.036, 0.214);

  grp.add(grip, receiver, upperShroud, powerCore, barrel, muzzleGlow);
  return grp;
}

function createUpmaxTransformingBikePod(mats: ChibiMaterialSet, side: -1 | 1): THREE.Group {
  const bike = new THREE.Group();

  // Front & rear tires with glowing cyan energy rims
  for (const wz of [-0.155, 0.165]) {
    const tire = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.068, 16), mats.outfitSecondary);
    tire.rotation.z = Math.PI / 2;
    tire.position.set(0, 0.105, wz);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.013, 8, 16), mats.emissiveAccent);
    rim.rotation.y = Math.PI / 2;
    rim.position.set(side * 0.036, 0.105, wz);

    const innerRim = new THREE.Mesh(new THREE.TorusGeometry(0.074, 0.011, 8, 14), mats.emissiveAccent);
    innerRim.rotation.y = Math.PI / 2;
    innerRim.position.set(-side * 0.036, 0.105, wz);

    const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.074, 10), mats.steel);
    hub.rotation.z = Math.PI / 2;
    hub.position.set(0, 0.105, wz);

    bike.add(tire, rim, innerRim, hub);
  }

  // Sculpted chassis block & silver-white aerodynamic fairing
  const engineBlock = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.135, 0.24), mats.outfitPrimary);
  engineBlock.position.set(0, 0.155, 0.0);

  const goldEngineCore = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.14, 10), mats.trimGold);
  goldEngineCore.rotation.z = Math.PI / 2;
  goldEngineCore.position.set(0, 0.135, 0.01);

  const upperFairing = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.31), mats.whiteFabric);
  upperFairing.position.set(0, 0.235, 0.035);
  upperFairing.rotation.x = -0.14;

  const frontCowl = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.18, 6), mats.whiteFabric);
  frontCowl.rotation.x = Math.PI / 2;
  frontCowl.scale.set(0.85, 1.0, 0.72);
  frontCowl.position.set(0, 0.245, 0.21);

  const goldCowlTrim = new THREE.Mesh(new THREE.BoxGeometry(0.152, 0.024, 0.18), mats.trimGold);
  goldCowlTrim.position.set(0, 0.265, 0.11);
  goldCowlTrim.rotation.x = -0.16;

  // Glowing cyan twin headlight visor
  const headlight = new THREE.Mesh(new THREE.BoxGeometry(0.105, 0.032, 0.03), mats.emissiveAccent);
  headlight.position.set(0, 0.23, 0.255);

  // Twin gold front suspension forks
  for (const fx of [-0.048, 0.048]) {
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.012, 0.21, 8), mats.trimGold);
    fork.position.set(fx, 0.19, 0.145);
    fork.rotation.x = 0.28;
    bike.add(fork);
  }

  // Handlebars + windshield visor
  const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.19, 8), mats.steel);
  handleBar.rotation.z = Math.PI / 2;
  handleBar.position.set(0, 0.31, 0.105);

  // Sleek tail & twin silver exhaust mufflers
  const seat = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.045, 0.15), mats.leather);
  seat.position.set(0, 0.245, -0.09);
  seat.rotation.x = 0.12;

  for (const ex of [-0.062, 0.062]) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.026, 0.16, 8), mats.steel);
    pipe.rotation.x = Math.PI / 2 - 0.24;
    pipe.position.set(ex, 0.155, -0.175);
    bike.add(pipe);
  }

  bike.add(
    engineBlock,
    goldEngineCore,
    upperFairing,
    frontCowl,
    goldCowlTrim,
    headlight,
    handleBar,
    seat
  );
  return bike;
}

export function buildUpmaxChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  // 1. Charcoal Shorts Hip + Brown Utility Belt + Pouches + Steel Wrench
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.205, 0.14, 16), mats.outfitSecondary);
  hip.position.y = 0.04;
  pelvis.add(hip);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.202, 0.208, 0.056, 18), mats.leather);
  belt.position.y = 0.065;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.052, 0.032), mats.trimGold);
  buckle.position.set(0, 0.065, 0.205);
  pelvis.add(belt, buckle);

  // Utility tool pouches on both hips + mechanic's steel wrench on right hip
  for (const side of [-1, 1] as const) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.095, 0.095), mats.leather);
    pouch.position.set(side * 0.215, 0.015, 0.02);
    const pouchFlap = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.028, 0.102), mats.trimGold);
    pouchFlap.position.set(side * 0.215, 0.048, 0.02);
    pelvis.add(pouch, pouchFlap);
  }

  const wrenchShaft = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.18, 0.016), mats.steel);
  wrenchShaft.position.set(-0.215, -0.02, 0.085);
  wrenchShaft.rotation.z = -0.22;
  const wrenchHead = new THREE.Mesh(new THREE.TorusGeometry(0.026, 0.009, 6, 12, Math.PI * 1.45), mats.steel);
  wrenchHead.position.set(-0.196, 0.075, 0.085);
  wrenchHead.rotation.z = 0.5;
  pelvis.add(wrenchShaft, wrenchHead);

  // 2. Crisp White Collared Shirt under Open-Front Dark Navy Utility Vest + Cross-Body Strap
  const innerShirt = createContouredTorso(mats.whiteFabric, mats.skin, mats.trimGold, false);
  torso.add(innerShirt);

  // Back vest panel + left/right open-front navy vest panels (avoids Z-fighting with white shirt placket)
  const vestBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.204, 0.192, 0.4, 16, 1, false, Math.PI * 0.55, Math.PI * 0.9),
    mats.outfitPrimary
  );
  vestBack.scale.set(1.06, 1.0, 0.86);
  vestBack.position.set(0, 0.235, -0.008);
  torso.add(vestBack);

  for (const side of [-1, 1] as const) {
    const vestPanel = new THREE.Mesh(new THREE.BoxGeometry(0.118, 0.37, 0.29), mats.outfitPrimary);
    vestPanel.position.set(side * 0.105, 0.235, 0.012);
    vestPanel.rotation.y = side * -0.14;

    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.18, 0.036), mats.outfitPrimary);
    lapel.position.set(side * 0.068, 0.365, 0.165);
    lapel.rotation.z = side * -0.22;

    const collarWing = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.052, 0.048), mats.whiteFabric);
    collarWing.position.set(side * 0.058, 0.445, 0.142);
    collarWing.rotation.set(0.22, side * -0.2, side * -0.35);

    const chestPocket = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.088, 0.034), mats.outfitPrimary);
    chestPocket.position.set(side * 0.112, 0.305, 0.162);
    const pocketFlap = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.024, 0.038), mats.leather);
    pocketFlap.position.set(side * 0.112, 0.34, 0.164);
    const pocketSnap = new THREE.Mesh(new THREE.SphereGeometry(0.01, 8, 8), mats.trimGold);
    pocketSnap.position.set(side * 0.112, 0.335, 0.184);

    const shoulderStrap = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.032, 0.28), mats.leather);
    shoulderStrap.position.set(side * 0.135, 0.452, 0.0);
    const shoulderBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.036, 0.034), mats.trimGold);
    shoulderBuckle.position.set(side * 0.135, 0.456, 0.08);

    torso.add(vestPanel, lapel, collarWing, chestPocket, pocketFlap, pocketSnap, shoulderStrap, shoulderBuckle);
  }

  // Open white shirt center placket & collar buttons
  const shirtPlacket = new THREE.Mesh(new THREE.BoxGeometry(0.082, 0.32, 0.032), mats.whiteFabric);
  shirtPlacket.position.set(0, 0.275, 0.156);
  torso.add(shirtPlacket);

  // Diagonal brown leather cross-body strap clear in front of vest
  const crossStrap = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.49, 0.368), mats.leather);
  crossStrap.position.set(0.0, 0.255, 0.008);
  crossStrap.rotation.z = 0.62;
  const strapChestBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.048, 0.03), mats.trimGold);
  strapChestBuckle.position.set(0.04, 0.295, 0.194);
  torso.add(crossStrap, strapChestBuckle);

  // 3. Cheerful Sculpted Head + Spiky Chestnut Hair + Signature Brass/Cyan Aviator Goggles
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.03, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const upmaxSpikes: Array<[number, number, number, number, number, number, number, number]> = [
    [0.01, 0.67, 0.02, 0.15, 0.18, 0.16, -0.18, -0.22],
    [-0.18, 0.62, -0.02, 0.14, 0.18, 0.15, 0.56, -0.24],
    [0.19, 0.61, -0.02, 0.14, 0.18, 0.15, -0.58, -0.24],
    [-0.31, 0.46, -0.06, 0.13, 0.19, 0.14, 0.92, -0.32],
    [0.31, 0.46, -0.06, 0.13, 0.19, 0.14, -0.92, -0.32],
    [0, 0.47, -0.31, 0.17, 0.2, 0.14, 0, -0.95],
    [-0.21, 0.33, -0.29, 0.15, 0.19, 0.13, 0.54, -1.12],
    [0.21, 0.33, -0.29, 0.15, 0.19, 0.13, -0.54, -1.12],
  ];
  for (const [sx, sy, sz, sw, sh, sd, rz, rx] of upmaxSpikes) {
    const spike = createCurvedHairSpike(
      sw,
      sh,
      sd,
      -rz * 0.04,
      -0.06,
      sy > 0.65 ? mats.hairHighlight : mats.hair
    );
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx, 0, rz);
    headGroup.add(spike);
  }

  // Brass & Cyan Aviator Inventor Goggles clearly perched outside forehead bangs
  const goggleBand = new THREE.Mesh(new THREE.TorusGeometry(0.382, 0.024, 8, 24), mats.leather);
  goggleBand.rotation.x = Math.PI / 2 - 0.18;
  goggleBand.position.set(0, 0.485, -0.005);
  headGroup.add(goggleBand);

  for (const side of [-1, 1] as const) {
    const frame = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.092, 0.072, 16), mats.trimGold);
    frame.rotation.x = Math.PI / 2 - 0.22;
    frame.rotation.z = side * -0.14;
    frame.position.set(side * 0.125, 0.515, 0.368);

    const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.066, 0.078, 14), mats.emissiveAccent);
    lens.rotation.x = Math.PI / 2 - 0.22;
    lens.rotation.z = side * -0.14;
    lens.position.set(side * 0.125, 0.515, 0.372);
    headGroup.add(frame, lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.036), mats.leather);
  bridge.position.set(0, 0.515, 0.388);
  headGroup.add(bridge);

  // 4. Rolled-Sleeve White Shirt + Tanned Forearms + Cyan Tech Gauntlets + Personal Blaster
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), mats.whiteFabric));
    const upperSleeve = createSculptedLimbSegment(0.058, 0.05, 0.18, mats.whiteFabric);
    armGrp.add(upperSleeve);
    const sleeveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 12), mats.whiteFabric);
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.y = -0.17;
    armGrp.add(sleeveCuff);

    fGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.044, 8, 8), mats.skin));
    fGrp.add(createSculptedLimbSegment(0.046, 0.038, 0.2, mats.skin));

    // Glowing cyan tech wrist gauntlet
    const gauntlet = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.044, 0.072, 12), mats.leather);
    gauntlet.position.y = -0.16;
    const gauntletCore = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.032, 0.054), mats.emissiveAccent);
    gauntletCore.position.set(0, -0.16, 0.028);
    fGrp.add(gauntlet, gauntletCore);

    const glove = createSculptedHand(mats.leather, mats.emissiveAccent, side, true);
    glove.position.y = -0.2;
    fGrp.add(glove);

    if (side === 1) {
      const blaster = createUpmaxTechBlaster(mats);
      blaster.position.set(0.014, -0.02, 0.052);
      blaster.rotation.set(Math.PI * 0.44, -0.06, -0.06);
      glove.add(blaster);
    }
  }

  // 5. Charcoal Cargo Shorts + Thigh Straps + Bare Calves + Strapped Mechanic Boots
  for (const [side, legGrp, shinGrp] of [
    [-1, legL, shinL],
    [1, legR, shinR],
  ] as const) {
    const hipBall = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), mats.outfitSecondary);
    legGrp.add(hipBall);

    const cargoShort = createSculptedLimbSegment(0.084, 0.076, 0.21, mats.outfitSecondary);
    legGrp.add(cargoShort);

    const thighPocket = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.092, 0.082), mats.outfitSecondary);
    thighPocket.position.set(side * 0.076, -0.11, 0.005);
    const thighStrap = new THREE.Mesh(new THREE.TorusGeometry(0.079, 0.01, 6, 14), mats.leather);
    thighStrap.rotation.x = Math.PI / 2;
    thighStrap.position.y = -0.15;
    legGrp.add(thighPocket, thighStrap);

    const knee = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), mats.skin);
    const calf = createSculptedLimbSegment(0.056, 0.048, 0.14, mats.skin);
    shinGrp.add(knee, calf);

    const boot = createSculptedChibiBoot(mats.outfitSecondary, mats.leather, mats.leather, 0.16);
    boot.position.y = -0.04;
    shinGrp.add(boot);
  }

  // 6. 02 Grounded Transforming Cyber-Robot Motorcycles flanking Upmax (strictly no orbiting idle rings)
  const rootParent = pelvis.parent;
  if (rootParent) {
    for (const side of [-1, 1] as const) {
      const bikePod = createUpmaxTransformingBikePod(mats, side);
      bikePod.name = side === -1 ? 'upmax_bike_L' : 'upmax_bike_R';
      const windscreen = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.068, 0.018), mats.emissiveAccent);
      windscreen.position.set(0, 0.305, 0.175);
      windscreen.rotation.x = -0.58;
      bikePod.add(windscreen);
      bikePod.scale.setScalar(1.24);
      bikePod.position.set(side * 0.64, 0.0, -0.08);
      bikePod.rotation.y = side * -0.24;
      rootParent.add(bikePod);
    }
  }

  return { headMesh: faceMesh };
}

function createVioletSinglePistol(mats: ChibiMaterialSet): THREE.Group {
  const gun = new THREE.Group();
  const gunmetalMat = new THREE.MeshStandardMaterial({
    color: 0x334155,
    metalness: 0.78,
    roughness: 0.28,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    metalness: 0.86,
    roughness: 0.18,
  });
  const roseGlowMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0xa855f7,
    emissiveIntensity: 1.15,
    roughness: 0.22,
    metalness: 0.3,
  });

  // Grip with leather wrap
  const grip = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.13, 0.058), mats.leather);
  grip.position.set(0, -0.058, -0.02);
  grip.rotation.x = 0.24;

  // Lower frame + trigger guard
  const lowerFrame = new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.046, 0.22), gunmetalMat);
  lowerFrame.position.set(0, 0.015, 0.045);

  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.036, 0.068), gunmetalMat);
  guard.position.set(0, -0.026, 0.048);

  // Sleek silver semi-auto slide
  const slide = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.052, 0.27), silverMat);
  slide.position.set(0, 0.052, 0.058);

  // Top sight rail & rose emblem accent on both sides of slide
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.018, 0.22), gunmetalMat);
  rail.position.set(0, 0.084, 0.052);
  const roseGemL = new THREE.Mesh(new THREE.OctahedronGeometry(0.018, 0), roseGlowMat);
  roseGemL.position.set(-0.03, 0.052, 0.028);
  const roseGemR = roseGemL.clone();
  roseGemR.position.x = 0.03;

  // Barrel & muzzle tip
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.019, 0.12, 10), gunmetalMat);
  barrel.rotation.x = Math.PI / 2;
  barrel.position.set(0, 0.048, 0.22);

  const muzzleCore = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 10), roseGlowMat);
  muzzleCore.rotation.x = Math.PI / 2;
  muzzleCore.position.set(0, 0.048, 0.28);

  // Rear hammer spur
  const hammer = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.03, 0.032), silverMat);
  hammer.position.set(0, 0.064, -0.082);
  hammer.rotation.x = -0.35;

  gun.add(grip, lowerFrame, guard, slide, rail, roseGemL, roseGemR, barrel, muzzleCore, hammer);
  return gun;
}

export function buildVioletChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const silverTrimMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    metalness: 0.8,
    roughness: 0.25,
  });
  const stockingMat = new THREE.MeshStandardMaterial({
    color: 0x3b3545,
    roughness: 0.65,
    metalness: 0.05,
  });
  const purpleLapelMat = new THREE.MeshStandardMaterial({
    color: 0x6b21a8,
    roughness: 0.45,
    metalness: 0.12,
  });

  // 1. Fitted black corset top + open cropped leather jacket + choker strap + silver buckle
  const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.122, 0.34, 14), mats.outfitPrimary);
  corset.scale.set(1.06, 1, 0.86);
  corset.position.y = 0.2;
  torso.add(corset);

  const corsetStrap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.032, 0.24), mats.leather);
  corsetStrap.scale.set(1.04, 1, 0.92);
  corsetStrap.position.set(0, 0.21, 0.01);
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.044, 0.022), silverTrimMat);
  buckle.position.set(0, 0.21, 0.122);
  torso.add(corsetStrap, buckle);

  const neckCollar = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.08, 12), mats.skin);
  neckCollar.position.y = 0.41;
  const choker = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.012, 6, 16), mats.leather);
  choker.rotation.x = Math.PI / 2;
  choker.position.y = 0.405;
  const chokerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), mats.emissiveAccent);
  chokerGem.position.set(0, 0.398, 0.086);
  torso.add(neckCollar, choker, chokerGem);

  const jacketBack = new THREE.Mesh(
    new THREE.CylinderGeometry(0.168, 0.155, 0.22, 14, 1, false, Math.PI * 0.45, Math.PI * 1.1),
    mats.outfitPrimary
  );
  jacketBack.scale.set(1.06, 1, 0.92);
  jacketBack.position.y = 0.295;
  torso.add(jacketBack);

  for (const side of [-1, 1] as const) {
    const jacketPanel = new THREE.Mesh(new THREE.BoxGeometry(0.095, 0.21, 0.19), mats.outfitPrimary);
    jacketPanel.position.set(side * 0.118, 0.295, 0.015);
    jacketPanel.rotation.y = side * -0.18;
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.19, 0.036), purpleLapelMat);
    lapel.position.set(side * 0.074, 0.3, 0.116);
    lapel.rotation.z = side * 0.18;
    const shoulderPad = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.outfitPrimary);
    shoulderPad.scale.set(1.1, 0.65, 1.0);
    shoulderPad.position.set(side * 0.165, 0.37, 0);
    torso.add(jacketPanel, lapel, shoulderPad);
  }

  const collarArc = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.022, 8, 16, Math.PI * 1.25), mats.outfitPrimary);
  collarArc.rotation.x = Math.PI / 2;
  collarArc.rotation.z = -Math.PI * 0.125;
  collarArc.position.y = 0.395;
  torso.add(collarArc);

  // 2. Pelvis: Black shorts + silver-studded belt + rose-engraved right hip pouch/holster + split asymmetric coattails
  const shortsHip = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.16, 0.16, 14), mats.outfitPrimary);
  shortsHip.scale.set(1.06, 1, 0.9);
  shortsHip.position.y = 0.02;
  pelvis.add(shortsHip);

  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.02, 8, 20), silverTrimMat);
  belt.rotation.x = Math.PI / 2;
  belt.scale.set(1.06, 0.92, 1);
  belt.position.y = 0.075;
  const beltBuckle = new THREE.Mesh(new THREE.BoxGeometry(0.064, 0.048, 0.026), silverTrimMat);
  beltBuckle.position.set(0, 0.075, 0.146);
  const beltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.016, 0), mats.emissiveAccent);
  beltGem.position.set(0, 0.075, 0.164);
  pelvis.add(belt, beltBuckle, beltGem);

  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.076, 0.135, 0.12), mats.outfitPrimary);
  pouch.position.set(0.165, -0.02, 0.02);
  pouch.rotation.z = -0.14;
  const pouchTrim = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.115, 0.1), silverTrimMat);
  pouchTrim.position.set(0.204, -0.02, 0.02);
  pouchTrim.rotation.z = -0.14;
  const pouchRose = new THREE.Mesh(new THREE.OctahedronGeometry(0.024, 0), mats.emissiveAccent);
  pouchRose.position.set(0.215, -0.018, 0.02);
  pelvis.add(pouch, pouchTrim, pouchRose);

  const sash = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.24, 0.018), purpleLapelMat);
  sash.position.set(-0.145, -0.08, 0.04);
  sash.rotation.set(0.18, 0.2, 0.24);
  pelvis.add(sash);

  const cloakL = new THREE.Group();
  cloakL.name = 'chibi_cloakL';
  cloakL.position.set(-0.11, 0.08, -0.09);
  const cloakLShape = new THREE.Shape();
  cloakLShape.moveTo(0, 0);
  cloakLShape.lineTo(-0.16, -0.06);
  cloakLShape.quadraticCurveTo(-0.26, -0.26, -0.3, -0.44);
  cloakLShape.lineTo(-0.08, -0.38);
  cloakLShape.quadraticCurveTo(-0.04, -0.2, 0, 0);
  const cloakLGeo = new THREE.ExtrudeGeometry(cloakLShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  const cloakLMesh = new THREE.Mesh(cloakLGeo, mats.outfitPrimary);
  cloakLMesh.rotation.y = 0.28;
  const cloakLTrim = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.028), silverTrimMat);
  cloakLTrim.position.set(-0.2, -0.34, 0.01);
  cloakLTrim.rotation.z = Math.PI / 4;
  cloakLMesh.add(cloakLTrim);
  cloakL.add(cloakLMesh);
  pelvis.add(cloakL);
  joints.cloakL = cloakL;

  const cloakR = new THREE.Group();
  cloakR.name = 'chibi_cloakR';
  cloakR.position.set(0.11, 0.08, -0.09);
  const cloakRShape = new THREE.Shape();
  cloakRShape.moveTo(0, 0);
  cloakRShape.lineTo(0.16, -0.06);
  cloakRShape.quadraticCurveTo(0.24, -0.24, 0.27, -0.4);
  cloakRShape.lineTo(0.08, -0.35);
  cloakRShape.quadraticCurveTo(0.04, -0.18, 0, 0);
  const cloakRGeo = new THREE.ExtrudeGeometry(cloakRShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.005,
    bevelSize: 0.004,
    bevelSegments: 1,
  });
  const cloakRMesh = new THREE.Mesh(cloakRGeo, mats.outfitPrimary);
  cloakRMesh.rotation.y = -0.28;
  const cloakRTrim = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.056, 0.028), silverTrimMat);
  cloakRTrim.position.set(0.18, -0.31, 0.01);
  cloakRTrim.rotation.z = Math.PI / 4;
  cloakRMesh.add(cloakRTrim);
  cloakR.add(cloakRMesh);
  pelvis.add(cloakR);
  joints.cloakR = cloakR;

  // 3. Sculpted chibi head + violet anime eyes + swept dark-indigo bangs + high twin-tails + crossed metallic hairpins
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);

  addOpenFaceHairShell(headGroup, mats.hair, 1.03, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const hairTailGroup = new THREE.Group();
  hairTailGroup.name = 'chibi_hairTail';
  hairTailGroup.position.set(0, 0.44, -0.1);

  const createFlowingTwinTailStrand = (
    points: THREE.Vector3[],
    baseR: number,
    mat: THREE.Material
  ): THREE.Mesh => {
    const curve = new THREE.CatmullRomCurve3(points);
    const tubularSegs = 18;
    const radialSegs = 10;
    const geo = new THREE.TubeGeometry(curve, tubularSegs, baseR, radialSegs, false);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const ringVerts = radialSegs + 1;
    const center = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let s = 0; s <= tubularSegs; s++) {
      const t = s / tubularSegs;
      curve.getPointAt(t, center);
      // Plump upper tail -> graceful silky taper at tip
      const scale =
        t < 0.22
          ? THREE.MathUtils.lerp(0.62, 1.08, t / 0.22)
          : Math.max(0.08, 1.08 * Math.pow(1 - (t - 0.22) / 0.78, 0.85));
      for (let r = 0; r < ringVerts; r++) {
        const idx = s * ringVerts + r;
        v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(scale).add(center);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  };

  for (const side of [-1, 1] as const) {
    // Purple hair tie cuff perched flush on upper back-side of hair dome
    const tie = new THREE.Mesh(new THREE.TorusGeometry(0.072, 0.022, 8, 16), purpleLapelMat);
    tie.position.set(side * 0.36, 0.05, -0.02);
    tie.rotation.y = side * 0.75;
    hairTailGroup.add(tie);

    // Crossed metallic silver/lavender hairpin spikes clearly projecting above each tie
    for (const pIdx of [-1, 1] as const) {
      const pinShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 6), silverTrimMat);
      pinShaft.position.set(side * 0.38, 0.14, 0.0);
      pinShaft.rotation.z = side * -0.18 + pIdx * 0.44;
      pinShaft.rotation.x = pIdx * 0.12;
      const pinTip = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.058, 6), mats.hairHighlight);
      pinTip.position.set(0, 0.12, 0);
      pinShaft.add(pinTip);
      hairTailGroup.add(pinShaft);
    }

    // Main lush dark-indigo twin-tail ribbon arcing outward & cascading gracefully downward
    const tailMain = createFlowingTwinTailStrand(
      [
        new THREE.Vector3(side * 0.35, 0.05, -0.02),
        new THREE.Vector3(side * 0.5, 0.03, -0.08),
        new THREE.Vector3(side * 0.58, -0.18, -0.15),
        new THREE.Vector3(side * 0.54, -0.44, -0.19),
        new THREE.Vector3(side * 0.61, -0.66, -0.14),
      ],
      0.1,
      mats.hair
    );
    hairTailGroup.add(tailMain);

    // Lavender highlight curl sweeping over the outer face of each twin-tail
    const tailHi = createFlowingTwinTailStrand(
      [
        new THREE.Vector3(side * 0.36, 0.06, -0.0),
        new THREE.Vector3(side * 0.52, 0.05, -0.05),
        new THREE.Vector3(side * 0.62, -0.15, -0.1),
        new THREE.Vector3(side * 0.64, -0.39, -0.09),
      ],
      0.062,
      mats.hairHighlight
    );
    hairTailGroup.add(tailHi);

    // Secondary trailing lower lock for fuller 3/4 & rear silhouette
    const tailInner = createFlowingTwinTailStrand(
      [
        new THREE.Vector3(side * 0.34, 0.02, -0.05),
        new THREE.Vector3(side * 0.44, -0.1, -0.16),
        new THREE.Vector3(side * 0.46, -0.36, -0.22),
        new THREE.Vector3(side * 0.4, -0.56, -0.18),
      ],
      0.072,
      mats.hair
    );
    hairTailGroup.add(tailInner);
  }
  headPivot.add(hairTailGroup);
  joints.hairTail = hairTailGroup;

  // 4. Cropped jacket sleeves with royal purple cuffs + fingerless tactical gloves + single silver pistol (right hand)
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), mats.outfitPrimary));
    armGrp.add(createSculptedLimbSegment(0.056, 0.048, 0.18, mats.outfitPrimary));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.051, 0.014, 6, 12), purpleLapelMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.165;
    armGrp.add(cuff);

    fGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), mats.skin));
    fGrp.add(createSculptedLimbSegment(0.043, 0.036, 0.19, mats.skin));

    const glove = createSculptedHand(mats.leather, mats.emissiveAccent, side, true);
    glove.position.y = -0.195;
    fGrp.add(glove);

    if (side === 1) {
      const pistol = createVioletSinglePistol(mats);
      pistol.scale.setScalar(1.14);
      pistol.position.set(0.016, -0.02, 0.06);
      pistol.rotation.set(Math.PI * 0.46, -0.04, -0.04);
      glove.add(pistol);
    }
  }

  // 5. Black shorts legs + bare thigh strip + garter strap + continuous dark thigh-high stockings + lace-up combat boots
  for (const [side, legGrp, shinGrp] of [
    [-1, legL, shinL],
    [1, legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 8), mats.outfitPrimary));
    const shortLeg = createSculptedLimbSegment(0.08, 0.072, 0.095, mats.outfitPrimary);
    legGrp.add(shortLeg);

    // Note: createSculptedLimbSegment sets position.y = -len (top is at position.y + len, bottom at position.y)
    const bareThigh = createSculptedLimbSegment(0.069, 0.063, 0.09, mats.skin);
    bareThigh.position.y = -0.175;
    legGrp.add(bareThigh);

    if (side === -1) {
      const garter = new THREE.Mesh(new THREE.TorusGeometry(0.067, 0.011, 6, 14), mats.leather);
      garter.rotation.x = Math.PI / 2;
      garter.position.y = -0.135;
      const garterDiamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), silverTrimMat);
      garterDiamond.position.set(0, -0.135, 0.071);
      legGrp.add(garter, garterDiamond);
    }

    const stockingTop = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.012, 6, 14), mats.outfitPrimary);
    stockingTop.rotation.x = Math.PI / 2;
    stockingTop.position.y = -0.168;
    legGrp.add(stockingTop);

    // Seamless upper stocking wrapping down past shin pivot (-0.24) into knee sphere
    const stockingThigh = createSculptedLimbSegment(0.063, 0.056, 0.1, stockingMat);
    stockingThigh.position.y = -0.258;
    legGrp.add(stockingThigh);

    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), stockingMat));
    const calf = createSculptedLimbSegment(0.056, 0.048, 0.17, stockingMat);
    shinGrp.add(calf);

    const boot = createSculptedChibiBoot(mats.outfitPrimary, mats.leather, silverTrimMat, 0.17);
    boot.position.y = -0.04;
    shinGrp.add(boot);
  }

  return { headMesh: faceMesh };
}

function createWindyWindChime(mats: ChibiMaterialSet): THREE.Group {
  const chime = new THREE.Group();
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    metalness: 0.88,
    roughness: 0.18,
  });
  const tealRibbonMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    roughness: 0.45,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 0.45,
    roughness: 0.35,
    metalness: 0.1,
  });

  // Ring handle held in left hand
  const handleRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 14), silverMat);
  handleRing.position.y = 0.02;

  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.075, 6), silverMat);
  cord.position.y = -0.04;

  // Slightly fuller silver bell dome for clear readability
  const bellPts = [
    new THREE.Vector2(0.07, -0.105),
    new THREE.Vector2(0.059, -0.062),
    new THREE.Vector2(0.044, -0.024),
    new THREE.Vector2(0.018, 0.0),
    new THREE.Vector2(0.001, 0.009),
  ];
  const bell = new THREE.Mesh(new THREE.LatheGeometry(bellPts, 16), silverMat);
  bell.position.y = -0.075;

  const bellRim = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.009, 6, 16), silverMat);
  bellRim.rotation.x = Math.PI / 2;
  bellRim.position.y = -0.175;

  // Glowing cyan-mint clapper bead inside bell
  const clapper = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), mats.emissiveAccent);
  clapper.position.y = -0.195;

  // Twin dangling teal-mint ribbon tails + glowing leaf charm
  const ribbonL = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.17, 0.009), tealRibbonMat);
  ribbonL.position.set(-0.022, -0.285, 0.008);
  ribbonL.rotation.set(0.1, 0, -0.18);
  const ribbonR = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.145, 0.009), tealRibbonMat);
  ribbonR.position.set(0.022, -0.27, -0.006);
  ribbonR.rotation.set(-0.08, 0, 0.2);

  const leafCharm = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), leafMat);
  leafCharm.scale.set(0.68, 1.32, 0.32);
  leafCharm.position.set(-0.034, -0.38, 0.014);
  leafCharm.rotation.z = 0.24;

  chime.add(handleRing, cord, bell, bellRim, clapper, ribbonL, ribbonR, leafCharm);
  return chime;
}

export function buildWindyChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const sageMat = new THREE.MeshStandardMaterial({
    color: 0x86c9a8,
    roughness: 0.56,
    metalness: 0.06,
  });
  const sageLightMat = new THREE.MeshStandardMaterial({
    color: 0xb7ebd0,
    roughness: 0.58,
    metalness: 0.04,
  });
  const bootSageMat = new THREE.MeshStandardMaterial({
    color: 0x8da399,
    roughness: 0.58,
    metalness: 0.08,
  });
  const leafTrimMat = new THREE.MeshStandardMaterial({
    color: 0x4ead7b,
    roughness: 0.5,
    metalness: 0.08,
  });
  const wingWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.42,
    metalness: 0.05,
  });

  // 1. White blouse bodice extending down inside pelvis/skirt (zero waist gap)
  const blouse = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.44, 16), mats.whiteFabric);
  blouse.scale.set(1.12, 1, 0.9);
  blouse.position.y = 0.185;
  torso.add(blouse);

  // Continuous shoulder bridge spanning cleanly out to armL/armR pivots (±0.26, 0.39)
  const shoulderBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.48, 12), mats.whiteFabric);
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.scale.set(0.82, 1, 0.92);
  shoulderBridge.position.set(0, 0.375, 0);
  torso.add(shoulderBridge);

  const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.152, 0.158, 0.265, 16), sageMat);
  corset.scale.set(1.12, 1, 0.92);
  corset.position.y = 0.1;
  const corsetGoldRim = new THREE.Mesh(new THREE.TorusGeometry(0.156, 0.012, 6, 20), mats.trimGold);
  corsetGoldRim.rotation.x = Math.PI / 2;
  corsetGoldRim.scale.set(1.12, 0.93, 1);
  corsetGoldRim.position.y = 0.228;
  const corsetGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), mats.trimGold);
  corsetGem.position.set(0, 0.155, 0.146);
  torso.add(corset, corsetGoldRim, corsetGem);

  // Neck + collar trim
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.09, 0.09, 12), mats.skin);
  neck.position.y = 0.42;
  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.092, 0.016, 6, 16), mats.whiteFabric);
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.y = 0.4;
  torso.add(neck, collarRing);

  // Flowing sage-mint hooded capelet draping cleanly over shoulders & puff sleeves
  const capelet = new THREE.Mesh(
    new THREE.CylinderGeometry(0.155, 0.315, 0.205, 22, 1, true, Math.PI * 0.16, Math.PI * 1.68),
    sageLightMat
  );
  capelet.scale.set(1.08, 1, 0.88);
  capelet.position.set(0, 0.335, -0.01);
  capelet.material.side = THREE.DoubleSide;
  torso.add(capelet);

  const capeletRim = new THREE.Mesh(
    new THREE.CylinderGeometry(0.312, 0.318, 0.014, 22, 1, true, Math.PI * 0.16, Math.PI * 1.68),
    mats.trimGold
  );
  capeletRim.scale.set(1.08, 1, 0.88);
  capeletRim.position.set(0, 0.236, -0.01);
  capeletRim.material.side = THREE.DoubleSide;
  torso.add(capeletRim);

  // Cozy hood fold resting softly behind neck
  const hoodFold = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.042, 8, 18, Math.PI * 1.18), sageLightMat);
  hoodFold.rotation.x = Math.PI / 2 - 0.22;
  hoodFold.rotation.z = -Math.PI * 0.09;
  hoodFold.position.set(0, 0.415, -0.055);
  torso.add(hoodFold);

  // Gold leaf clasp at front of capelet
  for (const side of [-1, 1] as const) {
    const claspLeaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mats.trimGold);
    claspLeaf.scale.set(0.62, 1.18, 0.3);
    claspLeaf.position.set(side * 0.036, 0.34, 0.175);
    claspLeaf.rotation.z = side * -0.58;
    torso.add(claspLeaf);
  }

  // 2. Pelvis: Pleated white skirt overlapping corset base + sage-mint leaf overskirt petals + leather belt + satchel
  const whiteSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.295, 0.29, 20), mats.whiteFabric);
  whiteSkirt.scale.set(1.08, 1, 0.94);
  whiteSkirt.position.y = -0.025;
  pelvis.add(whiteSkirt);

  const makeLeafPetal = (w: number, h: number, mat: THREE.Material): THREE.Group => {
    const g = new THREE.Group();
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.quadraticCurveTo(w, -h * 0.42, 0, -h);
    shape.quadraticCurveTo(-w, -h * 0.42, 0, 0);
    const mesh = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.015, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 1 }),
      mat
    );
    mesh.position.z = -0.007;
    const tipGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.019, 0), mats.trimGold);
    tipGem.position.set(0, -h + 0.032, 0.008);
    g.add(mesh, tipGem);
    return g;
  };

  for (const side of [-1, 1] as const) {
    const frontPetal = makeLeafPetal(0.095, 0.285, sageLightMat);
    frontPetal.position.set(side * 0.105, 0.085, 0.14);
    frontPetal.rotation.set(-0.34, side * 0.35, side * -0.18);
    pelvis.add(frontPetal);
  }

  // Rear fluttering leaf petals on cloakL / cloakR joints
  const cloakL = new THREE.Group();
  cloakL.name = 'chibi_cloakL';
  cloakL.position.set(-0.11, 0.085, -0.125);
  const backPetalL = makeLeafPetal(0.105, 0.31, sageLightMat);
  backPetalL.rotation.set(0.36, -0.35, -0.18);
  cloakL.add(backPetalL);
  pelvis.add(cloakL);
  joints.cloakL = cloakL;

  const cloakR = new THREE.Group();
  cloakR.name = 'chibi_cloakR';
  cloakR.position.set(0.11, 0.085, -0.125);
  const backPetalR = makeLeafPetal(0.105, 0.31, sageLightMat);
  backPetalR.rotation.set(0.36, 0.35, 0.18);
  cloakR.add(backPetalR);
  pelvis.add(cloakR);
  joints.cloakR = cloakR;

  // Crossed brown leather belt + forest satchel pouch on right hip
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.174, 0.02, 8, 22), mats.leather);
  belt.rotation.x = Math.PI / 2;
  belt.rotation.y = 0.12;
  belt.scale.set(1.08, 0.94, 1);
  belt.position.y = 0.085;
  const belt2 = new THREE.Mesh(new THREE.TorusGeometry(0.178, 0.015, 8, 22), mats.leather);
  belt2.rotation.x = Math.PI / 2;
  belt2.rotation.y = -0.14;
  belt2.scale.set(1.08, 0.94, 1);
  belt2.position.y = 0.06;
  pelvis.add(belt, belt2);

  const satchel = new THREE.Mesh(new THREE.BoxGeometry(0.092, 0.125, 0.125), mats.leather);
  satchel.position.set(0.195, -0.01, 0.02);
  satchel.rotation.z = -0.18;
  const satchelLeaf = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), leafTrimMat);
  satchelLeaf.scale.set(0.45, 1.15, 0.9);
  satchelLeaf.position.set(0.242, -0.005, 0.02);
  satchelLeaf.rotation.z = -0.18;
  pelvis.add(satchel, satchelLeaf);

  // 3. Sculpted chibi head + lush wavy mint bob + ahoge + snug floral leaf wreath + prominent wing hairpin
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);

  addOpenFaceHairShell(headGroup, mats.hair, 1.05, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const createFlowingHairCurl = (points: THREE.Vector3[], baseR: number, mat: THREE.Material): THREE.Mesh => {
    const curve = new THREE.CatmullRomCurve3(points);
    const segs = 14;
    const radSegs = 8;
    const geo = new THREE.TubeGeometry(curve, segs, baseR, radSegs, false);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const ring = radSegs + 1;
    const center = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      curve.getPointAt(t, center);
      const scale = t < 0.25 ? THREE.MathUtils.lerp(0.75, 1.08, t / 0.25) : Math.max(0.14, 1.08 * (1 - (t - 0.25) / 0.75));
      for (let r = 0; r < ring; r++) {
        const idx = s * ring + r;
        v.fromBufferAttribute(pos, idx).sub(center).multiplyScalar(scale).add(center);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  };

  // Continuous lush shoulder-length mint bob curtain wrapping sides & entire back (zero center-back gap)
  const hairTailGroup = new THREE.Group();
  hairTailGroup.name = 'chibi_hairTail';
  hairTailGroup.position.set(0, 0.24, -0.02);
  const backAngles = [
    -1.56, -1.94, -2.32, -2.72, Math.PI, 2.72, 2.32, 1.94, 1.56,
  ];
  backAngles.forEach((ang, idx) => {
    const x0 = Math.sin(ang) * 0.35;
    const z0 = Math.cos(ang) * 0.35;
    const isOuter = Math.abs(Math.sin(ang)) > 0.72;
    const curlDir = Math.sin(ang) === 0 ? 0 : Math.sign(Math.sin(ang));
    const lock = createFlowingHairCurl(
      [
        new THREE.Vector3(x0 * 0.96, 0.15, z0 * 0.96),
        new THREE.Vector3(x0 * 1.15, -0.04, z0 * 1.12),
        new THREE.Vector3(x0 * (isOuter ? 1.16 : 1.07), -0.21, z0 * 1.07),
        new THREE.Vector3(x0 * (isOuter ? 1.28 : 1.12) + curlDir * 0.02, -0.32, z0 * 1.12),
      ],
      isOuter ? 0.11 : 0.125,
      idx % 2 === 0 ? mats.hair : mats.hairHighlight
    );
    hairTailGroup.add(lock);
  });
  headPivot.add(hairTailGroup);
  joints.hairTail = hairTailGroup;

  // Cute top ahoge sprout
  const ahoge = createFlowingHairCurl(
    [
      new THREE.Vector3(0, 0.69, 0.03),
      new THREE.Vector3(0.06, 0.8, 0.01),
      new THREE.Vector3(0.15, 0.77, -0.02),
    ],
    0.028,
    mats.hairHighlight
  );
  headGroup.add(ahoge);

  // Full snug leafy green wreath headband hugging the contour of the mint hair dome
  const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.365, 0.019, 8, 32), leafTrimMat);
  wreath.rotation.x = Math.PI / 2 + 0.12;
  wreath.scale.set(1.05, 1.01, 1);
  wreath.position.set(0, 0.485, -0.012);
  headGroup.add(wreath);

  // Alternating small mint-green leaves around the front half of the wreath
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.36;
    const lx = Math.sin(a) * 0.388;
    const lz = Math.cos(a) * 0.376 - 0.012;
    const ly = 0.485 - Math.cos(a) * 0.046;
    const lf = new THREE.Mesh(new THREE.OctahedronGeometry(0.03, 0), leafTrimMat);
    lf.scale.set(0.55, 1.15, 0.28);
    lf.position.set(lx, ly + 0.015, lz);
    lf.rotation.set(0.45, a, (i % 2 === 0 ? 1 : -1) * 0.5);
    headGroup.add(lf);
  }

  // White blossoms with golden centers nestled cleanly on the wreath
  for (const [fx, fy, fz] of [
    [-0.21, 0.478, 0.32],
    [0.2, 0.482, 0.325],
    [0.02, 0.455, 0.375],
  ] as Array<[number, number, number]>) {
    const blossom = new THREE.Group();
    const center = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 8), mats.trimGold);
    blossom.add(center);
    for (let p = 0; p < 5; p++) {
      const ang = (p / 5) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), wingWhiteMat);
      pet.scale.set(1, 0.72, 0.42);
      pet.position.set(Math.cos(ang) * 0.03, Math.sin(ang) * 0.03, 0);
      blossom.add(pet);
    }
    blossom.position.set(fx, fy, fz);
    blossom.lookAt(fx * 2.2, fy + 0.08, fz * 2.2);
    headGroup.add(blossom);
  }

  // Prominent mini white feather wing hairpin on right temple (-X)
  const wingPin = new THREE.Group();
  for (let w = 0; w < 3; w++) {
    const feather = new THREE.Mesh(new THREE.ConeGeometry(0.04 - w * 0.006, 0.24 - w * 0.04, 6), wingWhiteMat);
    feather.scale.set(1.0, 1.0, 0.34);
    feather.position.set(-w * 0.032 - 0.035, w * 0.038 + 0.06, 0);
    feather.rotation.z = 0.65 - w * 0.22;
    wingPin.add(feather);
  }
  const wingPinGem = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 8), mats.emissiveAccent);
  wingPin.add(wingPinGem);
  wingPin.position.set(-0.37, 0.49, 0.16);
  wingPin.rotation.y = -0.18;
  wingPin.rotation.z = 0.14;
  headGroup.add(wingPin);

  // 4. Connected white puff sleeves + bare forearms + sage fingerless gloves + vertical silver wind chime (left hand)
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.086, 12, 10), mats.whiteFabric);
    puff.scale.set(1.08, 0.94, 1.04);
    armGrp.add(puff);
    // Full upper sleeve reaching down inside forearm elbow pivot (-0.22)
    armGrp.add(createSculptedLimbSegment(0.064, 0.048, 0.225, mats.whiteFabric));

    const sleeveBand = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 12), sageMat);
    sleeveBand.rotation.x = Math.PI / 2;
    sleeveBand.position.y = -0.175;
    armGrp.add(sleeveBand);

    fGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 8), mats.skin));
    fGrp.add(createSculptedLimbSegment(0.043, 0.037, 0.19, mats.skin));

    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.012, 6, 12), sageMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.155;
    fGrp.add(cuff);

    const glove = createSculptedHand(sageMat, mats.trimGold, side, true);
    glove.position.y = -0.195;
    fGrp.add(glove);

    if (side === -1) {
      // Compensate for Windy's raised left idle arm (-0.88 + -0.74 = -1.62 rad) so chime hangs straight down
      const chime = createWindyWindChime(mats);
      chime.scale.setScalar(1.16);
      chime.position.set(0.0, -0.025, 0.045);
      chime.rotation.set(1.56, 0.0, 0.14);
      glove.add(chime);
    }
  }

  // 5. Airtight bare legs + winged sage-grey lace-up ankle boots (no gaps)
  for (const [side, legGrp, shinGrp] of [
    [-1, legL, shinL],
    [1, legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), mats.skin));
    const thigh = createSculptedLimbSegment(0.07, 0.057, 0.258, mats.skin);
    legGrp.add(thigh);

    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mats.skin));
    const calf = createSculptedLimbSegment(0.055, 0.047, 0.14, mats.skin);
    shinGrp.add(calf);

    const boot = createSculptedChibiBoot(bootSageMat, mats.leather, mats.trimGold, 0.175);
    boot.position.y = -0.04;
    shinGrp.add(boot);

    // Twin-feather white wing ornament on the outer side of each boot cuff
    for (let bw = 0; bw < 2; bw++) {
      const bootWing = new THREE.Mesh(new THREE.ConeGeometry(0.034 - bw * 0.008, 0.135 - bw * 0.03, 6), wingWhiteMat);
      bootWing.scale.set(0.4, 1, 0.92);
      bootWing.position.set(side * (0.074 + bw * 0.008), -0.085 - bw * 0.025, -0.025 - bw * 0.02);
      bootWing.rotation.z = side * -(0.52 + bw * 0.18);
      bootWing.rotation.x = -0.5;
      shinGrp.add(bootWing);
    }
  }

  return { headMesh: faceMesh };
}

export function buildSakuraChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const charcoalMat = new THREE.MeshStandardMaterial({
    color: 0x262936,
    roughness: 0.62,
    metalness: 0.08,
  });
  const crimsonMat = new THREE.MeshStandardMaterial({
    color: 0x9f2c3f,
    roughness: 0.52,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const wrapMat = new THREE.MeshStandardMaterial({
    color: 0xe7dfd2,
    roughness: 0.72,
    metalness: 0.02,
  });
  const shoeMat = new THREE.MeshStandardMaterial({
    color: 0x1e1f27,
    roughness: 0.58,
    metalness: 0.1,
  });

  // 1. Torso: Charcoal kung-fu tunic extending cleanly into pelvis (zero waist gap) + shoulder bridge
  const tunic = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.155, 0.44, 16), charcoalMat);
  tunic.scale.set(1.12, 1, 0.88);
  tunic.position.y = 0.18;
  torso.add(tunic);

  // Continuous shoulder bridge spanning cleanly out to armL/armR pivots (±0.26, 0.39)
  const shoulderBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.082, 0.082, 0.48, 12), charcoalMat);
  shoulderBridge.rotation.z = Math.PI / 2;
  shoulderBridge.scale.set(0.8, 1, 0.9);
  shoulderBridge.position.set(0, 0.375, 0);
  torso.add(shoulderBridge);

  // High mandarin collar with crimson edge & gold trim
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.086, 0.095, 12), mats.skin);
  neck.position.y = 0.425;
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.096, 0.106, 0.07, 14), charcoalMat);
  collar.position.y = 0.4;
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.013, 6, 18), crimsonMat);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.y = 0.43;
  torso.add(neck, collar, collarTrim);

  // Vertical crimson center placket + 3 traditional golden frog buttons
  const placket = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.34, 0.022), crimsonMat);
  placket.position.set(0, 0.22, 0.145);
  torso.add(placket);
  for (let i = 0; i < 3; i++) {
    const frog = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.014, 0.022), mats.trimGold);
    frog.position.set(0.008, 0.34 - i * 0.078, 0.156);
    const knotBead = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 6), mats.trimGold);
    knotBead.position.set(0.044, 0.34 - i * 0.078, 0.16);
    torso.add(frog, knotBead);
  }

  // Subtle gold collar diagonal lapel trim (tucked flush against tunic chest)
  const goldTrimStripe = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.16, 0.014), mats.trimGold);
  goldTrimStripe.position.set(-0.072, 0.315, 0.136);
  goldTrimStripe.rotation.z = -0.62;
  torso.add(goldTrimStripe);

  // 2. Pelvis: Charcoal martial pants hip + knotted crimson waist sash + split flared tunic flaps (cloakL / cloakR)
  const hip = new THREE.Mesh(new THREE.CylinderGeometry(0.168, 0.2, 0.2, 16), charcoalMat);
  hip.scale.set(1.08, 1, 0.92);
  hip.position.y = 0.025;
  pelvis.add(hip);

  // Double-wrapped crimson silk sash belt + front knot + trailing ends
  const sashBand = new THREE.Mesh(new THREE.CylinderGeometry(0.184, 0.188, 0.088, 18), crimsonMat);
  sashBand.scale.set(1.08, 1, 0.94);
  sashBand.position.y = 0.08;
  const sashKnot = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), crimsonMat);
  sashKnot.scale.set(1.2, 0.9, 0.85);
  sashKnot.position.set(0.04, 0.08, 0.175);
  pelvis.add(sashBand, sashKnot);

  const createTaperedRibbon = (pts: THREE.Vector3[], baseR: number, mat: THREE.Material): THREE.Mesh => {
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = 12;
    const radSegs = 8;
    const geo = new THREE.TubeGeometry(curve, segs, baseR, radSegs, false);
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const ring = radSegs + 1;
    const c = new THREE.Vector3();
    const v = new THREE.Vector3();
    for (let s = 0; s <= segs; s++) {
      const t = s / segs;
      curve.getPointAt(t, c);
      const sc = t < 0.2 ? THREE.MathUtils.lerp(0.7, 1.05, t / 0.2) : Math.max(0.18, 1.05 * (1 - (t - 0.2) / 0.85));
      for (let r = 0; r < ring; r++) {
        const idx = s * ring + r;
        v.fromBufferAttribute(pos, idx).sub(c).multiplyScalar(sc).add(c);
        pos.setXYZ(idx, v.x, v.y, v.z);
      }
    }
    geo.computeVertexNormals();
    return new THREE.Mesh(geo, mat);
  };

  // Front flowing crimson sash ribbon tails clearly draping in front of the front tabard
  const sashTailA = createTaperedRibbon(
    [
      new THREE.Vector3(0.04, 0.065, 0.205),
      new THREE.Vector3(0.11, -0.05, 0.245),
      new THREE.Vector3(0.17, -0.2, 0.235),
    ],
    0.03,
    crimsonMat
  );
  sashTailA.scale.set(1, 1, 0.45);
  const sashTailB = createTaperedRibbon(
    [
      new THREE.Vector3(0.025, 0.06, 0.205),
      new THREE.Vector3(-0.04, -0.065, 0.242),
      new THREE.Vector3(-0.07, -0.22, 0.23),
    ],
    0.026,
    crimsonMat
  );
  sashTailB.scale.set(1, 1, 0.45);
  pelvis.add(sashTailA, sashTailB);

  // Split side-slit martial tunic skirt flaps with crimson + gold trim (animated via cloakL / cloakR)
  const makeTunicFlap = (side: -1 | 1): THREE.Group => {
    const grp = new THREE.Group();
    grp.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    grp.position.set(side * 0.125, 0.055, -0.02);
    const shape = new THREE.Shape();
    shape.moveTo(-0.09, 0);
    shape.lineTo(0.09, 0);
    shape.lineTo(0.14, -0.22);
    shape.lineTo(-0.14, -0.22);
    shape.closePath();
    const panel = new THREE.Mesh(
      new THREE.ExtrudeGeometry(shape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelSegments: 1 }),
      charcoalMat
    );
    panel.position.z = -0.009;
    panel.rotation.y = side * (Math.PI / 2 - 0.15);
    panel.rotation.x = 0.24;
    const hemCrimson = new THREE.Mesh(new THREE.BoxGeometry(0.29, 0.032, 0.026), crimsonMat);
    hemCrimson.position.set(0, -0.21, 0);
    const hemGold = new THREE.Mesh(new THREE.BoxGeometry(0.292, 0.012, 0.028), mats.trimGold);
    hemGold.position.set(0, -0.19, 0);
    panel.add(hemCrimson, hemGold);
    grp.add(panel);
    return grp;
  };
  const cloakL = makeTunicFlap(-1);
  const cloakR = makeTunicFlap(1);
  pelvis.add(cloakL, cloakR);
  joints.cloakL = cloakL;
  joints.cloakR = cloakR;

  // Front & back tunic tabards for clean 360° silhouette
  for (const dir of [1, -1] as const) {
    const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.22, 0.024), charcoalMat);
    tabard.position.set(0, -0.05, dir * 0.155);
    tabard.rotation.x = dir * -0.26;
    const tTrim = new THREE.Mesh(new THREE.BoxGeometry(0.226, 0.032, 0.028), crimsonMat);
    tTrim.position.set(0, -0.095, 0);
    const gTrim = new THREE.Mesh(new THREE.BoxGeometry(0.228, 0.012, 0.03), mats.trimGold);
    gTrim.position.set(0, -0.075, 0);
    tabard.add(tTrim, gTrim);
    pelvis.add(tabard);
  }

  // 3. Sculpted chibi head + dark-chestnut hair + high dynamic ponytail + crimson silk ribbon ties
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.0, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  // Soft cheek-framing side locks (close-hugged to cheeks)
  for (const side of [-1, 1] as const) {
    const sideLock = createTaperedRibbon(
      [
        new THREE.Vector3(side * 0.35, 0.38, 0.15),
        new THREE.Vector3(side * 0.37, 0.18, 0.14),
        new THREE.Vector3(side * 0.31, 0.03, 0.14),
      ],
      0.054,
      mats.hair
    );
    headGroup.add(sideLock);
  }

  // High lush ponytail seated flush on outer rear dome surface (z = -0.375)
  const hairTailGroup = new THREE.Group();
  hairTailGroup.name = 'chibi_hairTail';
  hairTailGroup.position.set(0, 0.54, -0.365);

  const hairTie = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.034, 10, 18), crimsonMat);
  hairTie.rotation.x = Math.PI / 2 - 0.55;
  hairTailGroup.add(hairTie);

  // Cohesive lush ponytail bundle (5 overlapping silky locks arching up & cascading back-down)
  const tailCenter = createTaperedRibbon(
    [
      new THREE.Vector3(0, 0.0, 0.02),
      new THREE.Vector3(0, 0.18, -0.15),
      new THREE.Vector3(0.01, 0.08, -0.36),
      new THREE.Vector3(0.03, -0.17, -0.45),
      new THREE.Vector3(0.05, -0.37, -0.4),
    ],
    0.145,
    mats.hair
  );
  const tailLeft = createTaperedRibbon(
    [
      new THREE.Vector3(-0.04, 0.0, 0.0),
      new THREE.Vector3(-0.11, 0.15, -0.17),
      new THREE.Vector3(-0.13, 0.02, -0.35),
      new THREE.Vector3(-0.11, -0.22, -0.41),
    ],
    0.108,
    mats.hairHighlight
  );
  const tailRight = createTaperedRibbon(
    [
      new THREE.Vector3(0.04, 0.0, 0.0),
      new THREE.Vector3(0.11, 0.14, -0.16),
      new THREE.Vector3(0.13, 0.0, -0.34),
      new THREE.Vector3(0.12, -0.24, -0.39),
    ],
    0.105,
    mats.hair
  );
  const tailLower = createTaperedRibbon(
    [
      new THREE.Vector3(0, -0.02, -0.02),
      new THREE.Vector3(0, 0.06, -0.2),
      new THREE.Vector3(0.01, -0.12, -0.33),
      new THREE.Vector3(0.02, -0.32, -0.3),
    ],
    0.11,
    mats.hair
  );
  hairTailGroup.add(tailCenter, tailLeft, tailRight, tailLower);

  // Twin crimson silk ribbon tails sweeping cleanly behind & outside the head dome
  for (const side of [-1, 1] as const) {
    const ribbon = createTaperedRibbon(
      [
        new THREE.Vector3(side * 0.065, -0.01, -0.04),
        new THREE.Vector3(side * 0.18, -0.08, -0.18),
        new THREE.Vector3(side * 0.28, -0.24, -0.29),
        new THREE.Vector3(side * 0.34, -0.4, -0.34),
      ],
      0.028,
      crimsonMat
    );
    ribbon.scale.set(1, 1, 0.42);
    hairTailGroup.add(ribbon);
  }
  headPivot.add(hairTailGroup);
  joints.hairTail = hairTailGroup;

  // 4. Short-sleeved martial tunic arms with crimson/gold cuffs + white forearm bandages + taped fists
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.074, 12, 10), charcoalMat));
    // Short charcoal sleeve ending cleanly inside elbow sphere (-0.22)
    armGrp.add(createSculptedLimbSegment(0.066, 0.052, 0.225, charcoalMat));
    const sleeveCrimson = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.015, 6, 14), crimsonMat);
    sleeveCrimson.rotation.x = Math.PI / 2;
    sleeveCrimson.position.y = -0.16;
    const sleeveGold = new THREE.Mesh(new THREE.TorusGeometry(0.059, 0.008, 6, 14), mats.trimGold);
    sleeveGold.rotation.x = Math.PI / 2;
    sleeveGold.position.y = -0.135;
    armGrp.add(sleeveCrimson, sleeveGold);

    // Forearm: bare skin elbow transitioning into tight white martial hand wraps
    fGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.045, 10, 8), mats.skin));
    fGrp.add(createSculptedLimbSegment(0.044, 0.039, 0.075, mats.skin));
    const wrapSeg = createSculptedLimbSegment(0.046, 0.044, 0.135, wrapMat);
    wrapSeg.position.y = -0.195;
    fGrp.add(wrapSeg);
    for (const wy of [-0.095, -0.13, -0.165]) {
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.007, 6, 12), crimsonMat);
      band.rotation.x = Math.PI / 2;
      band.position.y = wy;
      fGrp.add(band);
    }

    const hand = createSculptedHand(wrapMat, crimsonMat, side, true);
    hand.position.y = -0.198;
    fGrp.add(hand);
  }

  // 5. Loose charcoal martial pants + airtight white ankle wraps + black-and-gold martial shoes
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 8), charcoalMat));
    const thigh = createSculptedLimbSegment(0.076, 0.068, 0.258, charcoalMat);
    legGrp.add(thigh);

    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), charcoalMat));
    const upperShin = createSculptedLimbSegment(0.066, 0.056, 0.1, charcoalMat);
    shinGrp.add(upperShin);

    const boot = createSculptedChibiBoot(shoeMat, wrapMat, mats.trimGold, 0.18);
    boot.position.y = -0.04;
    shinGrp.add(boot);

    // Extra white cloth wrap cuff at ankle above martial shoe
    const ankleWrap = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.052, 0.09, 12), wrapMat);
    ankleWrap.position.y = -0.11;
    shinGrp.add(ankleWrap);
  }

  return { headMesh: faceMesh };
}

// ============================================================================
// 21. MỊ CƠ — The Nine-Tailed Fox (Dual-Form Human / Spirit Fox + Vĩ Hồ Đan)
// ============================================================================
function createMicoSakuraRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const cx = 128;
  const cy = 128;

  const halo = ctx.createRadialGradient(cx, cy, 24, cx, cy, 122);
  halo.addColorStop(0, 'rgba(255, 241, 242, 0.14)');
  halo.addColorStop(0.55, 'rgba(244, 114, 182, 0.24)');
  halo.addColorStop(0.84, 'rgba(251, 191, 36, 0.34)');
  halo.addColorStop(1, 'rgba(244, 114, 182, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.9)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 207, 232, 0.85)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();

  // 5-petal sakura crest in center
  ctx.strokeStyle = 'rgba(255, 241, 242, 0.9)';
  ctx.lineWidth = 2.5;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2 - Math.PI / 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(18, -32, 10, -56);
    ctx.quadraticCurveTo(0, -48, -10, -56);
    ctx.quadraticCurveTo(-18, -32, 0, -14);
    ctx.stroke();
    ctx.restore();
  }

  // 9 outer spirit dot markers representing the nine tails
  ctx.fillStyle = 'rgba(254, 240, 138, 0.95)';
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 101, cy + Math.sin(a) * 101, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createFluffyFoxTail(
  furMat: THREE.Material,
  tipMat: THREE.Material,
  length: number,
  thickness: number,
  arch: number
): THREE.Group {
  const tail = new THREE.Group();
  const basePts = [
    new THREE.Vector2(0.01, 0),
    new THREE.Vector2(thickness * 0.58, length * 0.18),
    new THREE.Vector2(thickness * 1.0, length * 0.45),
    new THREE.Vector2(thickness * 0.78, length * 0.72),
    new THREE.Vector2(thickness * 0.25, length * 0.94),
    new THREE.Vector2(0.005, length),
  ];
  const baseGeo = new THREE.LatheGeometry(basePts, 10);
  // Subtle organic curve along -Z so tails fan gracefully backwards
  const pos = baseGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const u = Math.min(1, Math.max(0, y / Math.max(0.01, length)));
    pos.setZ(i, pos.getZ(i) - Math.sin(u * Math.PI * 0.92) * arch);
    pos.setY(i, y + u * arch * 0.14);
  }
  baseGeo.computeVertexNormals();
  const body = new THREE.Mesh(baseGeo, furMat);
  tail.add(body);

  // Soft pastel blush tip puff at distal end of each fox tail
  const tipGeo = new THREE.ConeGeometry(thickness * 0.62, length * 0.34, 9);
  const tip = new THREE.Mesh(tipGeo, tipMat);
  tip.position.set(0, length * 0.86 + arch * 0.12, -arch * 0.36);
  tip.rotation.x = -0.35;
  tail.add(tip);

  return tail;
}

function createMicoSpiritFoxForm(
  furMat: THREE.Material,
  tipMat: THREE.Material,
  glowPinkMat: THREE.Material,
  goldMat: THREE.Material,
  eyeMat: THREE.Material
): THREE.Group {
  const fox = new THREE.Group();
  fox.name = 'mico_fox_form';

  const bodyRoot = new THREE.Group();
  bodyRoot.position.y = 0.56;
  fox.add(bodyRoot);

  // Sleek arched torso
  const torsoPts = [
    new THREE.Vector2(0.005, -0.44),
    new THREE.Vector2(0.18, -0.32),
    new THREE.Vector2(0.22, -0.08),
    new THREE.Vector2(0.19, 0.14),
    new THREE.Vector2(0.25, 0.32),
    new THREE.Vector2(0.16, 0.44),
    new THREE.Vector2(0.005, 0.48),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 14);
  torsoGeo.rotateX(Math.PI / 2);
  const torso = new THREE.Mesh(torsoGeo, furMat);
  torso.scale.set(0.95, 1.0, 1.02);
  bodyRoot.add(torso);

  // Fluffy chest ruff collar + crimson-gold spirit ribbon
  const ruff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), furMat);
  ruff.position.set(0, 0.04, 0.32);
  ruff.scale.set(1.05, 1.08, 0.92);
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.026, 8, 18), glowPinkMat);
  collar.rotation.x = Math.PI / 2 + 0.35;
  collar.position.set(0, 0.14, 0.34);
  const bell = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldMat);
  bell.position.set(0, 0.04, 0.51);
  bodyRoot.add(ruff, collar, bell);

  // Sculpted Fox Head with tapered snout, glowing lavender spirit eyes & pink-tipped ears
  const head = new THREE.Group();
  head.position.set(0, 0.34, 0.48);
  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.21, 14, 12), furMat);
  cranium.scale.set(1.06, 0.92, 1.08);
  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 10), furMat);
  snout.rotation.x = Math.PI / 2 + 0.1;
  snout.position.set(0, -0.04, 0.24);
  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.026, 8, 8), tipMat);
  nose.position.set(0, -0.045, 0.37);
  const foreheadMark = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), glowPinkMat);
  foreheadMark.scale.set(0.7, 1.25, 0.5);
  foreheadMark.position.set(0, 0.11, 0.19);
  head.add(cranium, snout, nose, foreheadMark);

  for (const side of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), eyeMat);
    eye.scale.set(0.85, 0.62, 1.0);
    eye.position.set(side * 0.095, 0.025, 0.175);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.27, 8), furMat);
    ear.position.set(side * 0.13, 0.24, -0.03);
    ear.rotation.set(-0.2, side * 0.25, side * -0.26);
    const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.13, 7), tipMat);
    earTip.position.set(side * 0.16, 0.31, -0.05);
    earTip.rotation.set(-0.2, side * 0.25, side * -0.26);
    head.add(ear, earTip, eye);
  }
  bodyRoot.add(head);

  // Articulated Quadruped Legs with delicate blush paws
  const legSpecs: Array<[number, number, number]> = [
    [-0.14, -0.04, 0.27],
    [0.14, -0.04, 0.27],
    [-0.15, -0.02, -0.28],
    [0.15, -0.02, -0.28],
  ];
  for (const [lx, ly, lz] of legSpecs) {
    const leg = new THREE.Group();
    leg.position.set(lx, ly, lz);
    const thigh = createSculptedLimbSegment(0.068, 0.044, 0.44, furMat);
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), tipMat);
    paw.scale.set(1.0, 0.65, 1.35);
    paw.position.set(0, -0.46, 0.03);
    leg.add(thigh, paw);
    bodyRoot.add(leg);
  }

  // Radiant Nine-Tailed Fan behind Fox Form
  const foxTails = new THREE.Group();
  foxTails.name = 'mico_fox_tails';
  foxTails.position.set(0, 0.1, -0.36);
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4; // -1..1
    const tail = createFluffyFoxTail(furMat, tipMat, 0.86 - Math.abs(u) * 0.14, 0.11, 0.28);
    tail.rotation.set(-0.78 - Math.abs(u) * 0.22, u * 0.42, u * -0.82);
    foxTails.add(tail);
  }
  bodyRoot.add(foxTails);

  // Swirling pink spirit-flame aura halo around Fox Form
  const auraRing = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.028, 8, 28), glowPinkMat);
  auraRing.rotation.x = Math.PI / 2 - 0.18;
  auraRing.position.set(0, 0.06, -0.08);
  bodyRoot.add(auraRing);

  return fox;
}

export function buildMicoChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const silkPinkMat = new THREE.MeshStandardMaterial({
    color: 0xfbcfe8,
    roughness: 0.42,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
  const deepRoseMat = new THREE.MeshStandardMaterial({
    color: 0xbe185d,
    roughness: 0.48,
    metalness: 0.06,
  });
  const blushTipMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    roughness: 0.56,
    metalness: 0.02,
  });
  const tailWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xfffafb,
    roughness: 0.52,
    metalness: 0.02,
  });
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x34d399,
    emissive: new THREE.Color(0x10b981),
    emissiveIntensity: 0.32,
    roughness: 0.16,
    metalness: 0.25,
  });
  const orbCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfff7ed,
    transparent: true,
    opacity: 0.96,
  });
  const orbAuroraMat = new THREE.MeshBasicMaterial({
    color: 0xf472b6,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const orbCyanRibbonMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.68,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const foxEyeMat = new THREE.MeshBasicMaterial({ color: 0x818cf8 });

  // 1. Pelvis, Crimson-Pink Obi Sash, Bow & Layered Nghê Thường Split Skirt
  const hipBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.16, 16), mats.whiteFabric);
  hipBase.position.y = 0.04;
  const obi = new THREE.Mesh(new THREE.CylinderGeometry(0.196, 0.206, 0.095, 18), deepRoseMat);
  obi.position.y = 0.085;
  const obiTrim = new THREE.Mesh(new THREE.TorusGeometry(0.204, 0.013, 6, 20), mats.trimGold);
  obiTrim.rotation.x = Math.PI / 2;
  obiTrim.position.y = 0.125;
  const waistBow = createRibbonBow(silkPinkMat, 0.72);
  waistBow.position.set(0, 0.095, 0.205);
  const waistGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), mats.emissiveAccent);
  waistGem.position.set(0, 0.095, 0.235);
  pelvis.add(hipBase, obi, obiTrim, waistBow, waistGem);

  // Jade pendant tassel hanging from left waist
  const jadeCord = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 6), jadeMat);
  jadeCord.position.set(-0.14, -0.04, 0.185);
  const jadeOrb = new THREE.Mesh(new THREE.SphereGeometry(0.048, 12, 10), jadeMat);
  jadeOrb.position.set(-0.14, -0.11, 0.19);
  const jadeRing = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.008, 6, 16), mats.trimGold);
  jadeRing.position.set(-0.14, -0.11, 0.19);
  pelvis.add(jadeCord, jadeOrb, jadeRing);

  // Flowing Nghê Thường side silk skirts
  for (const side of [-1, 1] as const) {
    const skirtPanel = new THREE.Group();
    skirtPanel.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    skirtPanel.position.set(side * 0.14, 0.04, -0.04);
    const panel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.26, 0.48, 10, 1, true, 0, Math.PI * 0.92), silkPinkMat);
    panel.position.y = -0.22;
    panel.rotation.y = side === -1 ? -Math.PI * 0.6 : Math.PI * 0.12;
    const goldHem = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.012, 6, 16, Math.PI * 0.9), mats.trimGold);
    goldHem.rotation.x = Math.PI / 2;
    goldHem.rotation.z = side === -1 ? -Math.PI * 0.6 : Math.PI * 0.12;
    goldHem.position.y = -0.45;
    skirtPanel.add(panel, goldHem);
    pelvis.add(skirtPanel);
    if (side === -1) joints.cloakL = skirtPanel;
    else joints.cloakR = skirtPanel;
  }

  // 2. Nine Fluffy Layered White-to-Pink Silk Fox Tails behind pelvis
  const humanTails = new THREE.Group();
  humanTails.name = 'mico_human_tails';
  humanTails.position.set(0, 0.08, -0.2);
  for (let i = 0; i < 9; i++) {
    const u = (i - 4) / 4; // -1..1
    const tail = createFluffyFoxTail(tailWhiteMat, blushTipMat, 0.88 - Math.abs(u) * 0.14, 0.125, 0.24);
    tail.rotation.set(-0.52 - Math.abs(u) * 0.18, u * 0.28, u * -0.96);
    humanTails.add(tail);
  }
  pelvis.add(humanTails);

  // 3. Nghê Thường Pastel Silk Torso & Collar
  const torsoGrp = createContouredTorso(silkPinkMat, mats.skin, mats.whiteFabric, true);
  torso.add(torsoGrp);
  const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 16), mats.trimGold);
  collarGold.rotation.x = Math.PI / 2 + 0.16;
  collarGold.position.set(0, 0.42, 0.04);
  torso.add(collarGold);

  // Flowing translucent shoulder silk ribbon shawl
  const shawlPts = [
    new THREE.Vector3(-0.34, 0.22, 0.08),
    new THREE.Vector3(-0.24, 0.44, -0.14),
    new THREE.Vector3(0, 0.52, -0.26),
    new THREE.Vector3(0.24, 0.44, -0.14),
    new THREE.Vector3(0.34, 0.22, 0.08),
  ];
  const shawl = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(shawlPts), 20, 0.028, 6, false),
    silkPinkMat
  );
  torso.add(shawl);

  // 4. Sculpted Head, Long Flowing Dark Hair, Black Fox Ears & Sakura Hair Ribbon
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.06, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  // Black Fox Ears with soft blush inner fur
  for (const side of [-1, 1] as const) {
    const earGrp = new THREE.Group();
    earGrp.position.set(side * 0.22, 0.62, -0.02);
    earGrp.rotation.set(-0.08, side * 0.18, side * -0.32);
    const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.34, 8), mats.hair);
    outerEar.position.y = 0.14;
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.23, 7), blushTipMat);
    innerEar.position.set(0, 0.12, 0.048);
    earGrp.add(outerEar, innerEar);
    headGroup.add(earGrp);
  }

  // Sakura Blossom Hair Ornament & Flowing Pink Ribbon
  const sakuraBow = createRibbonBow(silkPinkMat, 0.52);
  sakuraBow.position.set(-0.24, 0.58, 0.02);
  sakuraBow.rotation.set(0.1, -0.5, 0.4);
  const hairGem = new THREE.Mesh(new THREE.DodecahedronGeometry(0.052, 0), mats.emissiveAccent);
  hairGem.position.set(-0.24, 0.58, 0.05);
  headGroup.add(sakuraBow, hairGem);

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.3, -0.31);
  for (const [hx, hw, hl, rz] of [
    [-0.19, 0.13, 0.62, -0.14],
    [0, 0.18, 0.72, 0],
    [0.19, 0.13, 0.62, 0.14],
  ]) {
    const lock = createCurvedHairSpike(hw, hl, 0.08, rz * 0.16, -0.08, mats.hair);
    lock.position.set(hx, -0.28, -0.03);
    lock.rotation.set(Math.PI - 0.12, 0, rz);
    hairTail.add(lock);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // 5. Flowing Wide Silk Bell-Sleeves + Floating Iridescent Vĩ Hồ Đan Spirit Orb above Right Palm
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), silkPinkMat));
    armGrp.add(createSculptedLimbSegment(0.055, 0.048, 0.21, silkPinkMat));
    const bellSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.27, 12, 1, true), silkPinkMat);
    bellSleeve.position.y = -0.13;
    const sleeveTrim = new THREE.Mesh(new THREE.TorusGeometry(0.122, 0.01, 6, 16), mats.trimGold);
    sleeveTrim.rotation.x = Math.PI / 2;
    sleeveTrim.position.y = -0.26;
    fGrp.add(bellSleeve, sleeveTrim);

    const hand = createSculptedHand(mats.skin, mats.trimGold, side, false);
    hand.position.y = -0.195;
    fGrp.add(hand);

    if (side === 1) {
      // Vĩ Hồ Đan — Floating Iridescent Spirit Orb + Swirling Aurora Ribbons
      const orbPivot = new THREE.Group();
      orbPivot.name = 'mico_orb_pivot';
      orbPivot.position.set(0.08, -0.02, 0.26);

      const core = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), orbCoreMat);
      const innerGlow = new THREE.Mesh(
        new THREE.SphereGeometry(0.195, 14, 12),
        new THREE.MeshBasicMaterial({
          color: 0xf9a8d4,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
        })
      );
      const ringPink = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 8, 28), orbAuroraMat);
      ringPink.rotation.set(Math.PI * 0.38, 0.4, 0.25);
      const ringCyan = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.014, 8, 28), orbCyanRibbonMat);
      ringCyan.rotation.set(-Math.PI * 0.32, 0.8, -0.45);
      const starHalo = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.008, 6, 28), mats.trimGold);
      starHalo.rotation.x = Math.PI / 2;

      orbPivot.add(core, innerGlow, ringPink, ringCyan, starHalo);
      hand.add(orbPivot);
    }
  }

  // 6. Slender Legs + Soft Pink & White Embroidered Silk Boots
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.skin));
    legGrp.add(createSculptedLimbSegment(0.068, 0.056, 0.24, mats.skin));
    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), mats.skin));
    const boot = createSculptedChibiBoot(mats.whiteFabric, blushTipMat, mats.trimGold, 0.17);
    boot.position.y = -0.025;
    shinGrp.add(boot);
  }

  // 7. Sibling Attachments on bodyRoot: Trận Pháp Anh Đào (Rune Circle) + Dạng Cáo (Spirit Fox Form)
  if (pelvis.parent) {
    const runeTex = createMicoSakuraRuneTexture();
    const runeMat = new THREE.MeshBasicMaterial({
      map: runeTex ?? undefined,
      color: runeTex ? 0xffffff : 0xf472b6,
      transparent: true,
      opacity: runeTex ? 0.82 : 0.35,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const runeRing = new THREE.Mesh(new THREE.PlaneGeometry(1.72, 1.72), runeMat);
    runeRing.name = 'mico_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.062;
    pelvis.parent.add(runeRing);

    const foxForm = createMicoSpiritFoxForm(
      tailWhiteMat,
      blushTipMat,
      orbAuroraMat,
      mats.trimGold,
      foxEyeMat
    );
    foxForm.visible = false;
    pelvis.parent.add(foxForm);
  }

  return { headMesh: faceMesh };
}

// =============================================================================
// 22. FISHAL — Dark Raven Mage (Sách Ma Pháp Ký Tự I & Quạ Đen Linh Hồn)
// =============================================================================
function createFishalRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(cx, cy, 12, cx, cy, 120);
  glow.addColorStop(0, 'rgba(168, 85, 247, 0.42)');
  glow.addColorStop(0.55, 'rgba(126, 34, 206, 0.22)');
  glow.addColorStop(1, 'rgba(30, 22, 46, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(216, 180, 254, 0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 102, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 86, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(192, 132, 252, 0.85)';
  ctx.lineWidth = 2;
  for (let p = 0; p < 2; p++) {
    ctx.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = (i * Math.PI) / 2 + (p * Math.PI) / 4;
      const x = cx + Math.cos(a) * 86;
      const y = cy + Math.sin(a) * 86;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  // Stylized Raven Eye center glyph
  ctx.strokeStyle = 'rgba(243, 232, 255, 0.95)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx - 34, cy);
  ctx.quadraticCurveTo(cx, cy - 22, cx + 34, cy);
  ctx.quadraticCurveTo(cx, cy + 22, cx - 34, cy);
  ctx.stroke();
  ctx.fillStyle = '#c084fc';
  ctx.beginPath();
  ctx.arc(cx, cy, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#0f0a1a';
  ctx.beginPath();
  ctx.ellipse(cx, cy, 3.2, 8.5, 0, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createFishalRavenCompanion(
  featherMat: THREE.Material,
  darkSheenMat: THREE.Material,
  beakMat: THREE.Material,
  eyeGlowMat: THREE.Material
): THREE.Group {
  const raven = new THREE.Group();
  raven.name = 'fishal_raven_pivot';

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 12), featherMat);
  body.scale.set(0.88, 0.78, 1.48);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), darkSheenMat);
  chest.position.set(0, -0.02, 0.08);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.075, 12, 10), featherMat);
  head.position.set(0, 0.075, 0.145);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.1, 6), beakMat);
  beak.rotation.x = Math.PI / 2 + 0.12;
  beak.position.set(0, 0.068, 0.24);
  raven.add(body, chest, head, beak);

  for (const s of [-1, 1] as const) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), eyeGlowMat);
    eye.position.set(s * 0.044, 0.088, 0.188);
    raven.add(eye);
  }

  const tailGrp = new THREE.Group();
  tailGrp.position.set(0, -0.01, -0.15);
  for (let i = -1; i <= 1; i++) {
    const tf = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.22, 6), featherMat);
    tf.scale.set(1.0, 1.0, 0.25);
    tf.rotation.set(-Math.PI / 2 + 0.22, i * 0.24, 0);
    tf.position.set(i * 0.032, 0, -0.09);
    tailGrp.add(tf);
  }
  raven.add(tailGrp);

  for (const side of [-1, 1] as const) {
    const wing = new THREE.Group();
    wing.name = side === -1 ? 'fishal_raven_wingL' : 'fishal_raven_wingR';
    wing.position.set(side * 0.08, 0.04, 0.02);

    const inner = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.024, 0.15), darkSheenMat);
    inner.position.set(side * 0.12, 0.01, -0.01);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.34, 6), featherMat);
    outer.scale.set(0.32, 1.0, 1.0);
    outer.rotation.z = side * -Math.PI * 0.56;
    outer.rotation.y = side * -0.18;
    outer.position.set(side * 0.28, 0.03, -0.04);
    wing.add(inner, outer);

    for (let f = 0; f < 3; f++) {
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.18, 5), featherMat);
      tip.scale.set(0.3, 1.0, 1.0);
      tip.rotation.z = side * (-Math.PI * 0.58 - f * 0.16);
      tip.rotation.x = 0.25 + f * 0.1;
      tip.position.set(side * (0.24 + f * 0.055), 0.01 - f * 0.015, -0.09 - f * 0.025);
      wing.add(tip);
    }
    raven.add(wing);
  }

  return raven;
}

export function buildFishalChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const obsidianMat = new THREE.MeshStandardMaterial({ color: 0x161224, roughness: 0.45, metalness: 0.15 });
  const royalPlumMat = new THREE.MeshStandardMaterial({ color: 0x2e1f47, roughness: 0.48, metalness: 0.12, side: THREE.DoubleSide });
  const deepVioletMat = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.42, metalness: 0.16 });
  const featherSheenMat = new THREE.MeshStandardMaterial({
    color: 0x241c3d,
    emissive: new THREE.Color(0x3b0764),
    emissiveIntensity: 0.28,
    roughness: 0.36,
    metalness: 0.24,
    side: THREE.DoubleSide,
  });
  const tightsMat = new THREE.MeshStandardMaterial({ color: 0x241e33, roughness: 0.56, metalness: 0.08 });
  const leatherDarkMat = new THREE.MeshStandardMaterial({ color: 0x1c1726, roughness: 0.42, metalness: 0.22 });
  const runeGlowMat = new THREE.MeshBasicMaterial({
    color: 0xc084fc,
    transparent: true,
    opacity: 0.94,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pageMat = new THREE.MeshStandardMaterial({
    color: 0xf5f0ff,
    emissive: new THREE.Color(0x7e22ce),
    emissiveIntensity: 0.22,
    roughness: 0.52,
  });
  const eyeGlowMat = new THREE.MeshBasicMaterial({ color: 0xd8b4fe });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0x2c2838, roughness: 0.38, metalness: 0.25 });

  // 1. Pelvis, Gold-Filigree Corset Belt & High-Slit Gothic Skirt Panels
  const hipBase = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.21, 0.16, 16), obsidianMat);
  hipBase.position.y = 0.04;
  const waistTrim = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.015, 6, 20), mats.trimGold);
  waistTrim.rotation.x = Math.PI / 2;
  waistTrim.position.y = 0.115;
  const buckleGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), eyeGlowMat);
  buckleGem.position.set(0, 0.095, 0.212);
  pelvis.add(hipBase, waistTrim, buckleGem);

  for (const side of [-1, 1] as const) {
    const chain = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.008, 6, 16, Math.PI * 0.9), mats.trimGold);
    chain.rotation.set(0.32, side * 0.45, Math.PI);
    chain.position.set(side * 0.13, 0.04, 0.14);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), runeGlowMat);
    gem.position.set(side * 0.17, -0.05, 0.16);
    pelvis.add(chain, gem);
  }

  for (const side of [-1, 1] as const) {
    const skirtPanel = new THREE.Group();
    skirtPanel.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    skirtPanel.position.set(side * 0.14, 0.05, -0.04);
    const panel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.11, 0.27, 0.52, 10, 1, true, 0, Math.PI * 0.98),
      royalPlumMat
    );
    panel.position.y = -0.24;
    panel.rotation.y = side === -1 ? -Math.PI * 0.65 : Math.PI * 0.16;
    const goldHem = new THREE.Mesh(new THREE.TorusGeometry(0.255, 0.013, 6, 16, Math.PI * 0.95), mats.trimGold);
    goldHem.rotation.x = Math.PI / 2;
    goldHem.rotation.z = side === -1 ? -Math.PI * 0.65 : Math.PI * 0.16;
    goldHem.position.y = -0.49;
    skirtPanel.add(panel, goldHem);
    pelvis.add(skirtPanel);
    if (side === -1) joints.cloakL = skirtPanel;
    else joints.cloakR = skirtPanel;
  }

  // 2. Torso: Embroidered Gothic Corset, Raven Feather Mantle & Winged Cloak
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.155, 0.3, 14), obsidianMat);
  bodice.position.y = 0.16;
  const corsetV = new THREE.Mesh(new THREE.CylinderGeometry(0.145, 0.132, 0.22, 12), deepVioletMat);
  corsetV.position.set(0, 0.14, 0.032);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), eyeGlowMat);
  chestGem.position.set(0, 0.25, 0.168);
  const collarTrim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.014, 6, 18), mats.trimGold);
  collarTrim.rotation.x = Math.PI / 2;
  collarTrim.position.y = 0.305;
  torso.add(bodice, corsetV, chestGem, collarTrim);

  for (let i = 0; i < 8; i++) {
    const ang = (i / 8) * Math.PI * 2;
    const plume = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.17, 6), featherSheenMat);
    plume.scale.set(0.65, 1.0, 0.38);
    plume.position.set(Math.cos(ang) * 0.175, 0.295, Math.sin(ang) * 0.135);
    plume.rotation.z = Math.cos(ang) * -0.82;
    plume.rotation.x = Math.sin(ang) * 0.65;
    torso.add(plume);
  }

  for (const side of [-1, 1] as const) {
    const capeWing = new THREE.Group();
    capeWing.name = side === -1 ? 'fishal_cloak_wingL' : 'fishal_cloak_wingR';
    capeWing.position.set(side * 0.14, 0.27, -0.14);

    for (let f = 0; f < 5; f++) {
      const feather = new THREE.Mesh(
        new THREE.ConeGeometry(0.072 - f * 0.008, 0.56 + (4 - f) * 0.08, 6),
        f % 2 === 0 ? obsidianMat : featherSheenMat
      );
      feather.scale.set(0.85, 1.0, 0.22);
      feather.position.set(side * (0.14 + f * 0.075), -0.16 - f * 0.06, -0.08 - f * 0.03);
      feather.rotation.set(0.28 + f * 0.05, side * -0.25, side * (0.48 + f * 0.16));
      capeWing.add(feather);
    }
    torso.add(capeWing);
  }

  // 3. Sculpted Head, Obsidian Updo Hair, Wavy Locks & Trâm Cài Mắt Quạ Đen
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.06, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.145, 14, 12), mats.hair);
  bun.position.set(0, 0.34, -0.17);
  const bunCrown = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.016, 6, 20), mats.trimGold);
  bunCrown.rotation.x = Math.PI * 0.36;
  bunCrown.position.set(0, 0.32, -0.13);
  headGroup.add(bun, bunCrown);

  // Trâm Cài Mắt Quạ Đen hairpin
  const pinStick = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.006, 0.32, 6), mats.trimGold);
  pinStick.rotation.z = -0.68;
  pinStick.position.set(-0.14, 0.37, -0.12);
  const pinEyeRing = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 14), mats.trimGold);
  pinEyeRing.position.set(-0.24, 0.44, -0.12);
  const pinEyeGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.025, 0), eyeGlowMat);
  pinEyeGem.position.set(-0.24, 0.44, -0.115);
  headGroup.add(pinStick, pinEyeRing, pinEyeGem);

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.3, -0.31);
  for (const [hx, hw, hl, rz] of [
    [-0.19, 0.13, 0.62, -0.14],
    [0, 0.18, 0.72, 0],
    [0.19, 0.13, 0.62, 0.14],
  ]) {
    const spike = createCurvedHairSpike(hw, hl, 0.08, rz * 0.16, -0.08, mats.hair);
    spike.position.set(hx, -0.28, -0.03);
    spike.rotation.set(Math.PI - 0.12, 0, rz);
    hairTail.add(spike);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // 4. Arms, Long Lace Gloves & Sách Ma Pháp Ký Tự I
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), obsidianMat));
    armGrp.add(createSculptedLimbSegment(0.052, 0.044, 0.21, obsidianMat));
    const sleeveCuff = new THREE.Mesh(new THREE.ConeGeometry(0.088, 0.16, 10, 1, true), royalPlumMat);
    sleeveCuff.position.y = -0.07;
    const goldWrist = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.009, 6, 14), mats.trimGold);
    goldWrist.rotation.x = Math.PI / 2;
    goldWrist.position.y = -0.15;
    fGrp.add(sleeveCuff, goldWrist);

    const glove = createSculptedHand(leatherDarkMat, mats.trimGold, side, false);
    glove.position.y = -0.195;
    fGrp.add(glove);

    if (side === 1) {
      const bookPivot = new THREE.Group();
      bookPivot.name = 'fishal_grimoire_pivot';
      bookPivot.position.set(0.08, 0.04, 0.26);
      bookPivot.rotation.set(-0.32, -0.35, 0.12);

      const spine = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.045, 0.28), obsidianMat);
      const coverL = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.26), deepVioletMat);
      coverL.position.set(-0.095, 0.025, 0);
      coverL.rotation.z = -0.28;
      const coverR = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.022, 0.26), deepVioletMat);
      coverR.position.set(0.095, 0.025, 0);
      coverR.rotation.z = 0.28;

      const pageL = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.018, 0.23), pageMat);
      pageL.position.set(-0.09, 0.042, 0);
      pageL.rotation.z = -0.28;
      const pageR = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.018, 0.23), pageMat);
      pageR.position.set(0.09, 0.042, 0);
      pageR.rotation.z = 0.28;

      const bookRune = new THREE.Mesh(new THREE.RingGeometry(0.085, 0.125, 20), runeGlowMat);
      bookRune.rotation.x = -Math.PI / 2;
      bookRune.position.set(0, 0.16, 0.02);

      const bookEye = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), eyeGlowMat);
      bookEye.position.set(0, 0.165, 0.02);

      bookPivot.add(spine, coverL, coverR, pageL, pageR, bookRune, bookEye);
      glove.add(bookPivot);
    } else {
      const castOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.075, 12, 10),
        new THREE.MeshBasicMaterial({ color: 0xc084fc, transparent: true, opacity: 0.72, depthWrite: false })
      );
      castOrb.position.set(-0.04, -0.02, 0.12);
      glove.add(castOrb);
    }
  }

  // 5. Legs: Dark Sheer Tights & Tall Buckled Leather Boots
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), tightsMat));
    legGrp.add(createSculptedLimbSegment(0.068, 0.056, 0.24, tightsMat));
    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), leatherDarkMat));
    const boot = createSculptedChibiBoot(leatherDarkMat, royalPlumMat, mats.trimGold, 0.2);
    boot.position.y = -0.025;
    shinGrp.add(boot);
  }

  // 6. Companion Quạ Đen Linh Hồn, Orbiting Ancient Keys & Swirling Rune Ground Circle
  const raven = createFishalRavenCompanion(obsidianMat, featherSheenMat, beakMat, eyeGlowMat);
  raven.position.set(-0.56, 0.74, -0.04);
  raven.rotation.y = 0.28;
  torso.add(raven);

  const keysPivot = new THREE.Group();
  keysPivot.name = 'fishal_keys_pivot';
  keysPivot.position.set(0, 0.18, 0);
  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const key = new THREE.Group();
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.18, 6), mats.trimGold);
    const bow = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.009, 6, 12), mats.trimGold);
    bow.position.y = 0.095;
    const tooth = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.018, 0.012), mats.trimGold);
    tooth.position.set(0.02, -0.065, 0);
    key.add(shaft, bow, tooth);
    key.position.set(Math.cos(ang) * 0.56, (i - 1) * 0.12, Math.sin(ang) * 0.52);
    key.rotation.set(0.25, ang, 0.35);
    keysPivot.add(key);
  }
  torso.add(keysPivot);

  if (pelvis.parent) {
    const runeTex = createFishalRuneTexture();
    const runeMat = new THREE.MeshBasicMaterial({
      map: runeTex ?? undefined,
      color: runeTex ? 0xffffff : 0xa855f7,
      transparent: true,
      opacity: runeTex ? 0.88 : 0.42,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const runeRing = new THREE.Mesh(new THREE.PlaneGeometry(1.78, 1.78), runeMat);
    runeRing.name = 'fishal_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.064;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

// =============================================================================
// 23. TARAA — Moon Clan Warrior (Búa Chiến Cổ Đại / Nhật Nguyệt Giao Hòa)
// =============================================================================
function createTaraaMoonRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const glow = ctx.createRadialGradient(cx, cy, 14, cx, cy, 118);
  glow.addColorStop(0, 'rgba(52, 211, 153, 0.36)');
  glow.addColorStop(0.55, 'rgba(16, 185, 129, 0.16)');
  glow.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(110, 231, 183, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 98, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(217, 168, 78, 0.78)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 80, 0, Math.PI * 2);
  ctx.stroke();

  // Four cardinal tribal diamond crests
  ctx.fillStyle = 'rgba(167, 243, 208, 0.9)';
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 89, cy + Math.sin(a) * 89);
    ctx.rotate(a + Math.PI / 4);
    ctx.fillRect(-7, -7, 14, 14);
    ctx.restore();
  }

  // Stylized Lunar Eclipse crescent inside ring
  ctx.strokeStyle = 'rgba(110, 231, 183, 0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 42, 0.35, Math.PI * 2 - 0.35);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createTaraaWarhammer(
  stoneMat: THREE.Material,
  bronzeMat: THREE.Material,
  woodMat: THREE.Material,
  leatherMat: THREE.Material,
  runeMat: THREE.Material,
  steelMat: THREE.Material
): THREE.Group {
  const hammer = new THREE.Group();
  hammer.name = 'taraa_hammer_pivot';

  // Long two-handed wrapped wooden shaft
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.038, 1.48, 10), woodMat);
  shaft.position.y = 0.28;
  hammer.add(shaft);

  // Leather grip wraps & pommel cap
  for (const gy of [-0.28, -0.05, 0.18, 0.42]) {
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 12), leatherMat);
    wrap.rotation.x = Math.PI / 2;
    wrap.position.y = gy;
    hammer.add(wrap);
  }
  const pommel = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.044, 0.1, 8), bronzeMat);
  pommel.position.y = -0.46;
  const pommelGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), runeMat);
  pommelGem.position.y = -0.52;
  hammer.add(pommel, pommelGem);

  // Glowing carved emerald runes circling neck of shaft
  for (const ry of [0.64, 0.72]) {
    const runeBand = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.01, 6, 12), runeMat);
    runeBand.rotation.x = Math.PI / 2;
    runeBand.position.y = ry;
    hammer.add(runeBand);
  }

  // Massive carved-stone hammerhead (Búa Chiến Cổ Đại)
  const headGrp = new THREE.Group();
  headGrp.position.y = 0.94;
  const coreBlock = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.36), stoneMat);
  headGrp.add(coreBlock);

  // Beveled stone striking faces & bronze collar straps
  for (const side of [-1, 1] as const) {
    const cap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.46, 0.4), stoneMat);
    cap.position.x = side * 0.36;
    const strap = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.44, 0.385), bronzeMat);
    strap.position.x = side * 0.24;
    headGrp.add(cap, strap);
  }

  // Wicked steel spike on rear face + carved jade diamond rune cores on front/back
  const spikeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 0.08, 6), bronzeMat);
  spikeBase.rotation.z = -Math.PI / 2;
  spikeBase.position.x = -0.44;
  const spikeTip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), steelMat);
  spikeTip.rotation.z = Math.PI / 2;
  spikeTip.position.x = -0.58;
  headGrp.add(spikeBase, spikeTip);

  for (const fz of [-1, 1] as const) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.24, 0.03), bronzeMat);
    frame.rotation.z = Math.PI / 4;
    frame.position.set(0, 0, fz * 0.185);
    const jadeCore = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.045), runeMat);
    jadeCore.rotation.z = Math.PI / 4;
    jadeCore.position.set(0, 0, fz * 0.195);
    headGrp.add(frame, jadeCore);
  }

  // Glowing emerald rune crest on top of warhammer
  const topStrip = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.025, 0.08), runeMat);
  topStrip.position.y = 0.215;
  headGrp.add(topStrip);

  hammer.add(headGrp);
  return hammer;
}

export function buildTaraaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const tunicGreenMat = new THREE.MeshStandardMaterial({
    color: 0x36472c,
    roughness: 0.62,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x8b673c,
    roughness: 0.36,
    metalness: 0.56,
  });
  const darkLeatherMat = new THREE.MeshStandardMaterial({
    color: 0x3f2b1e,
    roughness: 0.58,
    metalness: 0.12,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: 0x2f2b26,
    roughness: 0.68,
    metalness: 0.04,
  });
  const stoneMat = new THREE.MeshStandardMaterial({
    color: 0x767f7c,
    roughness: 0.82,
    metalness: 0.12,
  });
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xaab4b8,
    roughness: 0.28,
    metalness: 0.72,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3c24,
    roughness: 0.72,
    metalness: 0.06,
  });
  const featherCreamMat = new THREE.MeshStandardMaterial({
    color: 0xe7dfd2,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const runeMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.94,
  });

  // 1. Pelvis, Heavy Tribal Belt, Side Pouch & Hanging Cloth Tassets
  const hipBase = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.215, 0.18, 16), pantsMat);
  hipBase.position.y = 0.04;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.212, 0.218, 0.085, 16), darkLeatherMat);
  belt.position.y = 0.1;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.085, 0.04), bronzeMat);
  buckle.position.set(0, 0.1, 0.215);
  const frontLoin = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.42, 0.032), tunicGreenMat);
  frontLoin.position.set(0, -0.14, 0.2);
  const frontTrim = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.04, 0.042), bronzeMat);
  frontTrim.position.set(0, -0.32, 0.2);
  const frontRune = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.065, 0.045), runeMat);
  frontRune.rotation.z = Math.PI / 4;
  frontRune.position.set(0, -0.14, 0.205);
  const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.13, 0.085), darkLeatherMat);
  pouch.position.set(-0.22, 0.02, 0.08);
  pelvis.add(hipBase, belt, buckle, frontLoin, frontTrim, frontRune, pouch);

  for (const side of [-1, 1] as const) {
    const tasset = new THREE.Group();
    tasset.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    tasset.position.set(side * 0.18, 0.06, -0.02);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.34, 0.042), tunicGreenMat);
    flap.position.y = -0.16;
    flap.rotation.z = side * -0.16;
    const flapEdge = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.04, 0.052), bronzeMat);
    flapEdge.position.set(side * 0.025, -0.32, 0);
    tasset.add(flap, flapEdge);
    pelvis.add(tasset);
    if (side === -1) joints.cloakL = tasset;
    else joints.cloakR = tasset;
  }

  // 2. Torso: Forest-Green Tunic, Antique Bronze Chestplate & Rounded Pauldrons
  const chestTunic = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.175, 0.34, 16), tunicGreenMat);
  chestTunic.position.y = 0.17;
  const cuirass = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.18, 0.24, 14), bronzeMat);
  cuirass.position.set(0, 0.18, 0.018);
  const crossStrapL = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.032), darkLeatherMat);
  crossStrapL.rotation.z = 0.62;
  crossStrapL.position.set(0, 0.19, 0.185);
  const crossStrapR = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.34, 0.032), darkLeatherMat);
  crossStrapR.rotation.z = -0.62;
  crossStrapR.position.set(0, 0.19, 0.185);
  const chestRune = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), runeMat);
  chestRune.position.set(0, 0.25, 0.2);
  torso.add(chestTunic, cuirass, crossStrapL, crossStrapR, chestRune);

  // Heavy layered bronze shoulder pauldrons
  for (const side of [-1, 1] as const) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.135, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58), bronzeMat);
    pauldron.position.set(side * 0.23, 0.29, 0);
    pauldron.rotation.z = side * -0.45;
    const pauldronTrim = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 6, 16), mats.trimGold);
    pauldronTrim.rotation.x = Math.PI / 2;
    pauldronTrim.rotation.y = side * -0.45;
    pauldronTrim.position.set(side * 0.235, 0.26, 0);
    torso.add(pauldron, pauldronTrim);
  }

  // 3. Sculpted Head, Tousled Chestnut Hair & Tribal Feather Braid (Bím tóc lông vũ bộ lạc)
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.08, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  // Wild spiky top warrior crown hair
  for (const [sx, sy, sz, rz] of [
    [-0.18, 0.56, 0.02, 0.42],
    [0.0, 0.62, -0.02, 0.0],
    [0.18, 0.56, 0.02, -0.42],
  ]) {
    const tuft = createCurvedHairSpike(0.12, 0.3, 0.07, rz * 0.15, -0.06, mats.hair);
    tuft.position.set(sx, sy, sz);
    tuft.rotation.set(0.25, 0, rz);
    headGroup.add(tuft);
  }

  // Side tribal braid with cream feather dangling behind right ear
  const braidTail = new THREE.Group();
  braidTail.name = 'chibi_hairTail';
  braidTail.position.set(0.24, 0.36, -0.22);
  const braid = createCurvedHairSpike(0.068, 0.48, 0.065, 0.18, -0.05, mats.hair);
  braid.position.set(0.06, -0.18, -0.02);
  braid.rotation.set(Math.PI - 0.18, 0, 0.32);
  const feather = new THREE.Mesh(new THREE.ConeGeometry(0.052, 0.24, 5), featherCreamMat);
  feather.scale.set(0.9, 1.0, 0.24);
  feather.position.set(0.16, -0.34, -0.04);
  feather.rotation.set(0.22, 0.2, 0.68);
  const featherTip = new THREE.Mesh(new THREE.ConeGeometry(0.042, 0.1, 5), darkLeatherMat);
  featherTip.scale.set(0.88, 1.0, 0.22);
  featherTip.position.set(0.21, -0.42, -0.04);
  featherTip.rotation.set(0.22, 0.2, 0.68);
  braidTail.add(braid, feather, featherTip);
  headGroup.add(braidTail);
  joints.hairTail = braidTail;

  // 4. Muscular Arms, Bronze/Leather Bracers & Massive Búa Chiến Cổ Đại
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.skin));
    armGrp.add(createSculptedLimbSegment(0.068, 0.058, 0.22, mats.skin));
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.058, 0.18, 10), bronzeMat);
    bracer.position.y = -0.1;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.064, 0.011, 6, 14), darkLeatherMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = -0.06;
    fGrp.add(bracer, strap);

    const hand = createSculptedHand(darkLeatherMat, bronzeMat, side, false);
    hand.position.y = -0.2;
    fGrp.add(hand);

    if (side === 1) {
      const hammer = createTaraaWarhammer(stoneMat, bronzeMat, woodMat, darkLeatherMat, runeMat, steelMat);
      hammer.position.set(0.06, -0.04, 0.14);
      hammer.rotation.set(Math.PI * 0.42, 0.2, -0.28);
      hand.add(hammer);
    }
  }

  // 5. Sturdy Trousers & Tall Strapped Warrior Boots
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.076, 10, 8), pantsMat));
    legGrp.add(createSculptedLimbSegment(0.076, 0.064, 0.25, pantsMat));
    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), darkLeatherMat));
    const boot = createSculptedChibiBoot(darkLeatherMat, bronzeMat, mats.trimGold, 0.21);
    boot.position.y = -0.025;
    shinGrp.add(boot);
  }

  // 6. Sibling Attachments: Lunar Rune Ground Circle & Toggleable Berserk Emerald Flame Aura
  if (pelvis.parent) {
    const runeTex = createTaraaMoonRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.82, 1.82),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0x34d399,
        transparent: true,
        opacity: runeTex ? 0.72 : 0.35,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'taraa_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.062;
    pelvis.parent.add(runeRing);

    const berserkAura = new THREE.Group();
    berserkAura.name = 'taraa_berserk_aura';
    berserkAura.visible = false;
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.45,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const goldFlameMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.38,
      wireframe: true,
      depthWrite: false,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.86, 1.15, 2.1, 14, 1, true), flameMat);
    pillar.position.y = 1.05;
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.065, 6, 24), goldFlameMat);
    swirl.rotation.x = Math.PI / 2;
    swirl.position.y = 0.9;
    berserkAura.add(pillar, swirl);
    pelvis.parent.add(berserkAura);
  }

  return { headMesh: faceMesh };
}

// =============================================================================
// 24. PAYNA — Mystic Forest Centaur Advisor (Quyền Trượng Rừng Thiêng & Cú Linh Hồn)
// =============================================================================

function createPaynaForestRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, size * 0.48);
  grad.addColorStop(0, 'rgba(52, 211, 153, 0.22)');
  grad.addColorStop(0.58, 'rgba(134, 239, 172, 0.14)');
  grad.addColorStop(1, 'rgba(16, 185, 129, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(110, 231, 183, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(217, 179, 98, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 182, 0, Math.PI * 2);
  ctx.stroke();

  // 8 sacred leaf petals around ring
  for (let i = 0; i < 8; i++) {
    const ang = (i * Math.PI) / 4;
    ctx.save();
    ctx.translate(cx + Math.cos(ang) * 194, cy + Math.sin(ang) * 194);
    ctx.rotate(ang + Math.PI / 2);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(110, 231, 183, 0.92)' : 'rgba(253, 224, 71, 0.85)';
    ctx.beginPath();
    ctx.moveTo(0, -14);
    ctx.quadraticCurveTo(9, 0, 0, 14);
    ctx.quadraticCurveTo(-9, 0, 0, -14);
    ctx.fill();
    ctx.restore();
  }

  // Inner sacred hexagram
  ctx.strokeStyle = 'rgba(167, 243, 208, 0.58)';
  ctx.lineWidth = 2;
  for (let t = 0; t < 2; t++) {
    ctx.beginPath();
    for (let k = 0; k < 3; k++) {
      const a = (k * Math.PI * 2) / 3 + t * Math.PI - Math.PI / 2;
      const x = cx + Math.cos(a) * 140;
      const y = cy + Math.sin(a) * 140;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createPaynaForestStaff(
  woodMat: THREE.Material,
  goldMat: THREE.Material,
  leafMat: THREE.Material,
  gemMat: THREE.Material
): THREE.Group {
  const staff = new THREE.Group();
  staff.name = 'payna_staff_pivot';

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.022, 1.85, 8), woodMat);
  shaft.position.y = 0.08;
  staff.add(shaft);

  // Lower emerald tip ferrule
  const bottomTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 6), gemMat);
  bottomTip.rotation.x = Math.PI;
  bottomTip.position.y = -0.88;
  const bottomCollar = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.01, 6, 12), goldMat);
  bottomCollar.rotation.x = Math.PI / 2;
  bottomCollar.position.y = -0.78;
  staff.add(bottomTip, bottomCollar);

  // Twisted wooden crescent cradle at top + floating emerald forest gem
  const cradleRing = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.026, 8, 18, Math.PI * 1.55), woodMat);
  cradleRing.rotation.z = Math.PI * 0.72;
  cradleRing.position.y = 1.05;
  const goldWrap = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.012, 6, 12), goldMat);
  goldWrap.rotation.x = Math.PI / 2;
  goldWrap.position.y = 0.89;
  const gemCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.095, 0), gemMat);
  gemCore.scale.set(0.75, 1.25, 0.75);
  gemCore.position.y = 1.05;
  gemCore.name = 'payna_staff_gem';
  staff.add(cradleRing, goldWrap, gemCore);

  // Delicate leaves sprouting around the staff head
  for (const [lx, ly, rz] of [
    [-0.17, 1.06, 0.55],
    [0.16, 1.12, -0.45],
    [-0.12, 0.94, 0.85],
  ] as const) {
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.14, 5), leafMat);
    leaf.position.set(lx, ly, 0.03);
    leaf.rotation.z = rz;
    staff.add(leaf);
  }

  return staff;
}

function createPaynaSpiritOwl(): THREE.Group {
  const owl = new THREE.Group();
  owl.name = 'payna_owl_pivot';

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0xecfdf5,
    emissive: 0x34d399,
    emissiveIntensity: 0.48,
    roughness: 0.35,
  });
  const featherTipMat = new THREE.MeshStandardMaterial({
    color: 0x6ee7b7,
    emissive: 0x10b981,
    emissiveIntensity: 0.65,
    roughness: 0.3,
    side: THREE.DoubleSide,
  });
  const beakMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.4 });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x059669 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.14, 12, 10), bodyMat);
  body.scale.set(0.95, 1.15, 0.88);
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.115, 12, 10), bodyMat);
  head.position.set(0, 0.15, 0.02);
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 5), beakMat);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, 0.14, 0.13);
  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.16, 5), featherTipMat);
  tail.rotation.x = -Math.PI * 0.65;
  tail.position.set(0, -0.11, -0.11);
  owl.add(body, head, beak, tail);

  for (const side of [-1, 1] as const) {
    const earTuft = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.08, 4), featherTipMat);
    earTuft.position.set(side * 0.07, 0.24, 0.02);
    earTuft.rotation.z = side * -0.35;
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), eyeMat);
    eye.position.set(side * 0.042, 0.16, 0.112);
    owl.add(earTuft, eye);

    const wing = new THREE.Group();
    wing.name = side === -1 ? 'payna_owl_wingL' : 'payna_owl_wingR';
    wing.position.set(side * 0.11, 0.06, -0.02);
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.024, 0.16), featherTipMat);
    wingBlade.position.x = side * 0.15;
    wingBlade.rotation.y = side * -0.22;
    const wingInner = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.13), bodyMat);
    wingInner.position.x = side * 0.09;
    wing.add(wingBlade, wingInner);
    owl.add(wing);
  }

  return owl;
}

export function buildPaynaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const deerFurMat = new THREE.MeshStandardMaterial({ color: 0xb97a45, roughness: 0.68, metalness: 0.02 });
  const creamFurMat = new THREE.MeshStandardMaterial({ color: 0xf4e8d1, roughness: 0.65 });
  const hoofMat = new THREE.MeshStandardMaterial({ color: 0x3b2a20, roughness: 0.52, metalness: 0.12 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.62 });
  const forestGreenMat = new THREE.MeshStandardMaterial({
    color: 0x166534,
    roughness: 0.45,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const whiteSilkMat = new THREE.MeshStandardMaterial({
    color: 0xf8faf8,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x4ade80,
    emissive: 0x16a34a,
    emissiveIntensity: 0.28,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    transparent: true,
    opacity: 0.72,
    roughness: 0.35,
    side: THREE.DoubleSide,
  });
  const gemMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.96,
  });

  // 1. Centaur Deer Hindquarters attached to pelvis (offset slightly higher to fit 4 graceful legs)
  const centaurRoot = new THREE.Group();
  centaurRoot.name = 'payna_centaur_body';
  centaurRoot.position.set(0, 0.04, -0.06);
  pelvis.add(centaurRoot);

  const deerChest = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), deerFurMat);
  deerChest.scale.set(0.95, 0.88, 1.05);
  deerChest.position.set(0, 0.0, 0.06);
  const deerBarrel = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.23, 0.48, 14), deerFurMat);
  deerBarrel.rotation.x = Math.PI / 2;
  deerBarrel.position.set(0, -0.02, -0.18);
  const deerRump = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), deerFurMat);
  deerRump.scale.set(0.96, 0.92, 1.0);
  deerRump.position.set(0, -0.01, -0.4);
  const deerBelly = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), creamFurMat);
  deerBelly.scale.set(0.9, 0.55, 1.55);
  deerBelly.position.set(0, -0.14, -0.14);
  // White fawn spots on back & flanks
  for (const [sx, sy, sz] of [
    [-0.18, 0.14, -0.24],
    [0.18, 0.12, -0.3],
    [-0.14, 0.17, -0.38],
    [0.14, 0.16, -0.22],
    [0, 0.21, -0.32],
    [-0.16, 0.1, -0.46],
  ] as const) {
    const spot = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), creamFurMat);
    spot.position.set(sx, sy, sz);
    centaurRoot.add(spot);
  }
  // Cute fluffy fawn tail
  const fawnTail = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.2, 8), deerFurMat);
  fawnTail.rotation.x = -Math.PI * 0.68;
  fawnTail.position.set(0, 0.08, -0.62);
  const fawnTailTip = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), creamFurMat);
  fawnTailTip.position.set(0, 0.13, -0.69);
  centaurRoot.add(deerChest, deerBarrel, deerRump, deerBelly, fawnTail, fawnTailTip);

  // Rear deer legs (left & right) directly on centaur hindquarters
  for (const side of [-1, 1] as const) {
    const rearLeg = new THREE.Group();
    rearLeg.position.set(side * 0.16, -0.1, -0.42);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.052, 0.28, 10), deerFurMat);
    thigh.position.y = -0.12;
    thigh.rotation.x = -0.16;
    const hock = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.034, 0.24, 10), creamFurMat);
    hock.position.set(0, -0.32, 0.03);
    hock.rotation.x = 0.08;
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.07, 8), hoofMat);
    hoof.position.set(0, -0.44, 0.02);
    rearLeg.add(thigh, hock, hoof);
    centaurRoot.add(rearLeg);
  }

  // Front deer legs wired into rig legL / legR joints so walk/run clips animate smoothly
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), deerFurMat));
    legGrp.add(createSculptedLimbSegment(0.068, 0.046, 0.25, deerFurMat));
    shinGrp.add(createSculptedLimbSegment(0.044, 0.034, 0.21, creamFurMat));
    const hoof = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.042, 0.075, 8), hoofMat);
    hoof.position.set(0, -0.22, 0.01);
    shinGrp.add(hoof);
  }

  // Ornamental emerald & white waist sash draping over centaur front and sides
  const frontTabard = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.44, 0.032), forestGreenMat);
  frontTabard.position.set(0, -0.1, 0.24);
  frontTabard.rotation.x = -0.22;
  const frontGoldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.04, 0.04), mats.trimGold);
  frontGoldTrim.position.set(0, -0.29, 0.28);
  const hipBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.23, 0.075, 16), mats.trimGold);
  hipBelt.position.set(0, 0.12, 0.04);
  pelvis.add(frontTabard, frontGoldTrim, hipBelt);

  for (const side of [-1, 1] as const) {
    const skirtDrape = new THREE.Group();
    skirtDrape.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    skirtDrape.position.set(side * 0.19, 0.09, -0.02);
    const whitePanel = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.3, 0.038), whiteSilkMat);
    whitePanel.position.set(side * 0.04, -0.12, -0.04);
    whitePanel.rotation.z = side * -0.45;
    whitePanel.rotation.y = side * 0.4;
    const goldEdge = new THREE.Mesh(new THREE.BoxGeometry(0.23, 0.03, 0.046), mats.trimGold);
    goldEdge.position.set(side * 0.08, -0.24, -0.04);
    goldEdge.rotation.z = side * -0.45;
    goldEdge.rotation.y = side * 0.4;
    const petalRibbon = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.018), ribbonMat);
    petalRibbon.position.set(side * 0.18, -0.02, -0.34);
    petalRibbon.rotation.set(0.55, side * -0.35, side * -0.32);
    skirtDrape.add(whitePanel, goldEdge, petalRibbon);
    pelvis.add(skirtDrape);
    if (side === -1) joints.cloakL = skirtDrape;
    else joints.cloakR = skirtDrape;
  }

  // 2. Human Torso: Emerald-White Forest Corset, Gold Filigree, Chest Gem
  const corset = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.145, 0.32, 16), forestGreenMat);
  corset.position.set(0, 0.18, 0.03);
  const bodiceWhite = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.14, 14), whiteSilkMat);
  bodiceWhite.position.set(0, 0.27, 0.042);
  const goldNeck = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.016, 8, 18), mats.trimGold);
  goldNeck.rotation.x = Math.PI / 2;
  goldNeck.position.set(0, 0.34, 0.03);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), gemMat);
  chestGem.position.set(0, 0.26, 0.185);
  torso.add(corset, bodiceWhite, goldNeck, chestGem);

  // Flowing emerald translucent scarf ribbons behind shoulders
  const scarfTrail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.02, 0.2), ribbonMat);
  scarfTrail.position.set(0, 0.28, -0.14);
  torso.add(scarfTrail);

  // 3. Arms + Golden Bracers + Right Hand holding Quyền Trượng Rừng Thiêng
  const makeArm = (armGrp: THREE.Group, forearmGrp: THREE.Group, isRight: boolean) => {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mats.skin));
    armGrp.add(createSculptedLimbSegment(0.052, 0.042, 0.22, mats.skin));
    const leafBand = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.014, 6, 12), leafMat);
    leafBand.rotation.x = Math.PI / 2;
    leafBand.position.y = -0.06;
    armGrp.add(leafBand);

    forearmGrp.add(createSculptedLimbSegment(0.042, 0.036, 0.2, mats.skin));
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.042, 0.1, 10), mats.trimGold);
    bracer.position.y = -0.11;
    forearmGrp.add(bracer);
    const hand = createSculptedHand(mats.skin, mats.trimGold, isRight ? 1 : -1, false);
    hand.position.y = -0.22;
    forearmGrp.add(hand);

    if (isRight) {
      const staff = createPaynaForestStaff(woodMat, mats.trimGold, leafMat, gemMat);
      staff.position.set(0.02, -0.2, 0.06);
      staff.rotation.set(0.28, 0, -0.12);
      forearmGrp.add(staff);
    }
  };
  makeArm(armL, forearmL, false);
  makeArm(armR, forearmR, true);

  // 4. Sculpted Head, Emerald Hair, Elf Ears & Antler Crown
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.09, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  // Pointed elf ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.17, 6), mats.skin);
    ear.position.set(side * 0.29, 0.18, 0.0);
    ear.rotation.z = side * -1.25;
    headGroup.add(ear);
  }

  // Golden forehead circlet + central emerald jewel
  const circlet = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.015, 6, 22, Math.PI * 1.1), mats.trimGold);
  circlet.rotation.x = Math.PI / 2 - 0.14;
  circlet.position.set(0, 0.3, 0.04);
  const circletGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), gemMat);
  circletGem.position.set(0, 0.28, 0.29);
  headGroup.add(circlet, circletGem);

  // Twin branching wooden antlers + leaf sprigs
  for (const side of [-1, 1] as const) {
    const antlerBase = new THREE.Group();
    antlerBase.position.set(side * 0.15, 0.42, 0.02);
    const mainBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.026, 0.32, 6), woodMat);
    mainBeam.position.set(side * 0.08, 0.13, -0.02);
    mainBeam.rotation.z = side * -0.48;
    const tine1 = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.016, 0.15, 6), woodMat);
    tine1.position.set(side * 0.09, 0.2, 0.03);
    tine1.rotation.set(0.45, 0, side * 0.25);
    const tine2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.12, 6), woodMat);
    tine2.position.set(side * 0.17, 0.22, -0.02);
    tine2.rotation.z = side * -0.15;
    const antlerLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.032, 0.1, 5), leafMat);
    antlerLeaf.position.set(side * 0.11, 0.06, 0.06);
    antlerLeaf.rotation.z = side * -0.75;
    antlerBase.add(mainBeam, tine1, tine2, antlerLeaf);
    headGroup.add(antlerBase);
  }

  // Flowing emerald hair tail wired into hairTail joint
  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.18, -0.2);
  for (let i = 0; i < 3; i++) {
    const spike = createCurvedHairSpike(0.14 - i * 0.015, 0.56 + (i === 1 ? 0.1 : 0), 0.1, (i - 1) * 0.12, -0.12, mats.hair);
    spike.position.set((i - 1) * 0.11, -0.02, -0.02);
    hairTail.add(spike);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // 5. Sibling Attachments: Spirit Owl Companion & Sacred Forest Ground Rune Circle
  if (pelvis.parent) {
    const owl = createPaynaSpiritOwl();
    owl.position.set(-0.62, 1.85, 0.18);
    pelvis.parent.add(owl);

    const runeTex = createPaynaForestRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.92, 1.92),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0x34d399,
        transparent: true,
        opacity: runeTex ? 0.74 : 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'payna_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.058;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

// =============================================================================
// 25. ANNA — Fairy Princess of the Sea of Flowers (Đồng Hồ Cát Thời Gian)
// =============================================================================

function createAnnaClockRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, size * 0.48);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0.24)');
  grad.addColorStop(0.55, 'rgba(244, 114, 182, 0.16)');
  grad.addColorStop(1, 'rgba(134, 239, 172, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, size * 0.48, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.92)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 206, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(249, 168, 212, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 176, 0, Math.PI * 2);
  ctx.stroke();

  // 12 Roman clock tick marks
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    const r0 = i % 3 === 0 ? 156 : 164;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(253, 224, 71, 0.95)' : 'rgba(255, 241, 242, 0.82)';
    ctx.lineWidth = i % 3 === 0 ? 4 : 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * r0, cy + Math.sin(a) * r0);
    ctx.lineTo(cx + Math.cos(a) * 198, cy + Math.sin(a) * 198);
    ctx.stroke();
  }

  // 6 blossom dots
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3 + Math.PI / 6;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(244, 114, 182, 0.9)' : 'rgba(134, 239, 172, 0.9)';
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 124, cy + Math.sin(a) * 124, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createAnnaHourglass(goldMat: THREE.Material): THREE.Group {
  const hg = new THREE.Group();
  hg.name = 'anna_hourglass_pivot';

  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.56,
    roughness: 0.12,
    metalness: 0.1,
    depthWrite: false,
  });
  const sandMat = new THREE.MeshBasicMaterial({ color: 0xfde047 });

  const capTop = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.125, 0.032, 14), goldMat);
  capTop.position.y = 0.175;
  const capBot = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.115, 0.032, 14), goldMat);
  capBot.position.y = -0.175;

  const bulbTop = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.16, 12), glassMat);
  bulbTop.rotation.x = Math.PI;
  bulbTop.position.y = 0.085;
  const bulbBot = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.16, 12), glassMat);
  bulbBot.position.y = -0.085;

  const sandTop = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.085, 10), sandMat);
  sandTop.rotation.x = Math.PI;
  sandTop.position.y = 0.06;
  const sandBot = new THREE.Mesh(new THREE.ConeGeometry(0.072, 0.095, 10), sandMat);
  sandBot.position.y = -0.11;
  const sandStream = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.12, 6), sandMat);

  hg.add(capTop, capBot, bulbTop, bulbBot, sandTop, sandBot, sandStream);

  for (let i = 0; i < 3; i++) {
    const ang = (i * Math.PI * 2) / 3;
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.34, 6), goldMat);
    pillar.position.set(Math.cos(ang) * 0.1, 0, Math.sin(ang) * 0.1);
    hg.add(pillar);
  }
  const starTop = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), sandMat);
  starTop.position.y = 0.22;
  hg.add(starTop);

  return hg;
}

export function buildAnnaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const pinkSilkMat = new THREE.MeshStandardMaterial({
    color: 0xf9a8d4,
    roughness: 0.42,
    side: THREE.DoubleSide,
  });
  const mintTulleMat = new THREE.MeshStandardMaterial({
    color: 0xbbf7d0,
    roughness: 0.38,
    side: THREE.DoubleSide,
  });
  const creamFrillMat = new THREE.MeshStandardMaterial({
    color: 0xfffafb,
    roughness: 0.4,
    side: THREE.DoubleSide,
  });
  const flowerMat = new THREE.MeshBasicMaterial({ color: 0xfbcfe8 });
  const leafRibbonMat = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
  });

  // 1. Layered Flower-Petal Fairy Skirt
  const innerSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.36, 16, 1, true), mintTulleMat);
  innerSkirt.position.y = -0.02;
  const frillHem = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.036, 6, 20), creamFrillMat);
  frillHem.rotation.x = Math.PI / 2;
  frillHem.position.y = -0.18;
  pelvis.add(innerSkirt, frillHem);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.28, 0.024), pinkSilkMat);
    petal.position.set(Math.sin(a) * 0.22, -0.02, Math.cos(a) * 0.22);
    petal.rotation.set(Math.cos(a) * -0.45, a, Math.sin(a) * 0.45);
    pelvis.add(petal);
  }

  for (const side of [-1, 1] as const) {
    const ribbon = new THREE.Group();
    ribbon.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    ribbon.position.set(side * 0.16, 0.02, -0.14);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.56, 0.018), leafRibbonMat);
    tail.position.set(side * 0.08, -0.22, -0.08);
    tail.rotation.set(0.45, side * -0.3, side * -0.28);
    ribbon.add(tail);
    pelvis.add(ribbon);
    if (side === -1) joints.cloakL = ribbon;
    else joints.cloakR = ribbon;
  }

  // 2. Torso: Pastel Pink Flower Bodice + Gold Trim + Iridescent Butterfly Wings
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.155, 0.135, 0.3, 14), pinkSilkMat);
  bodice.position.y = 0.16;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.022, 6, 16), creamFrillMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.31;
  const chestBloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), flowerMat);
  chestBloom.position.set(0, 0.24, 0.155);
  torso.add(bodice, collar, chestBloom);

  // Translucent iridescent butterfly wings (wired to wingL & wingR joints)
  const wingUpperMat = new THREE.MeshBasicMaterial({
    color: 0xf9a8d4,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wingLowerMat = new THREE.MeshBasicMaterial({
    color: 0xa7f3d0,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const wingRimMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.72,
    wireframe: true,
    depthWrite: false,
  });

  for (const side of [-1, 1] as const) {
    const wingGrp = new THREE.Group();
    wingGrp.name = side === -1 ? 'chibi_wingL' : 'chibi_wingR';
    wingGrp.position.set(side * 0.1, 0.25, -0.14);

    const upperWing = new THREE.Mesh(new THREE.CircleGeometry(0.46, 16), wingUpperMat);
    upperWing.scale.set(1.25, 0.74, 1);
    upperWing.position.set(side * 0.42, 0.2, -0.06);
    upperWing.rotation.set(0.12, side * -0.35, side * 0.32);

    const upperRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.015, 6, 20), wingRimMat);
    upperRim.scale.set(1.25, 0.74, 1);
    upperRim.position.copy(upperWing.position);
    upperRim.rotation.copy(upperWing.rotation);

    const lowerWing = new THREE.Mesh(new THREE.CircleGeometry(0.32, 14), wingLowerMat);
    lowerWing.scale.set(1.0, 0.85, 1);
    lowerWing.position.set(side * 0.28, -0.12, -0.08);
    lowerWing.rotation.set(0.15, side * -0.32, side * -0.38);

    wingGrp.add(upperWing, upperRim, lowerWing);
    torso.add(wingGrp);
    if (side === -1) joints.wingL = wingGrp;
    else joints.wingR = wingGrp;
  }

  // 3. Arms, Puff Sleeves & Right Hand holding Đồng Hồ Cát Thời Gian
  const makeArm = (armGrp: THREE.Group, forearmGrp: THREE.Group, isRight: boolean) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.082, 10, 8), creamFrillMat);
    puff.position.y = -0.04;
    armGrp.add(puff);
    armGrp.add(createSculptedLimbSegment(0.048, 0.04, 0.2, mats.skin));
    forearmGrp.add(createSculptedLimbSegment(0.04, 0.034, 0.18, mats.skin));
    const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.04, 0.012, 6, 12), creamFrillMat);
    cuff.rotation.x = Math.PI / 2;
    cuff.position.y = -0.16;
    forearmGrp.add(cuff);
    const hand = createSculptedHand(mats.skin, creamFrillMat, isRight ? 1 : -1, false);
    hand.position.y = -0.2;
    forearmGrp.add(hand);

    if (isRight) {
      const hg = createAnnaHourglass(mats.trimGold);
      hg.position.set(0.02, -0.24, 0.14);
      hg.rotation.set(0.28, 0, -0.18);
      forearmGrp.add(hg);
    }
  };
  makeArm(armL, forearmL, false);
  makeArm(armR, forearmR, true);

  // 4. Sculpted Head, Fluffy Peach-Pink Twin Pigtails, Cherry Blossom Clips & Ahoge
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.09, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const ahoge = createCurvedHairSpike(0.038, 0.18, 0.038, 0.14, 0.05, mats.hair);
  ahoge.position.set(0, 0.56, 0.04);
  headGroup.add(ahoge);

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  for (const side of [-1, 1] as const) {
    const pig = createCurvedHairSpike(0.11, 0.36, 0.09, side * 0.24, -0.12, mats.hair);
    pig.position.set(side * 0.32, 0.26, -0.08);
    pig.rotation.z = side * -0.42;
    const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.056, 0), flowerMat);
    bloom.position.set(side * 0.27, 0.35, 0.04);
    const bloomLeaf = new THREE.Mesh(new THREE.ConeGeometry(0.028, 0.09, 4), leafRibbonMat);
    bloomLeaf.position.set(side * 0.32, 0.33, 0.03);
    bloomLeaf.rotation.z = side * -0.8;
    hairTail.add(pig, bloom, bloomLeaf);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // 5. Delicate Bare Legs + Pink Ribbon Fairy Sandals
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), mats.skin));
    legGrp.add(createSculptedLimbSegment(0.054, 0.044, 0.22, mats.skin));
    shinGrp.add(createSculptedLimbSegment(0.042, 0.034, 0.2, mats.skin));
    const ribbonWrap = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 12), pinkSilkMat);
    ribbonWrap.rotation.x = Math.PI / 2;
    ribbonWrap.position.y = -0.14;
    const sandalSole = new THREE.Mesh(new THREE.BoxGeometry(0.078, 0.028, 0.14), pinkSilkMat);
    sandalSole.position.set(0, -0.22, 0.025);
    shinGrp.add(ribbonWrap, sandalSole);
  }

  // 6. Sibling Attachments: Floating Golden Lanterns & Clockface Flower Ground Circle
  if (pelvis.parent) {
    const lanternsPivot = new THREE.Group();
    lanternsPivot.name = 'anna_lanterns_pivot';
    const lanternMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.9,
    });
    for (let i = 0; i < 3; i++) {
      const a = (i * Math.PI * 2) / 3;
      const lantern = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.052, 0.13, 8), lanternMat);
      lantern.position.set(Math.cos(a) * 0.88, 1.35 + i * 0.18, Math.sin(a) * 0.88);
      lanternsPivot.add(lantern);
    }
    pelvis.parent.add(lanternsPivot);

    const runeTex = createAnnaClockRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0xfde047,
        transparent: true,
        opacity: runeTex ? 0.78 : 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'anna_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

// =============================================================================
// 26. DOLIA — Mermaid Squad Leader of the Lantern Corps (Dual-Form Human / Mermaid)
// =============================================================================
function createDoliaLakeRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const cx = 128;
  const cy = 128;

  const halo = ctx.createRadialGradient(cx, cy, 18, cx, cy, 122);
  halo.addColorStop(0, 'rgba(165, 243, 252, 0.24)');
  halo.addColorStop(0.55, 'rgba(56, 189, 248, 0.28)');
  halo.addColorStop(0.84, 'rgba(253, 186, 116, 0.34)');
  halo.addColorStop(1, 'rgba(14, 165, 233, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, 122, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(153, 246, 228, 0.92)';
  ctx.lineWidth = 3.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 230, 138, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 94, 0, Math.PI * 2);
  ctx.stroke();

  // 8 lotus-wave petals around center
  ctx.strokeStyle = 'rgba(254, 215, 170, 0.88)';
  ctx.lineWidth = 2.2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -24);
    ctx.quadraticCurveTo(18, -46, 0, -76);
    ctx.quadraticCurveTo(-18, -46, 0, -24);
    ctx.stroke();
    ctx.restore();
  }

  // Glowing starlight pearl dots
  ctx.fillStyle = 'rgba(255, 237, 213, 0.95)';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 101, cy + Math.sin(a) * 101, i % 3 === 0 ? 4.2 : 2.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDoliaLotusLantern(): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'dolia_lotus_pivot';

  const outerPetalMat = new THREE.MeshBasicMaterial({
    color: 0xfdba74,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });
  const innerPetalMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.96,
    side: THREE.DoubleSide,
  });
  const coreMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb });
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xfed7aa,
    transparent: true,
    opacity: 0.34,
    depthWrite: false,
  });

  const core = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), coreMat);
  const aura = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 10), glowMat);
  grp.add(core, aura);

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 5), innerPetalMat);
    petal.scale.set(1, 1, 0.35);
    petal.position.set(Math.cos(a) * 0.068, 0.02, Math.sin(a) * 0.068);
    petal.rotation.set(Math.sin(a) * 0.72, -a + Math.PI / 2, -Math.cos(a) * 0.72);
    grp.add(petal);
  }
  for (let i = 0; i < 6; i++) {
    const a = ((i + 0.5) / 6) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.17, 5), outerPetalMat);
    petal.scale.set(1, 1, 0.32);
    petal.position.set(Math.cos(a) * 0.1, -0.015, Math.sin(a) * 0.1);
    petal.rotation.set(Math.sin(a) * 1.05, -a + Math.PI / 2, -Math.cos(a) * 1.05);
    grp.add(petal);
  }

  return grp;
}

export function buildDoliaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const aquaSilkMat = new THREE.MeshStandardMaterial({
    color: 0x99f6e4,
    roughness: 0.36,
    metalness: 0.12,
    side: THREE.DoubleSide,
  });
  const deepSeaMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: new THREE.Color(0x0f766e),
    emissiveIntensity: 0.18,
    roughness: 0.28,
    metalness: 0.35,
  });
  const tailScaleMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: new THREE.Color(0x1d4ed8),
    emissiveIntensity: 0.14,
    roughness: 0.24,
    metalness: 0.42,
  });
  const lavenderFinMat = new THREE.MeshStandardMaterial({
    color: 0xc4b5fd,
    emissive: new THREE.Color(0x38bdf8),
    emissiveIntensity: 0.24,
    transparent: true,
    opacity: 0.84,
    roughness: 0.22,
    metalness: 0.2,
    side: THREE.DoubleSide,
  });
  const pearlWhiteMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.22,
    metalness: 0.32,
  });
  const coralMat = new THREE.MeshStandardMaterial({
    color: 0xfb7185,
    roughness: 0.45,
    metalness: 0.08,
  });
  const shellMat = new THREE.MeshStandardMaterial({
    color: 0xfef3c7,
    roughness: 0.38,
    metalness: 0.12,
  });
  const waterRibbonMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const waterBladeMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });

  // 1. Torso: Royal Ancient-Sea Corset Bodice, Pearl Necklace & Gold Filigree Collar
  const torsoGrp = createContouredTorso(aquaSilkMat, mats.skin, pearlWhiteMat, true);
  torso.add(torsoGrp);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), waterBladeMat);
  chestGem.position.set(0, 0.24, 0.168);
  const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.014, 6, 18), mats.trimGold);
  collarGold.rotation.x = Math.PI / 2 + 0.16;
  collarGold.position.set(0, 0.41, 0.03);
  torso.add(chestGem, collarGold);

  // Hip pearl belt + translucent ruffled waist fins (shared by both forms)
  const hipBelt = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 6, 20), mats.trimGold);
  hipBelt.rotation.x = Math.PI / 2;
  hipBelt.position.y = 0.095;
  pelvis.add(hipBelt);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pearl = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 8), pearlWhiteMat);
    pearl.position.set(Math.cos(a) * 0.215, 0.075, Math.sin(a) * 0.215);
    pelvis.add(pearl);
  }
  for (const side of [-1, 1] as const) {
    const hipFin = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.34, 6), lavenderFinMat);
    hipFin.scale.set(0.32, 1.0, 1.15);
    hipFin.position.set(side * 0.23, -0.05, -0.02);
    hipFin.rotation.set(0.25, side * -0.25, side * -0.68);
    pelvis.add(hipFin);
  }

  // 2A. Human Form Flowing Slit Skirt (hidden in MERMAID form)
  const humanSkirt = new THREE.Group();
  humanSkirt.name = 'dolia_human_skirt';
  for (const side of [-1, 1] as const) {
    const panel = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.28, 0.5, 10, 1, true, 0, Math.PI * 0.88),
      aquaSilkMat
    );
    panel.position.set(side * 0.06, -0.2, -0.04);
    panel.rotation.y = side === -1 ? -Math.PI * 0.65 : Math.PI * 0.22;
    const hem = new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.011, 6, 16, Math.PI * 0.86), mats.trimGold);
    hem.rotation.x = Math.PI / 2;
    hem.rotation.z = side === -1 ? -Math.PI * 0.65 : Math.PI * 0.22;
    hem.position.set(side * 0.06, -0.44, -0.04);
    humanSkirt.add(panel, hem);
  }
  const backDrape = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.54, 10, 1, true), lavenderFinMat);
  backDrape.position.set(0, -0.22, -0.14);
  backDrape.rotation.x = 0.22;
  humanSkirt.add(backDrape);
  pelvis.add(humanSkirt);

  // 2B. Mermaid Form Shimmering Iridescent Tail (hidden in HUMAN form)
  const mermaidTail = new THREE.Group();
  mermaidTail.name = 'dolia_mermaid_tail';
  mermaidTail.position.set(0, 0.02, 0);
  const tailPts = [
    new THREE.Vector2(0.01, -0.82),
    new THREE.Vector2(0.075, -0.62),
    new THREE.Vector2(0.125, -0.42),
    new THREE.Vector2(0.165, -0.2),
    new THREE.Vector2(0.185, 0.04),
    new THREE.Vector2(0.01, 0.08),
  ];
  const tailGeo = new THREE.LatheGeometry(tailPts, 16);
  const tPos = tailGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    const u = Math.min(1, Math.max(0, -y / 0.82));
    tPos.setZ(i, tPos.getZ(i) - Math.pow(u, 1.55) * 0.34);
  }
  tailGeo.computeVertexNormals();
  const tailBody = new THREE.Mesh(tailGeo, tailScaleMat);
  mermaidTail.add(tailBody);

  // Forked translucent caudal fins at tail tip
  for (const side of [-1, 1] as const) {
    const fin = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.48, 8), lavenderFinMat);
    fin.scale.set(0.18, 1.0, 1.05);
    fin.position.set(side * 0.14, -0.84, -0.42);
    fin.rotation.set(0.62, side * 0.28, side * 0.52);
    mermaidTail.add(fin);
  }
  mermaidTail.visible = false;
  pelvis.add(mermaidTail);

  // 3. Arms, Translucent Frill Sleeves, Water Blade (Right, Human) & Đèn Hoa Hồ Sao Đêm (Left)
  const makeArm = (armGrp: THREE.Group, forearmGrp: THREE.Group, isRight: boolean) => {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.skin));
    armGrp.add(createSculptedLimbSegment(0.05, 0.042, 0.2, mats.skin));
    const armlet = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.011, 6, 12), shellMat);
    armlet.rotation.x = Math.PI / 2;
    armlet.position.y = -0.04;
    armGrp.add(armlet);

    const sleeve = new THREE.Mesh(new THREE.ConeGeometry(0.115, 0.24, 10, 1, true), lavenderFinMat);
    sleeve.position.y = -0.11;
    forearmGrp.add(sleeve);
    forearmGrp.add(createSculptedLimbSegment(0.042, 0.036, 0.18, mats.skin));

    const hand = createSculptedHand(mats.skin, aquaSilkMat, isRight ? 1 : -1, false);
    hand.position.y = -0.2;
    forearmGrp.add(hand);

    if (isRight) {
      // Water Blade (visible in Human melee form)
      const bladeGrp = new THREE.Group();
      bladeGrp.name = 'dolia_water_blade';
      bladeGrp.position.set(0.04, -0.24, 0.16);
      bladeGrp.rotation.set(-0.55, 0.12, -0.1);
      const hilt = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.16, 8), mats.trimGold);
      const guard = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.013, 6, 12), pearlWhiteMat);
      guard.rotation.x = Math.PI / 2;
      guard.position.y = 0.08;
      const blade = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.72, 6), waterBladeMat);
      blade.scale.set(0.28, 1.0, 1.15);
      blade.position.y = 0.44;
      bladeGrp.add(hilt, guard, blade);
      forearmGrp.add(bladeGrp);
    } else {
      // Đèn Hoa Hồ Sao Đêm — Glowing Lotus Lantern hovering above left palm
      const lotus = createDoliaLotusLantern();
      lotus.position.set(-0.04, -0.14, 0.24);
      forearmGrp.add(lotus);
    }
  };
  makeArm(armL, forearmL, false);
  makeArm(armR, forearmR, true);

  // 4. Sculpted Head, Wavy Seafoam-Aqua Hair, Ear Fins, Coral & Seashell Ornaments
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 1.08, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  // Mermaid ear-fins + coral twigs + scallop shell hairpins
  for (const side of [-1, 1] as const) {
    const earFin = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.22, 6), lavenderFinMat);
    earFin.scale.set(0.24, 1.0, 1.05);
    earFin.position.set(side * 0.34, 0.24, 0.02);
    earFin.rotation.set(-0.18, side * 0.22, side * -1.12);
    headGroup.add(earFin);

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8, 0, Math.PI), shellMat);
    shell.scale.set(1.0, 1.0, 0.42);
    shell.position.set(side * 0.26, 0.42, 0.08);
    shell.rotation.set(0.2, side * -0.45, side * -0.42);
    headGroup.add(shell);

    const coralBranch = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.19, 6), coralMat);
    coralBranch.position.set(side * 0.29, 0.48, 0.02);
    coralBranch.rotation.z = side * -0.48;
    const coralTwig = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.014, 0.11, 6), coralMat);
    coralTwig.position.set(side * 0.33, 0.51, 0.01);
    coralTwig.rotation.z = side * -0.92;
    headGroup.add(coralBranch, coralTwig);
  }

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.3, -0.31);
  for (const [hx, hw, hl, rz] of [
    [-0.2, 0.14, 0.66, -0.16],
    [0, 0.19, 0.78, 0],
    [0.2, 0.14, 0.66, 0.16],
  ]) {
    const waveLock = createCurvedHairSpike(hw, hl, 0.09, rz * 0.22, -0.1, mats.hair);
    waveLock.position.set(hx, -0.28, -0.02);
    waveLock.rotation.set(Math.PI - 0.14, 0, rz);
    hairTail.add(waveLock);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // 5. Bare Legs + Aqua Ribbon Sandals (hidden in MERMAID form via legL/legR.visible)
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mats.skin));
    legGrp.add(createSculptedLimbSegment(0.056, 0.046, 0.22, mats.skin));
    shinGrp.add(createSculptedLimbSegment(0.044, 0.036, 0.2, mats.skin));
    const ribbon = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.011, 6, 12), deepSeaMat);
    ribbon.rotation.x = Math.PI / 2;
    ribbon.position.y = -0.14;
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.026, 0.145), aquaSilkMat);
    sole.position.set(0, -0.22, 0.025);
    shinGrp.add(ribbon, sole);
  }

  // 6. Sibling Attachments: Orbiting Water Ring (Vòng nước sinh mệnh) & Starlight Lake Rune Circle
  if (pelvis.parent) {
    const waterRingPivot = new THREE.Group();
    waterRingPivot.name = 'dolia_water_ring';
    waterRingPivot.position.y = 0.62;
    const arcPts = [
      new THREE.Vector3(-0.78, 0.1, 0.22),
      new THREE.Vector3(-0.62, -0.18, 0.64),
      new THREE.Vector3(0.15, -0.24, 0.72),
      new THREE.Vector3(0.76, 0.08, 0.34),
      new THREE.Vector3(0.58, 0.24, -0.58),
      new THREE.Vector3(-0.34, 0.18, -0.68),
      new THREE.Vector3(-0.78, 0.1, 0.22),
    ];
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts, true), 36, 0.042, 8, true),
      waterRibbonMat
    );
    waterRingPivot.add(ribbon);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), waterBladeMat);
      drop.position.set(Math.cos(a) * 0.78, Math.sin(a * 2) * 0.18, Math.sin(a) * 0.78);
      waterRingPivot.add(drop);
    }
    pelvis.parent.add(waterRingPivot);

    const runeTex = createDoliaLakeRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.92, 1.92),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0x38bdf8,
        transparent: true,
        opacity: runeTex ? 0.8 : 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'dolia_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

// === 27. AZUZU (SPIRIT FOX ASSASSIN) ===
function createAzuzuForestRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 24, cx, cy, 124);
  grad.addColorStop(0, 'rgba(74, 222, 128, 0.22)');
  grad.addColorStop(0.6, 'rgba(34, 197, 94, 0.14)');
  grad.addColorStop(1, 'rgba(20, 83, 45, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(134, 239, 172, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(217, 179, 98, 0.72)';
  ctx.lineWidth = 2;
  ctx.setLineDash([12, 8]);
  ctx.beginPath();
  ctx.arc(cx, cy, 90, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  // 8 wind-leaf glyphs radiating around the forest circle
  ctx.fillStyle = 'rgba(187, 247, 208, 0.92)';
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 99, cy + Math.sin(a) * 99);
    ctx.rotate(a + Math.PI / 2);
    ctx.beginPath();
    ctx.ellipse(0, 0, 5, 11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createAzuzuLeafBoomerang(
  woodMat: THREE.Material,
  vineMat: THREE.Material,
  goldMat: THREE.Material,
  ropeMat: THREE.Material
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'azuzu_boomerang_pivot';

  const shape = new THREE.Shape();
  shape.moveTo(-0.02, 0.02);
  shape.quadraticCurveTo(0.28, 0.08, 0.56, 0.34);
  shape.quadraticCurveTo(0.62, 0.38, 0.58, 0.43);
  shape.quadraticCurveTo(0.28, 0.24, -0.02, 0.14);
  shape.quadraticCurveTo(-0.3, 0.24, -0.58, 0.43);
  shape.quadraticCurveTo(-0.62, 0.38, -0.56, 0.34);
  shape.quadraticCurveTo(-0.28, 0.08, -0.02, 0.02);

  const bladeGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.048,
    bevelEnabled: true,
    bevelThickness: 0.014,
    bevelSize: 0.012,
    bevelSegments: 2,
  });
  bladeGeo.center();
  const blade = new THREE.Mesh(bladeGeo, woodMat);
  grp.add(blade);

  // Glowing emerald World-Tree vine carvings along both arms
  for (const side of [-1, 1] as const) {
    const vein = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.028, 0.068), vineMat);
    vein.position.set(side * 0.28, 0.05, 0);
    vein.rotation.z = side * 0.42;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), vineMat);
    gem.position.set(side * 0.48, 0.16, 0.02);
    grp.add(vein, gem);
  }
  const centerCrest = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), goldMat);
  centerCrest.position.set(0, -0.06, 0.025);
  grp.add(centerCrest);

  // Wrapped cord wrist-loop near center grip
  const cord = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.012, 6, 12), ropeMat);
  cord.position.set(0, -0.14, 0);
  grp.add(cord);

  return grp;
}

export function buildAzuzuChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const foxOrangeMat = new THREE.MeshStandardMaterial({
    color: 0xea580c,
    roughness: 0.62,
    metalness: 0.02,
  });
  const creamFurMat = new THREE.MeshStandardMaterial({
    color: 0xfff7ed,
    roughness: 0.65,
    metalness: 0.0,
  });
  const darkTipMat = new THREE.MeshStandardMaterial({
    color: 0x3b1f14,
    roughness: 0.7,
  });
  const vestGreenMat = new THREE.MeshStandardMaterial({
    color: 0x3f6212,
    roughness: 0.6,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });
  const hoodGreenMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c0f,
    roughness: 0.58,
    side: THREE.DoubleSide,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x6b4423,
    roughness: 0.62,
    metalness: 0.08,
  });
  const darkPantsMat = new THREE.MeshStandardMaterial({
    color: 0x292524,
    roughness: 0.72,
  });
  const woodBoomMat = new THREE.MeshStandardMaterial({
    color: 0x714424,
    roughness: 0.55,
    metalness: 0.12,
  });
  const vineGlowMat = new THREE.MeshBasicMaterial({
    color: 0x4ade80,
    transparent: true,
    opacity: 0.94,
  });
  const windMat = new THREE.MeshBasicMaterial({
    color: 0x86efac,
    transparent: true,
    opacity: 0.62,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. Pelvis, Ranger Belt, Satchel Pouches & Big Fluffy Fox Tail
  const hipBase = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.2, 0.17, 14), darkPantsMat);
  hipBase.position.y = 0.04;
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.21, 0.075, 16), leatherMat);
  belt.position.y = 0.1;
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.075, 0.036), mats.trimGold);
  buckle.position.set(0, 0.1, 0.205);
  const pouchR = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.08), leatherMat);
  pouchR.position.set(0.21, 0.04, 0.07);
  const pouchL = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.1, 0.068), leatherMat);
  pouchL.position.set(-0.2, 0.04, 0.06);
  const skirtFlap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.27, 0.2, 12, 1, true), vestGreenMat);
  skirtFlap.position.y = -0.05;
  pelvis.add(hipBase, belt, buckle, pouchR, pouchL, skirtFlap);

  // Articulated fluffy orange fox tail with cream tip
  const tailPivot = new THREE.Group();
  tailPivot.name = 'chibi_hairTail';
  tailPivot.position.set(0, 0.02, -0.18);
  const tailCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.06, -0.04, -0.32),
    new THREE.Vector3(0.16, 0.08, -0.62),
    new THREE.Vector3(0.12, 0.34, -0.74),
  ]);
  const tailBody = new THREE.Mesh(new THREE.TubeGeometry(tailCurve, 18, 0.14, 10, false), foxOrangeMat);
  const tailTip = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.28, 10), creamFurMat);
  tailTip.position.set(0.1, 0.44, -0.74);
  tailTip.rotation.set(0.32, 0, -0.14);
  const tailFluff = new THREE.Mesh(new THREE.SphereGeometry(0.175, 10, 8), foxOrangeMat);
  tailFluff.position.set(0.13, 0.14, -0.58);
  tailFluff.scale.set(0.95, 1.1, 1.25);
  tailPivot.add(tailBody, tailFluff, tailTip);
  pelvis.add(tailPivot);
  joints.hairTail = tailPivot;

  // 2. Torso: Forest-Green Sleeveless Ranger Vest, Hood Collar & Cross-Strap
  const furChest = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.16, 0.32, 14), creamFurMat);
  furChest.position.set(0, 0.17, 0.02);
  const vest = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.18, 0.34, 16), vestGreenMat);
  vest.position.y = 0.17;
  const hoodCollar = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.055, 8, 16), hoodGreenMat);
  hoodCollar.rotation.x = Math.PI / 2 + 0.12;
  hoodCollar.position.set(0, 0.34, -0.02);
  const crossStrap = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.36, 0.032), leatherMat);
  crossStrap.rotation.z = 0.56;
  crossStrap.position.set(0, 0.18, 0.185);
  const leafPin = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), vineGlowMat);
  leafPin.position.set(-0.08, 0.25, 0.2);
  torso.add(furChest, vest, hoodCollar, crossStrap, leafPin);

  // 3. Sculpted Head, Fox Cheek Tufts, Spiky Orange Hair & Tall Pointed Fox Ears
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, foxOrangeMat, 1.08, creamFurMat);
  addStandardAnimeBangs(headGroup, foxOrangeMat, creamFurMat);

  // Cream fox cheek fluff & tiny dark snout nose
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(new THREE.ConeGeometry(0.095, 0.18, 5), creamFurMat);
    cheek.position.set(side * 0.29, -0.02, 0.14);
    cheek.rotation.set(0.25, side * 0.3, side * -1.35);
    headGroup.add(cheek);
  }
  const foxNose = new THREE.Mesh(new THREE.SphereGeometry(0.032, 8, 8), darkTipMat);
  foxNose.scale.set(1.2, 0.85, 0.9);
  foxNose.position.set(0, -0.03, 0.42);
  headGroup.add(foxNose);

  // Tall agile pointed fox ears
  for (const side of [-1, 1] as const) {
    const earGrp = new THREE.Group();
    earGrp.position.set(side * 0.23, 0.46, 0.04);
    earGrp.rotation.set(0.12, side * 0.18, side * -0.34);
    const outerEar = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.38, 6), foxOrangeMat);
    outerEar.scale.set(0.85, 1.0, 0.55);
    outerEar.position.y = 0.18;
    const innerEar = new THREE.Mesh(new THREE.ConeGeometry(0.075, 0.26, 5), creamFurMat);
    innerEar.scale.set(0.75, 1.0, 0.4);
    innerEar.position.set(0, 0.16, 0.038);
    const earTip = new THREE.Mesh(new THREE.ConeGeometry(0.056, 0.12, 6), darkTipMat);
    earTip.scale.set(0.82, 1.0, 0.5);
    earTip.position.y = 0.33;
    earGrp.add(outerEar, innerEar, earTip);
    headGroup.add(earGrp);
  }

  // 4. Agile Orange Fur Arms, Leather Forearm Wraps & World Tree Leaf Boomerang (Right Hand)
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), foxOrangeMat));
    armGrp.add(createSculptedLimbSegment(0.062, 0.052, 0.21, foxOrangeMat));
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.052, 0.17, 10), leatherMat);
    wrap.position.y = -0.1;
    const hand = createSculptedHand(creamFurMat, leatherMat, side, false);
    hand.position.y = -0.2;
    fGrp.add(wrap, hand);

    if (side === 1) {
      const boom = createAzuzuLeafBoomerang(woodBoomMat, vineGlowMat, mats.trimGold, leatherMat);
      boom.position.set(0.18, -0.02, 0.18);
      boom.rotation.set(0.28, -0.45, -0.68);
      boom.scale.setScalar(0.92);
      hand.add(boom);
    }
  }

  // 5. Ranger Trousers, Leaf Knee-Guards & Laced Brown Boots
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), darkPantsMat));
    legGrp.add(createSculptedLimbSegment(0.072, 0.06, 0.24, darkPantsMat));
    const kneeGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.066, 0.08, 10), vestGreenMat);
    kneeGuard.position.set(0, -0.22, 0.02);
    legGrp.add(kneeGuard);
    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), leatherMat));
    const boot = createSculptedChibiBoot(leatherMat, vestGreenMat, mats.trimGold, 0.21);
    boot.position.y = -0.025;
    shinGrp.add(boot);
  }

  // 6. Sibling Attachments: Swirling Emerald Wind-Leaf Ring & Forest Rune Circle
  if (pelvis.parent) {
    const windRing = new THREE.Group();
    windRing.name = 'azuzu_wind_ring';
    windRing.position.y = 0.85;
    const arcPts = [
      new THREE.Vector3(-0.74, -0.14, 0.24),
      new THREE.Vector3(0.05, 0.02, 0.78),
      new THREE.Vector3(0.76, 0.16, 0.28),
      new THREE.Vector3(0.56, 0.28, -0.56),
      new THREE.Vector3(-0.34, 0.12, -0.7),
      new THREE.Vector3(-0.76, -0.06, 0.18),
    ];
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts, true), 34, 0.036, 8, true),
      windMat
    );
    windRing.add(ribbon);
    const leafGeo = new THREE.ConeGeometry(0.055, 0.16, 4);
    leafGeo.scale(1.0, 1.0, 0.22);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(leafGeo, i % 2 === 0 ? vineGlowMat : foxOrangeMat);
      leaf.position.set(Math.cos(a) * 0.76, Math.sin(a * 2) * 0.18, Math.sin(a) * 0.76);
      leaf.rotation.set(a, i * 0.8, 0.6);
      windRing.add(leaf);
    }
    pelvis.parent.add(windRing);

    const runeTex = createAzuzuForestRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.86, 1.86),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0x4ade80,
        transparent: true,
        opacity: runeTex ? 0.76 : 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'azuzu_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

// === 28. LUNALA (MOON PRIESTESS OF THE MYSTIC FOREST) ===
function createLunalaMoonRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 124);
  grad.addColorStop(0, 'rgba(226, 232, 240, 0.28)');
  grad.addColorStop(0.55, 'rgba(129, 140, 248, 0.16)');
  grad.addColorStop(1, 'rgba(30, 41, 59, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(226, 232, 240, 0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(196, 181, 253, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();

  // Inner 8-pointed star geometry
  ctx.strokeStyle = 'rgba(203, 213, 225, 0.55)';
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 8; i++) {
    const a1 = (i / 8) * Math.PI * 2;
    const a2 = ((i + 3) / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a1) * 86, cy + Math.sin(a1) * 86);
    ctx.lineTo(cx + Math.cos(a2) * 86, cy + Math.sin(a2) * 86);
    ctx.stroke();
  }

  // Crescent accents at cardinal points
  ctx.fillStyle = 'rgba(241, 245, 249, 0.95)';
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const mx = cx + Math.cos(a) * 98;
    const my = cy + Math.sin(a) * 98;
    ctx.beginPath();
    ctx.arc(mx, my, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLunalaMoonStaff(
  silverMat: THREE.Material,
  glowMat: THREE.Material,
  crystalMat: THREE.Material
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'lunala_staff_pivot';

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 1.85, 10), silverMat);
  shaft.position.y = 0.28;
  const bottomTip = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.14, 6), silverMat);
  bottomTip.rotation.x = Math.PI;
  bottomTip.position.y = -0.68;
  const collar = new THREE.Mesh(new THREE.TorusGeometry(0.056, 0.016, 6, 14), silverMat);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 1.12;

  // Crescent moon head
  const crescent = new THREE.Mesh(
    new THREE.TorusGeometry(0.18, 0.036, 10, 24, Math.PI * 1.48),
    silverMat
  );
  crescent.position.set(0, 1.32, 0);
  crescent.rotation.z = Math.PI * 0.72;
  const crescentHalo = new THREE.Mesh(
    new THREE.TorusGeometry(0.205, 0.014, 6, 24, Math.PI * 1.48),
    glowMat
  );
  crescentHalo.position.set(0, 1.32, 0);
  crescentHalo.rotation.z = Math.PI * 0.72;

  const starCore = new THREE.Mesh(new THREE.OctahedronGeometry(0.068, 0), crystalMat);
  starCore.position.set(0.04, 1.33, 0);
  grp.add(shaft, bottomTip, collar, crescent, crescentHalo, starCore);
  return grp;
}

function createLunalaSilverMirror(
  silverMat: THREE.Material,
  glassMat: THREE.Material
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'lunala_mirror_pivot';

  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.024, 0.22, 8), silverMat);
  handle.position.y = -0.14;
  const frame = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.022, 8, 22), silverMat);
  frame.scale.set(0.84, 1.15, 1.0);
  frame.position.y = 0.1;
  const glass = new THREE.Mesh(new THREE.CircleGeometry(0.135, 22), glassMat);
  glass.scale.set(0.84, 1.15, 1.0);
  glass.position.set(0, 0.1, 0.008);
  const crown = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), silverMat);
  crown.position.set(0, 0.27, 0);
  grp.add(handle, frame, glass, crown);
  return grp;
}

export function buildLunalaChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const navyGownMat = new THREE.MeshStandardMaterial({
    color: 0x1e2545,
    roughness: 0.45,
    metalness: 0.18,
    side: THREE.DoubleSide,
  });
  const silverMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.78,
  });
  const veilMat = new THREE.MeshStandardMaterial({
    color: 0xc7d2fe,
    transparent: true,
    opacity: 0.58,
    roughness: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const silverHairMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.42,
    metalness: 0.14,
  });
  const lavenderHighlightMat = new THREE.MeshStandardMaterial({
    color: 0xc4b5fd,
    roughness: 0.4,
    metalness: 0.12,
  });
  const moonGlowMat = new THREE.MeshBasicMaterial({
    color: 0xe0e7ff,
    transparent: true,
    opacity: 0.92,
  });
  const mirrorGlassMat = new THREE.MeshStandardMaterial({
    color: 0xdbeafe,
    emissive: 0x93c5fd,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.85,
    side: THREE.DoubleSide,
  });
  const shieldHexMat = new THREE.MeshBasicMaterial({
    color: 0xbfdbfe,
    transparent: true,
    opacity: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. Pelvis & Ceremonial Split Midnight Gown with Silver Crescent Trim
  const hipInner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 14), navyGownMat);
  hipInner.position.y = 0.04;
  const skirtOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.42, 0.56, 18, 1, true, 0.45, Math.PI * 1.65),
    navyGownMat
  );
  skirtOuter.rotation.y = Math.PI * 0.18;
  skirtOuter.position.y = -0.18;
  const silverBelt = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.022, 6, 20), silverMat);
  silverBelt.rotation.x = Math.PI / 2;
  silverBelt.position.y = 0.1;
  const hipCrescent = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.015, 6, 16, Math.PI * 1.4), silverMat);
  hipCrescent.position.set(0, 0.08, 0.21);
  hipCrescent.rotation.z = Math.PI * 0.8;
  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.39, 0.014, 6, 24, Math.PI * 1.65), silverMat);
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.rotation.z = Math.PI * 0.18;
  skirtTrim.position.y = -0.44;
  pelvis.add(hipInner, skirtOuter, silverBelt, hipCrescent, skirtTrim);

  // 2. Torso: Sleeveless Midnight-Navy Bodice, Silver Collar & Flowing Translucent Shawl Ribbons
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.185, 0.165, 0.34, 16), navyGownMat);
  bodice.position.y = 0.17;
  const neckChoker = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.115, 0.08, 12), navyGownMat);
  neckChoker.position.y = 0.35;
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), moonGlowMat);
  chestGem.position.set(0, 0.24, 0.19);
  const chestTrim = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.014, 6, 18), silverMat);
  chestTrim.rotation.x = Math.PI / 2;
  chestTrim.position.y = 0.31;
  torso.add(bodice, neckChoker, chestGem, chestTrim);

  for (const side of [-1, 1] as const) {
    const shawlGrp = new THREE.Group();
    shawlGrp.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    shawlGrp.position.set(side * 0.22, 0.31, -0.04);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(side * 0.24, -0.18, -0.08),
      new THREE.Vector3(side * 0.38, -0.48, -0.18),
    ]);
    const ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.055, 6, false), veilMat);
    ribbon.scale.set(1.0, 1.0, 0.35);
    shawlGrp.add(ribbon);
    torso.add(shawlGrp);
    if (side === -1) joints.cloakL = shawlGrp;
    else joints.cloakR = shawlGrp;
  }

  // 3. Sculpted Head, Pointed Elf Ears, Flowing Silver Hair & Crescent Moon Crown
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, silverHairMat, 1.08, lavenderHighlightMat);
  addStandardAnimeBangs(headGroup, silverHairMat, lavenderHighlightMat);

  // Pointed moon-elf ears
  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.22, 5), mats.skin);
    ear.scale.set(0.7, 1.0, 0.45);
    ear.position.set(side * 0.38, 0.08, 0.02);
    ear.rotation.set(0.18, side * 0.25, side * -1.18);
    headGroup.add(ear);
  }

  // Silver crescent crown (Vương miện Nguyệt Quang)
  const crownBand = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 6, 24, Math.PI * 1.1), silverMat);
  crownBand.rotation.set(Math.PI / 2 + 0.12, 0, -Math.PI * 0.05);
  crownBand.position.set(0, 0.32, 0.08);
  const crownMoon = new THREE.Mesh(new THREE.TorusGeometry(0.068, 0.016, 6, 16, Math.PI * 1.4), silverMat);
  crownMoon.position.set(0, 0.36, 0.35);
  crownMoon.rotation.z = Math.PI * 0.78;
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), moonGlowMat);
  crownGem.position.set(0, 0.365, 0.36);
  headGroup.add(crownBand, crownMoon, crownGem);

  // Long cascading silver-white hair curtain
  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.26, -0.26);
  for (const [ox, len] of [
    [-0.18, 0.68],
    [0, 0.76],
    [0.18, 0.68],
  ]) {
    const lock = createCurvedHairSpike(0.14, len, 0.08, ox * 0.25, -0.18, silverHairMat);
    lock.position.set(ox, -0.06, -0.02);
    lock.rotation.set(Math.PI - 0.12, 0, ox * 0.3);
    hairTail.add(lock);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // 4. Slender Arms: Left holds Quyền Trượng Ánh Trăng, Right holds Gương Bạc Nguyệt Ảnh
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), mats.skin));
    armGrp.add(createSculptedLimbSegment(0.056, 0.048, 0.22, mats.skin));
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.054, 0.048, 0.09, 10), silverMat);
    cuff.position.y = -0.15;
    const hand = createSculptedHand(mats.skin, silverMat, side, false);
    hand.position.y = -0.2;
    fGrp.add(cuff, hand);

    if (side === -1) {
      const staff = createLunalaMoonStaff(silverMat, moonGlowMat, mirrorGlassMat);
      staff.position.set(-0.04, 0.02, 0.08);
      staff.rotation.set(0.18, 0, 0.14);
      hand.add(staff);
    } else {
      const mirror = createLunalaSilverMirror(silverMat, mirrorGlassMat);
      mirror.position.set(0.04, -0.02, 0.12);
      mirror.rotation.set(-0.22, -0.25, -0.12);
      hand.add(mirror);
    }
  }

  // 5. Legs & Silver Strapped Moon Sandals
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), mats.skin));
    legGrp.add(createSculptedLimbSegment(0.068, 0.056, 0.25, mats.skin));
    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.054, 10, 8), mats.skin));
    const sandal = createSculptedChibiBoot(silverMat, navyGownMat, silverMat, 0.18);
    sandal.position.y = -0.03;
    shinGrp.add(sandal);
  }

  // 6. Sibling Attachments: 3 Orbiting Hexagonal Lunar Mirror Shields & Moon Rune Circle
  if (pelvis.parent) {
    const shieldsPivot = new THREE.Group();
    shieldsPivot.name = 'lunala_shields_pivot';
    shieldsPivot.position.y = 0.92;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const shGrp = new THREE.Group();
      shGrp.position.set(Math.cos(a) * 0.78, Math.sin(i * 1.4) * 0.16, Math.sin(a) * 0.78);
      shGrp.rotation.y = -a + Math.PI / 2;
      const hex = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.024, 6), shieldHexMat);
      hex.rotation.x = Math.PI / 2;
      const edge = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.015, 6, 6), silverMat);
      const miniMoon = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.012, 6, 12, Math.PI * 1.4), moonGlowMat);
      miniMoon.position.z = 0.018;
      miniMoon.rotation.z = Math.PI * 0.78;
      shGrp.add(hex, edge, miniMoon);
      shieldsPivot.add(shGrp);
    }
    pelvis.parent.add(shieldsPivot);

    const runeTex = createLunalaMoonRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.9, 1.9),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0xc4b5fd,
        transparent: true,
        opacity: runeTex ? 0.8 : 0.36,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'lunala_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

// === 29. T'EANNAS (SUPREME SPIRIT QUEEN ARCHER) ===
function createTeannasForestRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 124);
  grad.addColorStop(0, 'rgba(110, 231, 183, 0.3)');
  grad.addColorStop(0.58, 'rgba(16, 185, 129, 0.16)');
  grad.addColorStop(1, 'rgba(6, 78, 59, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(217, 179, 98, 0.92)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(167, 243, 208, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 90, 0, Math.PI * 2);
  ctx.stroke();

  // 8 royal starlight rays
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62);
    ctx.lineTo(cx + Math.cos(a) * 104, cy + Math.sin(a) * 104);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createTeannasDivineBow(
  woodMat: THREE.Material,
  goldMat: THREE.Material,
  gemMat: THREE.Material,
  stringMat: THREE.Material
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'teannas_bow_pivot';

  // Sculpted recurve bow limbs
  const bowCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -0.78, -0.18),
    new THREE.Vector3(0, -0.52, 0.08),
    new THREE.Vector3(0, -0.22, 0.14),
    new THREE.Vector3(0, 0, 0.06),
    new THREE.Vector3(0, 0.22, 0.14),
    new THREE.Vector3(0, 0.52, 0.08),
    new THREE.Vector3(0, 0.78, -0.18),
  ]);
  const bowBody = new THREE.Mesh(new THREE.TubeGeometry(bowCurve, 28, 0.036, 8, false), woodMat);
  grp.add(bowBody);

  // Gold recurve tips & emerald inlays
  for (const sy of [-1, 1] as const) {
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.044, 0.16, 6), goldMat);
    tip.position.set(0, sy * 0.82, -0.22);
    tip.rotation.x = sy * -0.85;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.045, 0), gemMat);
    gem.position.set(0, sy * 0.26, 0.18);
    grp.add(tip, gem);
  }
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.18, 10), goldMat);
  grip.position.set(0, 0, 0.06);
  grp.add(grip);

  // Luminous emerald bowstring
  const stringGeo = new THREE.CylinderGeometry(0.008, 0.008, 1.54, 6);
  const bowString = new THREE.Mesh(stringGeo, stringMat);
  bowString.position.set(0, 0, -0.18);
  grp.add(bowString);

  // Nocked starlight arrow
  const arrowShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.92, 6), stringMat);
  arrowShaft.rotation.x = Math.PI / 2;
  arrowShaft.position.set(0, 0, 0.22);
  const arrowTip = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.18, 6), gemMat);
  arrowTip.rotation.x = Math.PI / 2;
  arrowTip.position.set(0, 0, 0.72);
  grp.add(arrowShaft, arrowTip);

  return grp;
}

export function buildTeannasChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const royalGreenMat = new THREE.MeshStandardMaterial({
    color: 0x166534,
    roughness: 0.48,
    metalness: 0.14,
    side: THREE.DoubleSide,
  });
  const capeGreenMat = new THREE.MeshStandardMaterial({
    color: 0x065f46,
    roughness: 0.56,
    side: THREE.DoubleSide,
  });
  const whiteSilkMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    side: THREE.DoubleSide,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xd9b362,
    roughness: 0.28,
    metalness: 0.72,
  });
  const bronzeMat = new THREE.MeshStandardMaterial({
    color: 0x7c6244,
    roughness: 0.45,
    metalness: 0.45,
  });
  const antlerMat = new THREE.MeshStandardMaterial({
    color: 0x6b4f32,
    roughness: 0.65,
  });
  const silverHairMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.4,
    metalness: 0.1,
  });
  const wingMat = new THREE.MeshBasicMaterial({
    color: 0x6ee7b7,
    transparent: true,
    opacity: 0.56,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const gemGlowMat = new THREE.MeshBasicMaterial({
    color: 0x34d399,
    transparent: true,
    opacity: 0.94,
  });
  const starGlowMat = new THREE.MeshBasicMaterial({
    color: 0xa7f3d0,
    transparent: true,
    opacity: 0.92,
  });

  // 1. Pelvis & Layered Royal Split Skirt
  const hipInner = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.2, 14), whiteSilkMat);
  hipInner.position.y = 0.04;
  const whiteSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.36, 0.48, 16, 1, true), whiteSilkMat);
  whiteSkirt.position.y = -0.15;
  const greenOverskirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.41, 0.52, 16, 1, true, 0.5, Math.PI * 1.5),
    royalGreenMat
  );
  greenOverskirt.rotation.y = Math.PI * 0.22;
  greenOverskirt.position.y = -0.14;
  const belt = new THREE.Mesh(new THREE.TorusGeometry(0.205, 0.024, 6, 18), goldMat);
  belt.rotation.x = Math.PI / 2;
  belt.position.y = 0.1;
  const beltGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), gemGlowMat);
  beltGem.position.set(0, 0.09, 0.22);
  pelvis.add(hipInner, whiteSkirt, greenOverskirt, belt, beltGem);

  // 2. Torso: Royal Emerald Armor Bodice, Shoulder Pauldrons & Flowing Queen Cape
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.34, 16), royalGreenMat);
  bodice.position.y = 0.17;
  const whitePanel = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.26, 0.04), whiteSilkMat);
  whitePanel.position.set(0, 0.16, 0.175);
  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.038, 0), gemGlowMat);
  chestGem.position.set(0, 0.26, 0.195);
  torso.add(bodice, whitePanel, chestGem);

  for (const side of [-1, 1] as const) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.115, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.55), goldMat);
    pauldron.position.set(side * 0.22, 0.31, 0);
    pauldron.rotation.z = side * -0.4;
    torso.add(pauldron);

    const capeGrp = new THREE.Group();
    capeGrp.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    capeGrp.position.set(side * 0.16, 0.32, -0.14);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.028), capeGreenMat);
    flap.position.set(side * 0.06, -0.34, -0.06);
    flap.rotation.set(0.18, side * 0.16, side * -0.16);
    capeGrp.add(flap);
    torso.add(capeGrp);
    if (side === -1) joints.cloakL = capeGrp;
    else joints.cloakR = capeGrp;
  }

  // Translucent Iridescent Spirit Queen Wings
  for (const side of [-1, 1] as const) {
    const wingGrp = new THREE.Group();
    wingGrp.name = side === -1 ? 'chibi_wingL' : 'chibi_wingR';
    wingGrp.position.set(side * 0.14, 0.28, -0.18);
    const upperWingShape = new THREE.Shape();
    upperWingShape.moveTo(0, 0);
    upperWingShape.quadraticCurveTo(0.45, 0.48, 0.78, 0.42);
    upperWingShape.quadraticCurveTo(0.65, 0.05, 0.26, -0.08);
    upperWingShape.lineTo(0, 0);
    const upperGeo = new THREE.ShapeGeometry(upperWingShape);
    const upperWing = new THREE.Mesh(upperGeo, wingMat);
    upperWing.scale.x = side;
    upperWing.rotation.y = side * -0.35;

    const lowerWing = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.48, 6), wingMat);
    lowerWing.scale.set(0.8, 1.0, 0.08);
    lowerWing.position.set(side * 0.32, -0.18, -0.08);
    lowerWing.rotation.set(0.1, side * -0.25, side * -1.05);
    wingGrp.add(upperWing, lowerWing);
    torso.add(wingGrp);
    if (side === -1) joints.wingL = wingGrp;
    else joints.wingR = wingGrp;
  }

  // 3. Sculpted Head, Elf Ears, Silver Hair, Royal Crown & Ancient Antlers
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, silverHairMat, 1.08, starGlowMat);
  addStandardAnimeBangs(headGroup, silverHairMat, starGlowMat);

  for (const side of [-1, 1] as const) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.055, 0.24, 5), mats.skin);
    ear.scale.set(0.68, 1.0, 0.42);
    ear.position.set(side * 0.38, 0.08, 0.02);
    ear.rotation.set(0.18, side * 0.24, side * -1.18);
    headGroup.add(ear);

    // Ancient deer antlers with floral accents
    const antler = new THREE.Group();
    antler.position.set(side * 0.18, 0.42, 0.04);
    antler.rotation.set(0.1, side * 0.2, side * -0.38);
    const main = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.026, 0.34, 6), antlerMat);
    main.position.y = 0.16;
    const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.018, 0.18, 5), antlerMat);
    branch.position.set(side * 0.07, 0.2, 0.02);
    branch.rotation.z = side * -0.68;
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.046, 8, 8), whiteSilkMat);
    flower.position.set(side * 0.02, 0.02, 0.05);
    antler.add(main, branch, flower);
    headGroup.add(antler);
  }

  const tiara = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.016, 6, 22, Math.PI), goldMat);
  tiara.rotation.x = Math.PI / 2 + 0.14;
  tiara.position.set(0, 0.31, 0.06);
  const tiaraGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), gemGlowMat);
  tiaraGem.position.set(0, 0.33, 0.36);
  headGroup.add(tiara, tiaraGem);

  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.26, -0.26);
  for (const [ox, len] of [
    [-0.18, 0.66],
    [0, 0.74],
    [0.18, 0.66],
  ]) {
    const lock = createCurvedHairSpike(0.135, len, 0.075, ox * 0.22, -0.16, silverHairMat);
    lock.position.set(ox, -0.06, -0.02);
    lock.rotation.set(Math.PI - 0.12, 0, ox * 0.28);
    hairTail.add(lock);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // 4. Slender Arms, Bracers & Cung Thần (Left Hand)
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 8), mats.skin));
    armGrp.add(createSculptedLimbSegment(0.058, 0.048, 0.22, whiteSilkMat));
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.048, 0.14, 10), bronzeMat);
    bracer.position.y = -0.12;
    const hand = createSculptedHand(mats.skin, goldMat, side, false);
    hand.position.y = -0.2;
    fGrp.add(bracer, hand);

    if (side === -1) {
      const bow = createTeannasDivineBow(antlerMat, goldMat, gemGlowMat, starGlowMat);
      bow.position.set(-0.04, 0.02, 0.16);
      bow.rotation.set(0.08, -0.18, 0.06);
      hand.add(bow);
    }
  }

  // 5. Legs & Tall Bronze-Emerald Queen Boots
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), mats.skin));
    legGrp.add(createSculptedLimbSegment(0.07, 0.058, 0.25, mats.skin));
    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 8), bronzeMat));
    const boot = createSculptedChibiBoot(bronzeMat, royalGreenMat, goldMat, 0.22);
    boot.position.y = -0.025;
    shinGrp.add(boot);
  }

  // 6. Sibling Attachments: Orbiting Starlight Aura & Sacred World-Tree Rune Circle
  if (pelvis.parent) {
    const auraPivot = new THREE.Group();
    auraPivot.name = 'teannas_aura_ring';
    auraPivot.position.y = 0.88;
    const arcPts = [
      new THREE.Vector3(-0.76, -0.1, 0.24),
      new THREE.Vector3(0.08, 0.1, 0.8),
      new THREE.Vector3(0.78, 0.2, 0.28),
      new THREE.Vector3(0.56, 0.3, -0.58),
      new THREE.Vector3(-0.34, 0.12, -0.7),
      new THREE.Vector3(-0.78, -0.02, 0.18),
    ];
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(new THREE.CatmullRomCurve3(arcPts, true), 34, 0.028, 8, true),
      starGlowMat
    );
    auraPivot.add(ribbon);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), i % 2 === 0 ? gemGlowMat : goldMat);
      star.position.set(Math.cos(a) * 0.78, Math.sin(a * 2) * 0.18, Math.sin(a) * 0.78);
      auraPivot.add(star);
    }
    pelvis.parent.add(auraPivot);

    const runeTex = createTeannasForestRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.94, 1.94),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0x34d399,
        transparent: true,
        opacity: runeTex ? 0.82 : 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'teannas_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

// === 30. TIÊN QUÂN (CELESTIAL SOVEREIGN) ===
function createTienQuanCelestialRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 20, cx, cy, 124);
  grad.addColorStop(0, 'rgba(253, 224, 71, 0.28)');
  grad.addColorStop(0.55, 'rgba(56, 189, 248, 0.16)');
  grad.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(217, 179, 98, 0.94)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();

  // Sun-Moon Yin-Yang celestial geometry rays
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
    ctx.lineTo(cx + Math.cos(a) * 105, cy + Math.sin(a) * 105);
    ctx.stroke();
  }

  // Inner compass octagon
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.72)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const x = cx + Math.cos(a) * 62;
    const y = cy + Math.sin(a) * 62;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createCelestialSword(
  name: string,
  bladeMat: THREE.Material,
  glowMat: THREE.Material,
  goldMat: THREE.Material,
  gripMat: THREE.Material,
  scale = 1
): THREE.Group {
  const grp = new THREE.Group();
  grp.name = name;

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), goldMat);
  pommel.position.y = -0.14;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 0.2, 8), gripMat);
  grip.position.y = -0.02;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.042, 0.068), goldMat);
  guard.position.y = 0.095;
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.04, 0), glowMat);
  guardGem.position.set(0, 0.1, 0.042);

  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.92, 0.022), bladeMat);
  blade.position.y = 0.57;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.062, 0.22, 4), bladeMat);
  tip.scale.set(1.0, 1.0, 0.35);
  tip.rotation.y = Math.PI / 4;
  tip.position.y = 1.12;

  const aura = new THREE.Mesh(new THREE.BoxGeometry(0.125, 0.98, 0.012), glowMat);
  aura.position.y = 0.6;

  grp.add(pommel, grip, guard, guardGem, blade, tip, aura);
  grp.scale.setScalar(scale);
  return grp;
}

export function buildTienQuanChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const whiteRobeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.44,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd9b362,
    roughness: 0.24,
    metalness: 0.78,
  });
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x0f766e,
    emissiveIntensity: 0.35,
    roughness: 0.22,
    metalness: 0.2,
  });
  const sashGreenMat = new THREE.MeshStandardMaterial({
    color: 0x4d7c74,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const leatherDarkMat = new THREE.MeshStandardMaterial({
    color: 0x4b3621,
    roughness: 0.56,
    metalness: 0.14,
  });
  const hairBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.12,
  });
  const cyanBladeMat = new THREE.MeshStandardMaterial({
    color: 0x67e8f9,
    emissive: 0x0284c7,
    emissiveIntensity: 0.6,
    roughness: 0.15,
    metalness: 0.65,
  });
  const cyanGlowMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.55,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const goldBladeMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xd97706,
    emissiveIntensity: 0.62,
    roughness: 0.16,
    metalness: 0.72,
  });
  const goldGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
    transparent: true,
    opacity: 0.58,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const guardianGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.76,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  // 1. Pelvis: Layered Sovereign White-Gold Robe Skirt, Jade Waist Sash & Pendant
  const hipInner = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.22, 0.2, 14), whiteRobeMat);
  hipInner.position.y = 0.04;
  const robeSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.21, 0.42, 0.58, 18, 1, true, 0.45, Math.PI * 1.68),
    whiteRobeMat
  );
  robeSkirt.rotation.y = Math.PI * 0.16;
  robeSkirt.position.y = -0.18;
  const skirtTrim = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.018, 6, 24, Math.PI * 1.68), goldTrimMat);
  skirtTrim.rotation.x = Math.PI / 2;
  skirtTrim.rotation.z = Math.PI * 0.16;
  skirtTrim.position.y = -0.46;

  const frontTabard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.56, 0.032), whiteRobeMat);
  frontTabard.position.set(0, -0.19, 0.215);
  const frontTabardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.032, 0.04), goldTrimMat);
  frontTabardTrim.position.set(0, -0.46, 0.215);

  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.085, 18), sashGreenMat);
  belt.position.y = 0.1;
  const beltGold = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 6, 18), goldTrimMat);
  beltGold.rotation.x = Math.PI / 2;
  beltGold.position.y = 0.1;
  const jadeDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.025, 12), jadeMat);
  jadeDisc.rotation.x = Math.PI / 2;
  jadeDisc.position.set(0, 0.09, 0.23);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.034, 0.16, 8), goldTrimMat);
  tassel.rotation.x = Math.PI;
  tassel.position.set(0, -0.06, 0.235);
  pelvis.add(hipInner, robeSkirt, skirtTrim, frontTabard, frontTabardTrim, belt, beltGold, jadeDisc, tassel);

  // 2. Torso: Regal Cross-Collar White Hanfu, Golden Pauldrons & Wide Flowing Celestial Sleeves
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.185, 0.36, 16), whiteRobeMat);
  chest.position.y = 0.18;
  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.03), goldTrimMat);
  lapelL.position.set(-0.04, 0.2, 0.19);
  lapelL.rotation.z = -0.38;
  const lapelR = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.34, 0.03), goldTrimMat);
  lapelR.position.set(0.04, 0.2, 0.195);
  lapelR.rotation.z = 0.38;
  torso.add(chest, lapelL, lapelR);

  for (const side of [-1, 1] as const) {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.135, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.56),
      goldTrimMat
    );
    pauldron.position.set(side * 0.235, 0.32, 0);
    pauldron.rotation.z = side * -0.36;
    const pauldronRidge = new THREE.Mesh(new THREE.TorusGeometry(0.128, 0.014, 6, 16), whiteRobeMat);
    pauldronRidge.rotation.x = Math.PI / 2;
    pauldronRidge.position.set(side * 0.235, 0.3, 0);
    torso.add(pauldron, pauldronRidge);

    // Flowing sovereign robe mantle ribbons behind shoulders
    const capeGrp = new THREE.Group();
    capeGrp.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    capeGrp.position.set(side * 0.16, 0.32, -0.14);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.72, 0.028), whiteRobeMat);
    flap.position.set(side * 0.06, -0.34, -0.06);
    flap.rotation.set(0.16, side * 0.14, side * -0.16);
    const flapTrim = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.032), goldTrimMat);
    flapTrim.position.set(side * 0.06, -0.69, -0.12);
    flapTrim.rotation.set(0.16, side * 0.14, side * -0.16);
    capeGrp.add(flap, flapTrim);
    torso.add(capeGrp);
    if (side === -1) joints.cloakL = capeGrp;
    else joints.cloakR = capeGrp;
  }

  // 3. Sculpted Head, Long Flowing Black Hair & Vương miện Thiên Đạo Crown
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, hairBlackMat, 1.07, hairBlackMat);
  addStandardAnimeBangs(headGroup, hairBlackMat, hairBlackMat);

  // Sovereign topknot & golden crown + horizontal hairpin
  const bun = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.105, 0.14, 12), hairBlackMat);
  bun.position.set(0, 0.48, -0.04);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.115, 0.13, 0.19, 8, 1, false), whiteRobeMat);
  crown.position.set(0, 0.56, -0.04);
  const crownRim = new THREE.Mesh(new THREE.TorusGeometry(0.126, 0.018, 6, 16), goldTrimMat);
  crownRim.rotation.x = Math.PI / 2;
  crownRim.position.set(0, 0.5, -0.04);
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.034, 0), jadeMat);
  crownGem.position.set(0, 0.54, 0.09);
  const hairpin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.48, 6), goldTrimMat);
  hairpin.rotation.z = Math.PI / 2;
  hairpin.position.set(0, 0.52, -0.04);
  headGroup.add(bun, crown, crownRim, crownGem, hairpin);

  // Long flowing immortal hair curtain
  const hairTail = new THREE.Group();
  hairTail.name = 'chibi_hairTail';
  hairTail.position.set(0, 0.24, -0.26);
  for (const [ox, len] of [
    [-0.19, 0.7],
    [0, 0.82],
    [0.19, 0.7],
  ]) {
    const lock = createCurvedHairSpike(0.145, len, 0.08, ox * 0.22, -0.18, hairBlackMat);
    lock.position.set(ox, -0.06, -0.02);
    lock.rotation.set(Math.PI - 0.12, 0, ox * 0.24);
    hairTail.add(lock);
  }
  headGroup.add(hairTail);
  joints.hairTail = hairTail;

  // 4. Arms, Dark Leather Bracers & Twin Celestial Swords
  // Right hand: Bích Nguyệt Kiếm (Cyan-Jade) | Left hand: Hải Nhật Kiếm (Golden-Flame)
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.062, 10, 8), whiteRobeMat));
    armGrp.add(createSculptedLimbSegment(0.072, 0.085, 0.22, whiteRobeMat));
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.052, 0.16, 10), leatherDarkMat);
    bracer.position.y = -0.12;
    const bracerTrim = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.012, 6, 12), goldTrimMat);
    bracerTrim.rotation.x = Math.PI / 2;
    bracerTrim.position.y = -0.05;
    const hand = createSculptedHand(mats.skin, leatherDarkMat, side, false);
    hand.position.y = -0.2;
    fGrp.add(bracer, bracerTrim, hand);

    if (side === 1) {
      const bichNguyet = createCelestialSword(
        'tienquan_bich_nguyet_sword',
        cyanBladeMat,
        cyanGlowMat,
        goldTrimMat,
        leatherDarkMat,
        0.92
      );
      bichNguyet.position.set(0.02, -0.02, 0.1);
      bichNguyet.rotation.set(1.18, 0.1, -0.24);
      hand.add(bichNguyet);
    } else {
      const haiNhat = createCelestialSword(
        'tienquan_hai_nhat_sword',
        goldBladeMat,
        goldGlowMat,
        goldTrimMat,
        leatherDarkMat,
        0.92
      );
      haiNhat.position.set(-0.02, -0.02, 0.1);
      haiNhat.rotation.set(1.18, -0.1, 0.24);
      hand.add(haiNhat);
    }
  }

  // 5. Legs & Tall Bronze-Gold Sovereign Boots
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.072, 10, 8), whiteRobeMat));
    legGrp.add(createSculptedLimbSegment(0.072, 0.06, 0.25, whiteRobeMat));
    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), leatherDarkMat));
    const boot = createSculptedChibiBoot(leatherDarkMat, goldTrimMat, jadeMat, 0.22);
    boot.position.y = -0.025;
    shinGrp.add(boot);
  }

  // 6. Sibling Attachments: 3 Orbiting Golden Kiếm Tiên Hộ Thể & Celestial Rune Ring
  if (pelvis.parent) {
    const guardianPivot = new THREE.Group();
    guardianPivot.name = 'tienquan_guardian_pivot';
    guardianPivot.position.y = 1.08;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const gSword = createCelestialSword(
        `tienquan_guardian_sword_${i}`,
        goldBladeMat,
        guardianGlowMat,
        goldTrimMat,
        goldTrimMat,
        0.62
      );
      gSword.position.set(Math.cos(a) * 0.84, Math.sin(i * 1.6) * 0.14, Math.sin(a) * 0.84);
      gSword.rotation.set(0.18, -a, 0.08);
      guardianPivot.add(gSword);
    }
    pelvis.parent.add(guardianPivot);

    const runeTex = createTienQuanCelestialRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.04, 2.04),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0xfbbf24,
        transparent: true,
        opacity: runeTex ? 0.84 : 0.4,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'tienquan_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

// === 31. ĐẠI TRÚC (CELESTIAL SHAOLIN MONK) ===
function createDaiTrucLotusMandalaTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  ctx.clearRect(0, 0, size, size);

  const grad = ctx.createRadialGradient(cx, cy, 18, cx, cy, 124);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
  grad.addColorStop(0.58, 'rgba(245, 158, 11, 0.18)');
  grad.addColorStop(1, 'rgba(120, 53, 15, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.94)';
  ctx.lineWidth = 3.2;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(217, 119, 6, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 88, 0, Math.PI * 2);
  ctx.stroke();

  // 8 sacred golden lotus petals
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.82)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(0, -34);
    ctx.quadraticCurveTo(22, -62, 0, -92);
    ctx.quadraticCurveTo(-22, -62, 0, -34);
    ctx.stroke();
    ctx.restore();
  }

  ctx.strokeStyle = 'rgba(254, 249, 195, 0.86)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, 32, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDaiTrucBrassCymbal(brassMat: THREE.Material, goldGlowMat: THREE.Material): THREE.Group {
  const grp = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.24, 0.036, 18), brassMat);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.088, 12, 8, 0, Math.PI * 2, 0, Math.PI * 0.5), brassMat);
  dome.position.y = 0.012;
  const knob = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.008, 6, 10), goldGlowMat);
  knob.position.y = 0.095;
  const aura = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.014, 6, 20), goldGlowMat);
  aura.rotation.x = Math.PI / 2;
  grp.add(disc, dome, knob, aura);
  return grp;
}

export function buildDaiTrucChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const saffronRobeMat = new THREE.MeshStandardMaterial({
    color: 0xeab308,
    roughness: 0.52,
    metalness: 0.06,
    side: THREE.DoubleSide,
  });
  const amberTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.45,
    metalness: 0.16,
    side: THREE.DoubleSide,
  });
  const brownPantMat = new THREE.MeshStandardMaterial({
    color: 0x452c1e,
    roughness: 0.68,
    side: THREE.DoubleSide,
  });
  const whiteWrapMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.62,
  });
  const beadWoodMat = new THREE.MeshStandardMaterial({
    color: 0x5c3218,
    roughness: 0.46,
    metalness: 0.14,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd9b362,
    emissive: 0x92400e,
    emissiveIntensity: 0.25,
    roughness: 0.22,
    metalness: 0.85,
  });
  const goldGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const dotGoldMat = new THREE.MeshBasicMaterial({
    color: 0xfbbf24,
  });

  // 1. Pelvis: Wide Shaolin Robe Skirt Panels & Dark Brown Waist Sash
  const hipInner = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 0.2, 14), brownPantMat);
  hipInner.position.y = 0.04;
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.23, 0.11, 16), brownPantMat);
  sash.position.y = 0.1;
  const robeSkirt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.215, 0.4, 0.52, 16, 1, true, 0.42, Math.PI * 1.62),
    saffronRobeMat
  );
  robeSkirt.rotation.y = Math.PI * 0.2;
  robeSkirt.position.y = -0.16;
  const frontPanel = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.5, 0.032), amberTrimMat);
  frontPanel.position.set(0, -0.17, 0.22);
  const sashKnot = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.036), brownPantMat);
  sashKnot.position.set(0.08, -0.05, 0.24);
  sashKnot.rotation.z = -0.22;
  pelvis.add(hipInner, sash, robeSkirt, frontPanel, sashKnot);

  // 2. Torso: Muscular Bare Right Chest + Asymmetric Saffron Robe over Left Shoulder + Bodhi Prayer Beads
  const bareTorso = new THREE.Mesh(new THREE.CylinderGeometry(0.225, 0.195, 0.38, 16), mats.skin);
  bareTorso.position.y = 0.19;
  const leftRobeDrape = new THREE.Mesh(new THREE.CylinderGeometry(0.238, 0.212, 0.36, 14, 1, false, Math.PI * 0.45, Math.PI * 1.1), saffronRobeMat);
  leftRobeDrape.position.y = 0.19;
  const underWrap = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.38, 0.05), whiteWrapMat);
  underWrap.position.set(0.0, 0.2, 0.21);
  underWrap.rotation.z = 0.58;
  const shoulderCloth = new THREE.Mesh(new THREE.SphereGeometry(0.135, 10, 8), saffronRobeMat);
  shoulderCloth.position.set(-0.22, 0.32, 0);
  shoulderCloth.scale.set(1.0, 0.65, 1.1);
  torso.add(bareTorso, leftRobeDrape, underWrap, shoulderCloth);

  // Giant dark wooden Tràng Hạt Bồ Đề necklace draped diagonally across chest
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2;
    const bead = new THREE.Mesh(new THREE.SphereGeometry(0.034, 8, 8), beadWoodMat);
    bead.position.set(Math.sin(a) * 0.18, 0.22 + Math.cos(a) * 0.16, 0.185 + Math.cos(a * 0.5) * 0.04);
    torso.add(bead);
  }

  // Flowing side robe flaps (animated by cloak joints)
  for (const side of [-1, 1] as const) {
    const capeGrp = new THREE.Group();
    capeGrp.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    capeGrp.position.set(side * 0.19, 0.12, -0.06);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.58, 0.028), saffronRobeMat);
    flap.position.set(side * 0.08, -0.28, -0.05);
    flap.rotation.set(0.14, side * 0.18, side * -0.26);
    capeGrp.add(flap);
    torso.add(capeGrp);
    if (side === -1) joints.cloakL = capeGrp;
    else joints.cloakR = capeGrp;
  }

  // 3. Sculpted Shaved Head with 6 Golden Ordination Dots (Lục Giới Điểm)
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  const scalp = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 18, 16, 0, Math.PI * 2, 0, Math.PI * 0.62),
    mats.skin
  );
  scalp.position.y = 0.08;
  headGroup.add(scalp);

  for (let row = 0; row < 2; row++) {
    for (let col = 0; col < 3; col++) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 6), dotGoldMat);
      dot.position.set(
        (row === 0 ? -0.055 : 0.055),
        0.34 + col * 0.042,
        0.245 - col * 0.045
      );
      headGroup.add(dot);
    }
  }

  // 4. Muscular Arms, Bronze-Gold Bracers, Left Wrist Prayer Beads & Right Glowing Palm Mantra Ring
  for (const [side, armGrp, fGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), side === -1 ? saffronRobeMat : mats.skin));
    armGrp.add(createSculptedLimbSegment(0.075, 0.064, 0.22, side === -1 ? saffronRobeMat : mats.skin));
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.16, 10), brassMat);
    bracer.position.y = -0.12;
    const hand = createSculptedHand(mats.skin, brassMat, side, false);
    hand.position.y = -0.2;
    fGrp.add(bracer, hand);

    if (side === 1) {
      // Glowing golden Sanskrit palm mantra ring (Chưởng Lực Phật Quang)
      const palmRing = new THREE.Group();
      palmRing.name = 'daitruc_palm_ring';
      palmRing.position.set(0.06, -0.02, 0.18);
      const outer = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.018, 6, 24), goldGlowMat);
      const inner = new THREE.Mesh(new THREE.CircleGeometry(0.11, 16), goldGlowMat);
      palmRing.add(outer, inner);
      hand.add(palmRing);
    } else {
      // Wrist prayer beads hanging on left forearm
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const bead = new THREE.Mesh(new THREE.SphereGeometry(0.025, 6, 6), beadWoodMat);
        bead.position.set(Math.cos(a) * 0.085, -0.08 + Math.sin(a) * 0.085, 0.02);
        hand.add(bead);
      }
    }
  }

  // 5. Sturdy Legs, Wide Dark Trousers, White Shaolin Leg Wraps & Monk Slippers
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.088, 10, 8), brownPantMat));
    legGrp.add(createSculptedLimbSegment(0.092, 0.076, 0.25, brownPantMat));
    shinGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), whiteWrapMat));
    const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.056, 0.2, 10), whiteWrapMat);
    wrap.position.y = -0.09;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.011, 6, 12), brownPantMat);
    strap.rotation.x = Math.PI / 2;
    strap.position.y = -0.06;
    const boot = createSculptedChibiBoot(brownPantMat, whiteWrapMat, brassMat, 0.14);
    boot.position.y = -0.055;
    shinGrp.add(wrap, strap, boot);
  }

  // 6. Sibling Attachments: Orbiting Golden Brass Trập Chầu Cymbals & Sacred Lotus Mandala Circle
  if (pelvis.parent) {
    const cymbalsPivot = new THREE.Group();
    cymbalsPivot.name = 'daitruc_cymbals_pivot';
    cymbalsPivot.position.y = 0.96;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const cymbal = createDaiTrucBrassCymbal(brassMat, goldGlowMat);
      cymbal.position.set(Math.cos(a) * 0.88, Math.sin(i * 1.8) * 0.16, Math.sin(a) * 0.88);
      cymbal.rotation.set(0.65, -a, 0.4);
      cymbalsPivot.add(cymbal);
    }
    pelvis.parent.add(cymbalsPivot);

    const runeTex = createDaiTrucLotusMandalaTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.04, 2.04),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0xfbbf24,
        transparent: true,
        opacity: runeTex ? 0.86 : 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'daitruc_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

function createDaiTienScrollTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.fillStyle = '#f6eccd';
  ctx.fillRect(0, 0, 256, 128);
  ctx.strokeStyle = '#c8a14d';
  ctx.lineWidth = 6;
  ctx.strokeRect(4, 4, 248, 120);

  // Ancient vertical calligraphy glyph strokes
  ctx.strokeStyle = '#292018';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  const cols = [40, 82, 128, 174, 214];
  for (let i = 0; i < cols.length; i++) {
    const x = cols[i];
    ctx.beginPath();
    ctx.moveTo(x - 10, 24);
    ctx.lineTo(x + 10, 26);
    ctx.moveTo(x, 20);
    ctx.lineTo(x, 56 + (i % 2) * 14);
    ctx.moveTo(x - 12, 42);
    ctx.lineTo(x + 11, 40);
    ctx.stroke();

    ctx.beginPath();
    ctx.strokeStyle = i % 2 === 0 ? '#a16207' : '#292018';
    ctx.moveTo(x - 9, 76);
    ctx.lineTo(x + 9, 76);
    ctx.lineTo(x - 4, 102);
    ctx.stroke();
    ctx.strokeStyle = '#292018';
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDaiTienRuneCircleTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 120);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.28)');
  grad.addColorStop(0.62, 'rgba(20, 184, 166, 0.24)');
  grad.addColorStop(1, 'rgba(13, 148, 136, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 106, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(45, 212, 191, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 80, 0, Math.PI * 2);
  ctx.stroke();

  // 8 calligraphic spokes
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
    ctx.lineTo(cx + Math.cos(a) * 102, cy + Math.sin(a) * 102);
    ctx.stroke();
  }

  // Stylized jade-gold center emblem
  ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy, 34, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy - 17, 17, -Math.PI / 2, Math.PI / 2);
  ctx.arc(cx, cy + 17, 17, -Math.PI / 2, Math.PI / 2, true);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDaiTienCalligraphyBrush(jadeMat: THREE.Material, goldMat: THREE.Material): THREE.Group {
  const grp = new THREE.Group();
  grp.name = 'daitien_brush_pivot';

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.019, 0.62, 10), jadeMat);
  shaft.position.y = 0.06;
  const collarTop = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 10), goldMat);
  collarTop.position.y = 0.36;
  const tassel = new THREE.Mesh(
    new THREE.ConeGeometry(0.024, 0.14, 8),
    new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.62 })
  );
  tassel.position.set(0, 0.44, 0);
  tassel.rotation.z = Math.PI;

  const ferrule = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.017, 0.055, 10), goldMat);
  ferrule.position.y = -0.25;
  const bristles = new THREE.Mesh(
    new THREE.ConeGeometry(0.028, 0.17, 10),
    new THREE.MeshStandardMaterial({
      color: 0x18181b,
      emissive: 0xd97706,
      emissiveIntensity: 0.35,
      roughness: 0.45,
    })
  );
  bristles.position.y = -0.36;
  bristles.rotation.x = Math.PI;

  const tipGlow = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 8, 8),
    new THREE.MeshBasicMaterial({ color: 0xfde047 })
  );
  tipGlow.position.y = -0.44;

  grp.add(shaft, collarTop, tassel, ferrule, bristles, tipGlow);
  return grp;
}

export function buildDaiTienChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const ivoryRobeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.56,
    metalness: 0.06,
  });
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.34,
    metalness: 0.22,
  });
  const jadeLightMat = new THREE.MeshStandardMaterial({
    color: 0x2dd4bf,
    emissive: 0x0d9488,
    emissiveIntensity: 0.38,
    roughness: 0.25,
    metalness: 0.2,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd9b362,
    roughness: 0.28,
    metalness: 0.68,
  });
  const goldGlowMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const inkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.38,
    metalness: 0.45,
  });
  const silverHairMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.44,
    metalness: 0.14,
  });
  const darkBootMat = new THREE.MeshStandardMaterial({
    color: 0x3b2f26,
    roughness: 0.72,
    metalness: 0.08,
  });

  // 1. Torso: White & Gold Imperial Celestial Scholar Robe with Jade Inner Trim
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 12), ivoryRobeMat);
  chest.position.y = 0.22;
  torso.add(chest);

  const collarCrossL = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.04), goldTrimMat);
  collarCrossL.position.set(-0.07, 0.26, 0.16);
  collarCrossL.rotation.z = -0.45;
  const collarCrossR = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.36, 0.04), jadeMat);
  collarCrossR.position.set(0.07, 0.26, 0.155);
  collarCrossR.rotation.z = 0.45;
  torso.add(collarCrossL, collarCrossR);

  // Sculpted gold-edged imperial pauldrons
  for (const side of [-1, 1] as const) {
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.62), ivoryRobeMat);
    pauldron.scale.set(1.18, 0.65, 1.0);
    pauldron.position.set(side * 0.23, 0.36, 0);
    pauldron.rotation.z = side * -0.42;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.115, 0.014, 6, 16), goldTrimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(side * 0.23, 0.34, 0);
    rim.rotation.z = side * -0.42;
    torso.add(pauldron, rim);
  }

  // Wide jade sash belt + front embroidered tabard + hanging jade medallion tassel
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.205, 0.225, 0.11, 14), jadeMat);
  belt.position.y = 0.06;
  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), jadeLightMat);
  beltBuckle.position.set(0, 0.06, 0.22);
  const beltGold = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.014, 6, 20), goldTrimMat);
  beltGold.rotation.x = Math.PI / 2;
  beltGold.position.y = 0.095;
  pelvis.add(belt, beltBuckle, beltGold);

  const frontTabard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.025), ivoryRobeMat);
  frontTabard.position.set(0, -0.26, 0.17);
  const tabardTrim = new THREE.Mesh(new THREE.BoxGeometry(0.175, 0.04, 0.03), goldTrimMat);
  tabardTrim.position.set(0, -0.52, 0.175);
  const jadeDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.02, 14), jadeLightMat);
  jadeDisc.rotation.x = Math.PI / 2;
  jadeDisc.position.set(0, -0.14, 0.21);
  const tassel = new THREE.Mesh(new THREE.ConeGeometry(0.026, 0.14, 8), goldTrimMat);
  tassel.position.set(0, -0.25, 0.21);
  tassel.rotation.z = Math.PI;
  pelvis.add(frontTabard, tabardTrim, jadeDisc, tassel);

  // Flowing side robe flaps (animated via joints.cloakL / cloakR)
  const robeSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.36, 0.56, 12, 1, true), ivoryRobeMat);
  robeSkirt.position.y = -0.25;
  pelvis.add(robeSkirt);

  const cloakL = new THREE.Group();
  cloakL.position.set(-0.2, 0.02, -0.02);
  const flapL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 0.045), ivoryRobeMat);
  flapL.position.set(-0.08, -0.24, 0);
  flapL.rotation.z = -0.18;
  const trimL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.54, 0.05), goldTrimMat);
  trimL.position.set(-0.18, -0.24, 0);
  trimL.rotation.z = -0.18;
  cloakL.add(flapL, trimL);
  pelvis.add(cloakL);
  joints.cloakL = cloakL;

  const cloakR = new THREE.Group();
  cloakR.position.set(0.2, 0.02, -0.02);
  const flapR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 0.045), ivoryRobeMat);
  flapR.position.set(0.08, -0.24, 0);
  flapR.rotation.z = 0.18;
  const trimR = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.54, 0.05), goldTrimMat);
  trimR.position.set(0.18, -0.24, 0);
  trimR.rotation.z = 0.18;
  cloakR.add(flapR, trimR);
  pelvis.add(cloakR);
  joints.cloakR = cloakR;

  // 2. Arms: Wide flowing scholar sleeves + Calligraphy Brush (R) + Unrolled Ancient Scroll (L)
  const buildScholarArm = (armGrp: THREE.Group, forearmGrp: THREE.Group, isRight: boolean) => {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 8), ivoryRobeMat));
    armGrp.add(createSculptedLimbSegment(0.064, 0.056, 0.2, ivoryRobeMat));
    const wideSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.3, 10, 1, true), ivoryRobeMat);
    wideSleeve.position.set(0, -0.12, -0.02);
    const sleeveCuff = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.014, 6, 16), goldTrimMat);
    sleeveCuff.rotation.x = Math.PI / 2;
    sleeveCuff.position.set(0, -0.25, -0.02);
    forearmGrp.add(wideSleeve, sleeveCuff);
    forearmGrp.add(createSculptedLimbSegment(0.048, 0.04, 0.18, mats.skin));
    const hand = createSculptedHand(mats.skin, goldTrimMat, isRight ? 1 : -1, false);
    hand.position.y = -0.2;
    forearmGrp.add(hand);

    if (isRight) {
      const brush = createDaiTienCalligraphyBrush(jadeMat, goldTrimMat);
      brush.position.set(0.04, -0.22, 0.16);
      brush.rotation.set(0.32, 0, -0.28);
      forearmGrp.add(brush);
    } else {
      // Unrolled glowing Dải Giấy Văn Tự Cổ held in left hand
      const scrollGrp = new THREE.Group();
      scrollGrp.name = 'daitien_scroll_pivot';
      scrollGrp.position.set(0.08, -0.16, 0.24);
      scrollGrp.rotation.set(-0.42, 0.28, -0.08);
      const scrollTex = createDaiTienScrollTexture();
      const paperMat = new THREE.MeshStandardMaterial({
        map: scrollTex ?? undefined,
        color: scrollTex ? 0xffffff : 0xf6eccd,
        emissive: 0xd97706,
        emissiveIntensity: 0.16,
        side: THREE.DoubleSide,
        roughness: 0.65,
      });
      const paper = new THREE.Mesh(new THREE.PlaneGeometry(0.76, 0.3), paperMat);
      for (const end of [-0.39, 0.39] as const) {
        const roller = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.34, 10), goldTrimMat);
        roller.position.set(end, 0, 0);
        scrollGrp.add(roller);
      }
      scrollGrp.add(paper);
      forearmGrp.add(scrollGrp);
    }
  };
  buildScholarArm(armL, forearmL, false);
  buildScholarArm(armR, forearmR, true);

  // 3. Sculpted Head, Silver Hair, Jade Crown (Mão ngọc Thiên Đạo) & Dignified Goatee Beard
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, silverHairMat, 1.07, ivoryRobeMat);
  addStandardAnimeBangs(headGroup, silverHairMat, ivoryRobeMat);

  // Silver goatee & mustache hint for distinguished scholar silhouette
  const beard = new THREE.Mesh(new THREE.ConeGeometry(0.048, 0.14, 8), silverHairMat);
  beard.position.set(0, -0.11, 0.245);
  beard.rotation.x = Math.PI - 0.18;
  headGroup.add(beard);
  for (const side of [-1, 1] as const) {
    const stache = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.055, 4, 6), silverHairMat);
    stache.position.set(side * 0.042, -0.025, 0.275);
    stache.rotation.z = side * -1.18;
    headGroup.add(stache);
  }

  // Topknot + Mão ngọc Thiên Đạo crown & hairpin
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.11, 12, 10), silverHairMat);
  bun.position.set(0, 0.45, -0.02);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.105, 0.085, 10), goldTrimMat);
  crown.position.set(0, 0.42, -0.02);
  const crownGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.042, 0), jadeLightMat);
  crownGem.position.set(0, 0.43, 0.11);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.42, 8), jadeLightMat);
  pin.rotation.z = Math.PI / 2;
  pin.position.set(0, 0.44, -0.02);
  headGroup.add(bun, crown, crownGem, pin);

  // Flowing long silver hair tail joint
  const hairTail = new THREE.Group();
  hairTail.position.set(0, 0.14, -0.26);
  for (let i = -2; i <= 2; i++) {
    const strand = createCurvedHairSpike(0.135, 0.56 - Math.abs(i) * 0.06, 0.075, i * 0.04, -0.18, silverHairMat);
    strand.position.set(i * 0.085, -0.08, -0.04);
    strand.rotation.set(0.24, 0, i * -0.14);
    hairTail.add(strand);
  }
  headPivot.add(hairTail);
  joints.hairTail = hairTail;

  // 4. Legs & Traditional Scholar Slippers
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(createSculptedLimbSegment(0.068, 0.056, 0.22, ivoryRobeMat));
    const boot = createSculptedChibiBoot(darkBootMat, ivoryRobeMat, goldTrimMat, 0.14);
    boot.position.y = -0.06;
    shinGrp.add(boot);
  }

  // 5. Sibling Attachments: 3 Orbiting Golden Ancient Script Seals, Floating Inkstone & Rune Circle
  if (pelvis.parent) {
    const scriptPivot = new THREE.Group();
    scriptPivot.name = 'daitien_scripts_pivot';
    scriptPivot.position.y = 1.02;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const sealGrp = new THREE.Group();
      sealGrp.name = `daitien_script_seal_${i}`;
      sealGrp.position.set(Math.cos(a) * 0.88, Math.sin(i * 1.9) * 0.16, Math.sin(a) * 0.88);
      const sealRing = new THREE.Mesh(new THREE.RingGeometry(0.11, 0.155, 16), goldGlowMat);
      const sealCore = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.068, 0),
        new THREE.MeshBasicMaterial({ color: 0x2dd4bf, transparent: true, opacity: 0.88 })
      );
      sealGrp.add(sealRing, sealCore);
      scriptPivot.add(sealGrp);
    }
    pelvis.parent.add(scriptPivot);

    // Floating Nghiên Mực Thiên Đạo inkstone companion
    const inkstonePivot = new THREE.Group();
    inkstonePivot.name = 'daitien_inkstone_pivot';
    inkstonePivot.position.set(-0.78, 0.72, 0.34);
    const slab = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.07, 12), inkStoneMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.015, 6, 16), goldTrimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.035;
    const inkPool = new THREE.Mesh(
      new THREE.CircleGeometry(0.125, 14),
      new THREE.MeshBasicMaterial({ color: 0x0f172a })
    );
    inkPool.rotation.x = -Math.PI / 2;
    inkPool.position.y = 0.038;
    inkstonePivot.add(slab, rim, inkPool);
    pelvis.parent.add(inkstonePivot);

    const runeTex = createDaiTienRuneCircleTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.12, 2.12),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0xfbbf24,
        transparent: true,
        opacity: runeTex ? 0.86 : 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'daitien_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

function createVuongLamRuneTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  ctx.clearRect(0, 0, size, size);
  const cx = size / 2;
  const cy = size / 2;

  const grad = ctx.createRadialGradient(cx, cy, 10, cx, cy, 120);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0.34)');
  grad.addColorStop(0.55, 'rgba(52, 211, 153, 0.22)');
  grad.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 120, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.9)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 104, 0, Math.PI * 2);
  ctx.stroke();

  // Hexagram Tru Tiên sword star
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.85)';
  ctx.lineWidth = 3;
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    for (let i = 0; i <= 3; i++) {
      const a = (i / 3) * Math.PI * 2 + (pass * Math.PI) / 3 - Math.PI / 2;
      const x = cx + Math.cos(a) * 86;
      const y = cy + Math.sin(a) * 86;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.stroke();
  }

  ctx.strokeStyle = 'rgba(110, 231, 183, 0.85)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 46, 0, Math.PI * 2);
  ctx.stroke();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createVuongLamSword(
  bladeMat: THREE.Material,
  goldMat: THREE.Material,
  jadeMat: THREE.Material,
  scale = 1
): THREE.Group {
  const grp = new THREE.Group();
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.22, 8), jadeMat);
  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), goldMat);
  pommel.position.y = -0.12;
  const guard = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.032, 0.048), goldMat);
  guard.position.y = 0.11;
  const guardGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), jadeMat);
  guardGem.position.set(0, 0.11, 0.026);
  const blade = new THREE.Mesh(new THREE.BoxGeometry(0.056, 0.78, 0.018), bladeMat);
  blade.position.y = 0.5;
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.18, 4), bladeMat);
  tip.scale.set(1.0, 1.0, 0.35);
  tip.position.y = 0.98;
  grp.add(grip, pommel, guard, guardGem, blade, tip);
  grp.scale.setScalar(scale);
  return grp;
}

export function buildVuongLamChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const whiteRobeMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.52,
    metalness: 0.08,
  });
  const jadeMat = new THREE.MeshStandardMaterial({
    color: 0x0f766e,
    roughness: 0.34,
    metalness: 0.24,
  });
  const celadonGourdMat = new THREE.MeshStandardMaterial({
    color: 0x99f6e4,
    emissive: 0x10b981,
    emissiveIntensity: 0.14,
    roughness: 0.28,
    metalness: 0.18,
  });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd9b362,
    roughness: 0.26,
    metalness: 0.72,
  });
  const swordBladeMat = new THREE.MeshStandardMaterial({
    color: 0xfef9c3,
    emissive: 0xfbbf24,
    emissiveIntensity: 0.58,
    roughness: 0.16,
    metalness: 0.78,
  });
  const flyingSwordMat = new THREE.MeshBasicMaterial({
    color: 0xfde047,
    transparent: true,
    opacity: 0.92,
  });
  const hairBlackMat = new THREE.MeshStandardMaterial({
    color: 0x1e242b,
    roughness: 0.48,
    metalness: 0.12,
  });
  const leatherMat = new THREE.MeshStandardMaterial({
    color: 0x453528,
    roughness: 0.68,
    metalness: 0.12,
  });
  const crimsonTasselMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    roughness: 0.58,
  });

  // 1. Torso: White-Gold Immortal Swordsman Tunic with Crossed Gold Lapel & Jade Sash
  const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.2, 0.42, 12), whiteRobeMat);
  chest.position.y = 0.22;
  torso.add(chest);

  const lapelL = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.35, 0.036), goldTrimMat);
  lapelL.position.set(-0.065, 0.25, 0.16);
  lapelL.rotation.z = -0.46;
  const lapelR = new THREE.Mesh(new THREE.BoxGeometry(0.052, 0.35, 0.036), whiteRobeMat);
  lapelR.position.set(0.065, 0.25, 0.155);
  lapelR.rotation.z = 0.46;
  torso.add(lapelL, lapelR);

  for (const side of [-1, 1] as const) {
    const pauldron = new THREE.Mesh(
      new THREE.SphereGeometry(0.115, 10, 8, 0, Math.PI * 2, 0, Math.PI * 0.6),
      whiteRobeMat
    );
    pauldron.scale.set(1.16, 0.62, 1.0);
    pauldron.position.set(side * 0.22, 0.36, 0);
    pauldron.rotation.z = side * -0.42;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.112, 0.014, 6, 14), goldTrimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(side * 0.22, 0.34, 0);
    rim.rotation.z = side * -0.42;
    torso.add(pauldron, rim);
  }

  // Jade belt + celadon wine gourd (Bình hồ lô ngọc bích) with crimson tassel
  const belt = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.215, 0.1, 14), jadeMat);
  belt.position.y = 0.06;
  const beltBuckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldTrimMat);
  beltBuckle.position.set(0, 0.06, 0.21);
  pelvis.add(belt, beltBuckle);

  const gourd = new THREE.Group();
  gourd.position.set(-0.22, -0.05, 0.14);
  gourd.rotation.z = -0.22;
  const gourdBot = new THREE.Mesh(new THREE.SphereGeometry(0.068, 10, 10), celadonGourdMat);
  gourdBot.position.y = -0.045;
  const gourdTop = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 8), celadonGourdMat);
  gourdTop.position.y = 0.045;
  const gourdBand = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.008, 6, 12), crimsonTasselMat);
  gourdBand.rotation.x = Math.PI / 2;
  gourdBand.position.y = 0.005;
  const gourdTassel = new THREE.Mesh(new THREE.ConeGeometry(0.018, 0.1, 6), crimsonTasselMat);
  gourdTassel.position.set(0.03, -0.11, 0);
  gourdTassel.rotation.z = Math.PI + 0.2;
  gourd.add(gourdBot, gourdTop, gourdBand, gourdTassel);
  pelvis.add(gourd);

  // Flowing front panel & split wind-swept coat tails
  const tabard = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.5, 0.024), whiteRobeMat);
  tabard.position.set(0, -0.23, 0.16);
  const tabardBorder = new THREE.Mesh(new THREE.BoxGeometry(0.155, 0.04, 0.028), celadonGourdMat);
  tabardBorder.position.set(0, -0.46, 0.162);
  pelvis.add(tabard, tabardBorder);

  const cloakL = new THREE.Group();
  cloakL.position.set(-0.18, 0.02, -0.04);
  const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 0.04), whiteRobeMat);
  tailL.position.set(-0.08, -0.24, -0.04);
  tailL.rotation.set(0.18, 0, -0.28);
  const tailTrimL = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.54, 0.044), goldTrimMat);
  tailTrimL.position.set(-0.18, -0.24, -0.04);
  tailTrimL.rotation.set(0.18, 0, -0.28);
  cloakL.add(tailL, tailTrimL);
  pelvis.add(cloakL);
  joints.cloakL = cloakL;

  const cloakR = new THREE.Group();
  cloakR.position.set(0.18, 0.02, -0.04);
  const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.54, 0.04), whiteRobeMat);
  tailR.position.set(0.08, -0.24, -0.04);
  tailR.rotation.set(0.18, 0, 0.28);
  const tailTrimR = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.54, 0.044), goldTrimMat);
  tailTrimR.position.set(0.18, -0.24, -0.04);
  tailTrimR.rotation.set(0.18, 0, 0.28);
  cloakR.add(tailR, tailTrimR);
  pelvis.add(cloakR);
  joints.cloakR = cloakR;

  // 2. Arms: Bracers + Golden Tiên Kiếm (Right) & Sword Seal Mudra (Left)
  const makeSwordArm = (armGrp: THREE.Group, forearmGrp: THREE.Group, isRight: boolean) => {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), whiteRobeMat));
    armGrp.add(createSculptedLimbSegment(0.056, 0.048, 0.2, whiteRobeMat));
    const sleeve = new THREE.Mesh(new THREE.ConeGeometry(0.125, 0.22, 10, 1, true), whiteRobeMat);
    sleeve.position.y = -0.06;
    const bracer = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.042, 0.14, 10), leatherMat);
    bracer.position.y = -0.11;
    const cuffGold = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.01, 6, 12), goldTrimMat);
    cuffGold.rotation.x = Math.PI / 2;
    cuffGold.position.y = -0.05;
    forearmGrp.add(sleeve, bracer, cuffGold);
    const hand = createSculptedHand(mats.skin, goldTrimMat, isRight ? 1 : -1, false);
    hand.position.y = -0.2;
    forearmGrp.add(hand);

    if (isRight) {
      const mainSword = createVuongLamSword(swordBladeMat, goldTrimMat, celadonGourdMat, 0.96);
      mainSword.name = 'vuonglam_main_sword';
      mainSword.position.set(0.04, -0.22, 0.14);
      mainSword.rotation.set(-0.78, 0.18, -0.18);
      forearmGrp.add(mainSword);
    }
  };
  makeSwordArm(armL, forearmL, false);
  makeSwordArm(armR, forearmR, true);

  // 3. Sculpted Head, High Ponytail & White Jade Crown
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, hairBlackMat, 1.07, jadeMat);
  addStandardAnimeBangs(headGroup, hairBlackMat, jadeMat);

  const topknot = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), hairBlackMat);
  topknot.position.set(0, 0.44, -0.06);
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.085, 0.09, 8), whiteRobeMat);
  crown.position.set(0, 0.43, -0.05);
  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.34, 8), goldTrimMat);
  pin.rotation.z = Math.PI / 2;
  pin.position.set(0, 0.45, -0.05);
  headGroup.add(topknot, crown, pin);

  const hairTail = new THREE.Group();
  hairTail.position.set(0, 0.36, -0.2);
  for (let i = -2; i <= 2; i++) {
    const strand = createCurvedHairSpike(0.125, 0.62 - Math.abs(i) * 0.07, 0.07, i * 0.05, -0.22, hairBlackMat);
    strand.position.set(i * 0.075, -0.08, -0.04);
    strand.rotation.set(0.32, 0, i * -0.16);
    hairTail.add(strand);
  }
  headPivot.add(hairTail);
  joints.hairTail = hairTail;

  // 4. Legs & Dark Bronze-Trimmed Immortal Boots
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(createSculptedLimbSegment(0.068, 0.054, 0.22, whiteRobeMat));
    const boot = createSculptedChibiBoot(leatherMat, celadonGourdMat, goldTrimMat, 0.145);
    boot.position.y = -0.06;
    shinGrp.add(boot);
  }

  // 5. Sibling Attachments: 3 Orbiting Golden Flying Spirit Swords & Tru Tiên Rune Ring
  if (pelvis.parent) {
    const swordsPivot = new THREE.Group();
    swordsPivot.name = 'vuonglam_flying_swords_pivot';
    swordsPivot.position.y = 0.94;
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const fs = createVuongLamSword(flyingSwordMat, goldTrimMat, celadonGourdMat, 0.68);
      fs.name = `vuonglam_flying_sword_${i}`;
      fs.position.set(Math.cos(a) * 0.88, Math.sin(i * 2.1) * 0.16, Math.sin(a) * 0.88);
      fs.rotation.set(Math.PI * 0.78, -a, 0.2);
      swordsPivot.add(fs);
    }
    pelvis.parent.add(swordsPivot);

    const runeTex = createVuongLamRuneTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.08, 2.08),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0xfde047,
        transparent: true,
        opacity: runeTex ? 0.86 : 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'vuonglam_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}

function createTayThiLotusTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.clearRect(0, 0, 256, 256);
  ctx.translate(128, 128);

  const ringGrad = ctx.createRadialGradient(0, 0, 22, 0, 0, 118);
  ringGrad.addColorStop(0, 'rgba(153, 246, 228, 0.28)');
  ringGrad.addColorStop(0.7, 'rgba(45, 212, 191, 0.14)');
  ringGrad.addColorStop(1, 'rgba(45, 212, 191, 0)');
  ctx.fillStyle = ringGrad;
  ctx.beginPath();
  ctx.arc(0, 0, 118, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(45, 212, 191, 0.85)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(0, 0, 102, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(253, 224, 71, 0.72)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 86, 0, Math.PI * 2);
  ctx.stroke();

  // 8-petal glazed lotus mandala
  for (let i = 0; i < 8; i++) {
    ctx.save();
    ctx.rotate((i / 8) * Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? 'rgba(94, 234, 212, 0.55)' : 'rgba(224, 242, 254, 0.55)';
    ctx.strokeStyle = 'rgba(217, 179, 98, 0.82)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.moveTo(0, -18);
    ctx.quadraticCurveTo(22, -48, 0, -78);
    ctx.quadraticCurveTo(-22, -48, 0, -18);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  ctx.fillStyle = 'rgba(254, 240, 138, 0.9)';
  ctx.beginPath();
  ctx.arc(0, 0, 12, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGlazedLotus(petalMat: THREE.Material, innerMat: THREE.Material, coreMat: THREE.Material, scale = 1): THREE.Group {
  const lotus = new THREE.Group();
  const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.08 * scale, 1), coreMat);
  core.position.y = 0.04 * scale;
  lotus.add(core);

  // Outer 8 aqua crystal lotus petals
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.068 * scale, 0.19 * scale, 4), petalMat);
    petal.scale.set(1, 1, 0.38);
    petal.position.set(Math.cos(a) * 0.115 * scale, 0.02 * scale, Math.sin(a) * 0.115 * scale);
    petal.rotation.set(0, -a + Math.PI / 2, -1.02);
    lotus.add(petal);
  }
  // Inner 6 luminous petals
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.25;
    const petal = new THREE.Mesh(new THREE.ConeGeometry(0.052 * scale, 0.145 * scale, 4), innerMat);
    petal.scale.set(1, 1, 0.42);
    petal.position.set(Math.cos(a) * 0.065 * scale, 0.055 * scale, Math.sin(a) * 0.065 * scale);
    petal.rotation.set(0, -a + Math.PI / 2, -0.58);
    lotus.add(petal);
  }
  return lotus;
}

export function buildTayThiChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const tealDressMat = new THREE.MeshStandardMaterial({ color: 0x4fd1c5, roughness: 0.45, metalness: 0.08 });
  const deepTealMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.48, metalness: 0.12 });
  const whiteSilkMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.52, metalness: 0.05 });
  const goldTrimMat = new THREE.MeshStandardMaterial({ color: 0xe6c16d, roughness: 0.32, metalness: 0.68 });
  const hairDarkMat = new THREE.MeshStandardMaterial({ color: 0x20222a, roughness: 0.46, metalness: 0.08 });
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0xccfbf1,
    emissive: 0x2dd4bf,
    emissiveIntensity: 0.18,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    roughness: 0.3,
  });
  const lotusPetalMat = new THREE.MeshStandardMaterial({
    color: 0x5eead4,
    emissive: 0x14b8a6,
    emissiveIntensity: 0.68,
    transparent: true,
    opacity: 0.88,
    roughness: 0.18,
    metalness: 0.2,
  });
  const lotusInnerMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x67e8f9,
    emissiveIntensity: 0.82,
    transparent: true,
    opacity: 0.92,
    roughness: 0.15,
  });
  const lotusCoreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
  const waterAuraMat = new THREE.MeshBasicMaterial({
    color: 0x67e8f9,
    transparent: true,
    opacity: 0.48,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const pearlMat = new THREE.MeshStandardMaterial({ color: 0xfef9f3, roughness: 0.18, metalness: 0.2 });

  // 1. Torso & Layered Glazed-Lotus Hanfu Dress
  const bodice = new THREE.Mesh(new THREE.CylinderGeometry(0.175, 0.2, 0.34, 14), tealDressMat);
  bodice.position.y = 0.17;
  const innerChest = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.24, 0.14), whiteSilkMat);
  innerChest.position.set(0, 0.2, 0.11);
  const collarGold = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.016, 6, 16, Math.PI * 1.15), goldTrimMat);
  collarGold.rotation.set(Math.PI / 2, 0, Math.PI * 0.92);
  collarGold.position.set(0, 0.31, 0.03);
  const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.205, 0.095, 14), deepTealMat);
  sash.position.y = 0.04;
  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.048, 0), goldTrimMat);
  buckle.position.set(0, 0.045, 0.205);
  torso.add(bodice, innerChest, collarGold, sash, buckle);

  // Layered flared aqua dress skirt + pleated white underskirt
  const underSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.42, 0.42, 16, 1, true), whiteSilkMat);
  underSkirt.position.y = -0.18;
  const outerSkirt = new THREE.Mesh(new THREE.ConeGeometry(0.39, 0.34, 16, 1, true), tealDressMat);
  outerSkirt.position.y = -0.12;
  const hemGold = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.014, 6, 20), goldTrimMat);
  hemGold.rotation.x = Math.PI / 2;
  hemGold.position.y = -0.285;
  const frontTab = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.56, 0.028), tealDressMat);
  frontTab.position.set(0, -0.26, 0.23);
  frontTab.rotation.x = -0.22;
  const frontTabTrim = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.03, 0.032), goldTrimMat);
  frontTabTrim.position.set(0, -0.52, 0.29);
  const tasselL = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.14, 8), deepTealMat);
  tasselL.position.set(-0.22, -0.14, 0.18);
  const tasselR = new THREE.Mesh(new THREE.ConeGeometry(0.024, 0.14, 8), deepTealMat);
  tasselR.position.set(0.22, -0.14, 0.18);
  const hipPearlL = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), pearlMat);
  hipPearlL.position.set(-0.18, -0.04, 0.2);
  const hipPearlR = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), pearlMat);
  hipPearlR.position.set(0.18, -0.04, 0.2);
  pelvis.add(underSkirt, outerSkirt, hemGold, frontTab, frontTabTrim, tasselL, tasselR, hipPearlL, hipPearlR);

  // Flowing translucent celestial ribbons (cloakL / cloakR)
  const cloakL = new THREE.Group();
  cloakL.position.set(-0.2, 0.14, -0.12);
  const ribL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.018), ribbonMat);
  ribL.position.set(-0.12, -0.24, -0.08);
  ribL.rotation.set(0.28, -0.35, -0.45);
  cloakL.add(ribL);
  torso.add(cloakL);
  joints.cloakL = cloakL;

  const cloakR = new THREE.Group();
  cloakR.position.set(0.2, 0.14, -0.12);
  const ribR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.68, 0.018), ribbonMat);
  ribR.position.set(0.12, -0.24, -0.08);
  ribR.rotation.set(0.28, 0.35, 0.45);
  cloakR.add(ribR);
  torso.add(cloakR);
  joints.cloakR = cloakR;

  // 2. Arms: Wide Aqua Sleeves & Floating Glazed Lotus (Hoa Lưu Ly) on Right Palm
  const makeLotusArm = (armGrp: THREE.Group, forearmGrp: THREE.Group, isRight: boolean) => {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.056, 10, 8), tealDressMat));
    armGrp.add(createSculptedLimbSegment(0.048, 0.042, 0.19, tealDressMat));
    const wideSleeve = new THREE.Mesh(new THREE.ConeGeometry(0.145, 0.24, 10, 1, true), tealDressMat);
    wideSleeve.position.y = -0.07;
    const sleeveGold = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.01, 6, 14), goldTrimMat);
    sleeveGold.rotation.x = Math.PI / 2;
    sleeveGold.position.y = -0.18;
    forearmGrp.add(wideSleeve, sleeveGold);
    const hand = createSculptedHand(mats.skin, goldTrimMat, isRight ? 1 : -1, false);
    hand.position.y = -0.19;
    forearmGrp.add(hand);

    if (isRight) {
      const lotusWeapon = createGlazedLotus(lotusPetalMat, lotusInnerMat, lotusCoreMat, 1.32);
      lotusWeapon.name = 'taythi_glazed_lotus';
      lotusWeapon.position.set(0.05, -0.14, 0.2);
      forearmGrp.add(lotusWeapon);
    }
  };
  makeLotusArm(armL, forearmL, false);
  makeLotusArm(armR, forearmR, true);

  // 3. Sculpted Head, Twin Loop Buns, Gold Crown & Crystal Lotus Hairpin
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, hairDarkMat, 1.07, lotusPetalMat);
  addStandardAnimeBangs(headGroup, hairDarkMat, goldTrimMat);

  const bunL = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.036, 8, 12), hairDarkMat);
  bunL.position.set(-0.14, 0.43, -0.04);
  bunL.rotation.set(0.2, 0, 0.45);
  const bunR = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.036, 8, 12), hairDarkMat);
  bunR.position.set(0.14, 0.43, -0.04);
  bunR.rotation.set(0.2, 0, -0.45);
  const crown = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.018, 6, 12, Math.PI), goldTrimMat);
  crown.position.set(0, 0.39, 0.06);
  const hairLotus = createGlazedLotus(lotusPetalMat, lotusInnerMat, lotusCoreMat, 0.56);
  hairLotus.position.set(0.22, 0.36, 0.06);
  hairLotus.rotation.set(0.3, 0, -0.45);
  headGroup.add(bunL, bunR, crown, hairLotus);

  const hairTail = new THREE.Group();
  hairTail.position.set(0, 0.22, -0.22);
  for (let i = -3; i <= 3; i++) {
    const strand = createCurvedHairSpike(0.125, 0.68 - Math.abs(i) * 0.055, 0.07, i * 0.04, -0.16, hairDarkMat);
    strand.position.set(i * 0.082, -0.04, -0.02);
    strand.rotation.set(0.18, 0, i * -0.1);
    hairTail.add(strand);
  }
  headPivot.add(hairTail);
  joints.hairTail = hairTail;

  // 4. Legs, White Socks & Aqua-Gold Lotus Boots
  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(createSculptedLimbSegment(0.06, 0.048, 0.2, mats.skin));
    const sock = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.046, 0.08, 10), whiteSilkMat);
    sock.position.y = 0.02;
    const boot = createSculptedChibiBoot(tealDressMat, whiteSilkMat, goldTrimMat, 0.13);
    boot.position.y = -0.06;
    shinGrp.add(sock, boot);
  }

  // 5. Sibling Attachments: Swirling Water-Ribbon Aura & Glazed Lotus Rune Circle
  if (pelvis.parent) {
    const auraPivot = new THREE.Group();
    auraPivot.name = 'taythi_water_aura_pivot';
    auraPivot.position.y = 0.85;
    const arc1 = new THREE.Mesh(new THREE.TorusGeometry(0.86, 0.036, 6, 28, Math.PI * 1.15), waterAuraMat);
    arc1.rotation.set(0.45, 0.3, 0.2);
    const arc2 = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.028, 6, 24, Math.PI * 0.95), waterAuraMat);
    arc2.rotation.set(-0.52, -0.8, 1.8);
    auraPivot.add(arc1, arc2);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const drop = new THREE.Mesh(new THREE.OctahedronGeometry(0.065, 0), lotusInnerMat);
      drop.name = `taythi_water_drop_${i}`;
      drop.position.set(Math.cos(a) * 0.92, Math.sin(i * 1.7) * 0.24, Math.sin(a) * 0.92);
      auraPivot.add(drop);
    }
    pelvis.parent.add(auraPivot);

    const runeTex = createTayThiLotusTexture();
    const runeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.12, 2.12),
      new THREE.MeshBasicMaterial({
        map: runeTex ?? undefined,
        color: runeTex ? 0xffffff : 0x5eead4,
        transparent: true,
        opacity: runeTex ? 0.88 : 0.42,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    runeRing.name = 'taythi_rune_ring';
    runeRing.rotation.x = -Math.PI / 2;
    runeRing.position.y = 0.06;
    pelvis.parent.add(runeRing);
  }

  return { headMesh: faceMesh };
}
