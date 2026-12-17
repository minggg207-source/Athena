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
  addOpenFaceHairShell(headGroup, mats.hair, 1.0);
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

  // Gold bodice V-trim + chest gem
  const bodiceGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mats.emissiveAccent);
  bodiceGem.position.set(0, 0.34, 0.188);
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
  addOpenFaceHairShell(headGroup, mats.hair, 1.04);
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
  torso.add(caplet);
  const diamondClasp = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), mats.emissiveAccent);
  diamondClasp.position.set(0, 0.37, 0.21);
  torso.add(diamondClasp);

  // Floating Sculpted Beveled 'R' Grimoire orbiting right side
  const tomeGrp = new THREE.Group();
  tomeGrp.position.set(0.42, 0.42, 0.14);
  tomeGrp.rotation.set(0.28, -0.45, 0.18);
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
  torso.add(tomeGrp);

  // Black Cat Head with 3D Cat Ears + Pointy Starry Witch Hat perched cleanly behind ears
  const { headGroup, faceMesh } = createChibiSculptedHead(mats, { cat: true });
  headPivot.add(headGroup);

  const hatGrp = new THREE.Group();
  hatGrp.position.set(0, 0.59, -0.08);
  hatGrp.rotation.set(-0.22, 0, -0.07);
  const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.58, 0.026, 24), mats.outfitPrimary);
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
  hatGrp.add(brim, hatRibbon, coneLower, coneTip, moonEmblem);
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
  addOpenFaceHairShell(headGroup, mats.hair, 1.0);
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
  addOpenFaceHairShell(headGroup, mats.hair, 0.96);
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
  addOpenFaceHairShell(headGroup, mats.hair, 1.0);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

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
  addOpenFaceHairShell(headGroup, mats.hair, 1.04);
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

  // Short dark hair + Navy Peaked Officer Cap with Silver Crest
  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);
  addOpenFaceHairShell(headGroup, mats.hair, 0.96);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const capGrp = new THREE.Group();
  capGrp.position.set(0, 0.56, 0.02);
  capGrp.rotation.x = 0.08;
  const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.41, 0.34, 0.16, 20), mats.outfitPrimary);
  const capBand = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.06, 20), mats.leather);
  capBand.position.y = -0.06;
  const visor = new THREE.Mesh(
    new THREE.CylinderGeometry(0.38, 0.4, 0.02, 16, 1, false, -Math.PI * 0.35, Math.PI * 0.7),
    mats.leather
  );
  visor.position.set(0, -0.08, 0.14);
  visor.rotation.x = 0.22;
  const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.044, 0), mats.steel);
  crest.scale.set(1.1, 1.0, 0.4);
  crest.position.set(0, 0.01, 0.38);
  capGrp.add(crown, capBand, visor, crest);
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
  addOpenFaceHairShell(headGroup, mats.hair, 1.04);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 12), mats.hair);
  bun.position.set(0, 0.71, -0.06);
  const bunBand = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.018, 8, 18), mats.whiteFabric);
  bunBand.rotation.x = Math.PI / 2;
  bunBand.position.set(0, 0.64, -0.06);
  const sakuraPin = new THREE.Mesh(new THREE.DodecahedronGeometry(0.054, 0), mats.emissiveAccent);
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
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.02, 0.96, 8), mats.leather);
      shaft.position.y = 0.36;
      // Contoured solid double-walled dome canopy visible from every camera angle
      const domePts = [
        new THREE.Vector2(0.002, 0.18),
        new THREE.Vector2(0.18, 0.14),
        new THREE.Vector2(0.36, 0.06),
        new THREE.Vector2(0.45, 0.0),
        new THREE.Vector2(0.43, -0.015),
        new THREE.Vector2(0.18, 0.11),
        new THREE.Vector2(0.002, 0.155),
      ];
      const canopy = new THREE.Mesh(new THREE.LatheGeometry(domePts, 20), mats.whiteFabric);
      canopy.position.y = 0.72;
      const pinkRim = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.018, 8, 24), mats.accentColor);
      pinkRim.rotation.x = Math.PI / 2;
      pinkRim.position.y = 0.715;
      const petalTop = new THREE.Mesh(new THREE.ConeGeometry(0.14, 0.05, 8), mats.accentColor);
      petalTop.position.y = 0.89;
      const finial = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mats.trimGold);
      finial.position.y = 0.93;
      parasol.add(shaft, canopy, pinkRim, petalTop, finial);
      parasol.position.set(0.03, -0.02, 0.02);
      parasol.rotation.set(0.86, 0.08, -0.28);
      hand.add(parasol);
    }
  }

  attachStandardLeg(legL, shinL, mats.outfitSecondary, mats.outfitSecondary, mats.trimGold, mats.trimGold, 0.18, true);
  attachStandardLeg(legR, shinR, mats.outfitSecondary, mats.outfitSecondary, mats.trimGold, mats.trimGold, 0.18, true);

  return { headMesh: faceMesh };
}
