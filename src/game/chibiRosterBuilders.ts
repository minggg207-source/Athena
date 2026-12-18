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





