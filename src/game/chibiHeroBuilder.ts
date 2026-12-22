import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { CHARACTER_DATABASE } from './characterDatabase';
import {
  ALL_CHIBI_ANIMATION_STATES,
  buildChibiAnimationClips,
  type ChibiAnimStateName,
  type ChibiArticulatedJoints,
} from './chibiAnimations';
import {
  createChibiMaterialSet,
  type ChibiFaceStyle,
  type ChibiMaterialSet,
} from './chibiMaterials';
import {
  addOpenFaceHairShell,
  addStandardAnimeBangs,
  createChibiSculptedHead,
  createCurvedHairSpike,
  createSculptedChibiBoot,
  createSculptedHand,
  createSculptedLimbSegment,
} from './chibiPrimitives';
import {
  buildAkachiChibiBody,
  buildAngelaChibiBody,
  buildAyumiChibiBody,
  buildBabaraChibiBody,
  buildButterflyChibiBody,
  buildCaptainChibiBody,
  buildCarolineChibiBody,
  buildKoichiChibiBody,
  buildMinhyChibiBody,
  buildMusaChibiBody,
  buildNahidaChibiBody,
  buildOliviaChibiBody,
  buildRaivenChibiBody,
  buildOmegaChibiBody,
  buildSkaiChibiBody,
  buildUpmaxChibiBody,
  buildVioletChibiBody,
  buildWindyChibiBody,
  buildSakuraChibiBody,
  buildMicoChibiBody,
  buildFishalChibiBody,
  buildTaraaChibiBody,
  buildPaynaChibiBody,
  buildAnnaChibiBody,
  buildDoliaChibiBody,
  buildAzuzuChibiBody,
  buildLunalaChibiBody,
  buildTeannasChibiBody,
  buildTienQuanChibiBody,
  buildDaiTrucChibiBody,
  buildDaiTienChibiBody,
  buildVuongLamChibiBody,
  buildTayThiChibiBody,
} from './chibiRosterBuilders';

export interface StylizedChibiRigResult {
  templateId: string;
  bodyRoot: THREE.Group;
  joints: ChibiArticulatedJoints;
  clips: Record<ChibiAnimStateName, THREE.AnimationClip>;
  clipList: THREE.AnimationClip[];
  headMesh: THREE.Mesh;
  materials: ChibiMaterialSet;
  dispose: () => void;
}

/**
 * Returns whether a hero template has been upgraded to the full Stylized 3D Chibi Fantasy rig.
 * All 14 ECLIPSE heroes are upgraded.
 */
export function hasStylizedChibiUpgrade(templateId: string): boolean {
  return Boolean(CHARACTER_DATABASE[templateId]);
}

function setShadow(obj: THREE.Object3D): void {
  obj.traverse((c) => {
    if ((c as THREE.Mesh).isMesh) {
      c.castShadow = true;
      c.receiveShadow = true;
    }
  });
}

function createAlanDragonScimitar(mats: ChibiMaterialSet): THREE.Group {
  const sword = new THREE.Group();

  const pommel = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mats.trimGold);
  pommel.position.y = -0.11;
  const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.026, 0.2, 10), mats.leather);
  grip.position.y = -0.01;

  const guardShape = new THREE.Shape();
  guardShape.moveTo(-0.14, 0.02);
  guardShape.quadraticCurveTo(-0.07, -0.02, 0, 0.035);
  guardShape.quadraticCurveTo(0.07, -0.02, 0.14, 0.02);
  guardShape.quadraticCurveTo(0.08, 0.07, 0, 0.09);
  guardShape.quadraticCurveTo(-0.08, 0.07, -0.14, 0.02);
  const guardGeo = new THREE.ExtrudeGeometry(guardShape, {
    depth: 0.044,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  guardGeo.center();
  const guard = new THREE.Mesh(guardGeo, mats.trimGold);
  guard.position.y = 0.1;

  const coreGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.032, 0), mats.emissiveAccent);
  coreGem.position.set(0, 0.105, 0.03);
  const coreGemBack = coreGem.clone();
  coreGemBack.position.z = -0.03;

  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.038, 0.11);
  bladeShape.bezierCurveTo(-0.078, 0.36, -0.042, 0.62, 0.068, 0.88);
  bladeShape.bezierCurveTo(0.112, 0.6, 0.082, 0.32, 0.038, 0.11);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.024,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.006,
    bevelSegments: 2,
  });
  bladeGeo.translate(0, 0, -0.012);
  bladeGeo.rotateY(Math.PI / 2);
  const blade = new THREE.Mesh(bladeGeo, mats.steel);

  const spineCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.12, -0.028),
    new THREE.Vector3(0, 0.45, -0.056),
    new THREE.Vector3(0, 0.84, 0.055),
  ]);
  const spine = new THREE.Mesh(
    new THREE.TubeGeometry(spineCurve, 14, 0.016, 6, false),
    mats.trimGold
  );

  const runeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.19, 0.005),
    new THREE.Vector3(0, 0.44, -0.015),
    new THREE.Vector3(0, 0.72, 0.032),
  ]);
  const runeEdge = new THREE.Mesh(
    new THREE.TubeGeometry(runeCurve, 14, 0.011, 6, false),
    mats.emissiveAccent
  );

  sword.add(pommel, grip, guard, coreGem, coreGemBack, blade, spine, runeEdge);
  return sword;
}

function buildAlanChibiBody(
  joints: ChibiArticulatedJoints,
  mats: ChibiMaterialSet
): { headMesh: THREE.Mesh } {
  const { pelvis, torso, headPivot, armL, forearmL, armR, forearmR, legL, shinL, legR, shinR } = joints;

  const hipBase = new THREE.Mesh(
    new THREE.CylinderGeometry(0.195, 0.215, 0.16, 16),
    mats.outfitPrimary
  );
  hipBase.position.y = 0.04;
  pelvis.add(hipBase);

  const sash = new THREE.Mesh(
    new THREE.CylinderGeometry(0.208, 0.216, 0.072, 18),
    mats.outfitSecondary
  );
  sash.position.y = 0.075;
  pelvis.add(sash);

  const belt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.216, 0.22, 0.055, 18),
    mats.leather
  );
  belt.position.y = 0.03;
  pelvis.add(belt);

  const buckle = new THREE.Mesh(new THREE.OctahedronGeometry(0.054, 0), mats.trimGold);
  buckle.scale.set(1.15, 1.0, 0.55);
  buckle.position.set(0, 0.038, 0.215);
  pelvis.add(buckle);

  for (const side of [-1, 1] as const) {
    const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.075), mats.leather);
    pouch.position.set(side * 0.22, 0.015, 0.06);
    pouch.rotation.z = side * -0.14;
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.084, 0.032, 0.08), mats.trimGold);
    flap.position.set(side * 0.222, 0.055, 0.06);
    pelvis.add(pouch, flap);
  }

  const makeCoatTail = (side: -1 | 1): THREE.Group => {
    const grp = new THREE.Group();
    grp.name = side === -1 ? 'chibi_cloakL' : 'chibi_cloakR';
    grp.position.set(side * 0.16, 0.02, -0.08);
    const shape = new THREE.Shape();
    shape.moveTo(-0.08, 0);
    shape.lineTo(0.09, 0);
    shape.quadraticCurveTo(0.14, -0.22, 0.11, -0.4);
    shape.lineTo(0.03, -0.34);
    shape.lineTo(-0.03, -0.42);
    shape.quadraticCurveTo(-0.1, -0.22, -0.08, 0);
    const geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 1,
    });
    const panel = new THREE.Mesh(geo, mats.outfitPrimary);
    panel.rotation.y = side * 0.55;
    const trim = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.022, 0.032), mats.trimGold);
    trim.position.set(0, -0.02, 0.01);
    trim.rotation.y = side * 0.55;
    grp.add(panel, trim);
    return grp;
  };
  const cloakL = makeCoatTail(-1);
  const cloakR = makeCoatTail(1);
  pelvis.add(cloakL, cloakR);
  joints.cloakL = cloakL;
  joints.cloakR = cloakR;

  const torsoPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.175, 0.02),
    new THREE.Vector2(0.19, 0.14),
    new THREE.Vector2(0.245, 0.34),
    new THREE.Vector2(0.225, 0.44),
    new THREE.Vector2(0.09, 0.48),
    new THREE.Vector2(0.001, 0.49),
  ];
  const chestMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 18), mats.outfitPrimary);
  chestMesh.scale.set(1.04, 1.0, 0.84);
  torso.add(chestMesh);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.026, 8, 18), mats.trimGold);
  collarRing.rotation.x = Math.PI / 2 + 0.18;
  collarRing.position.set(0, 0.43, 0.04);
  torso.add(collarRing);

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.088, 0.11, 12), mats.skin);
  neck.position.y = 0.48;
  torso.add(neck);

  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.215, 0.022, 8, 20), mats.leather);
  strap.rotation.set(Math.PI / 2 - 0.55, 0.25, 0.2);
  strap.scale.set(1.06, 0.86, 1);
  strap.position.y = 0.28;
  torso.add(strap);

  const chestGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.036, 0), mats.emissiveAccent);
  chestGem.position.set(0, 0.33, 0.195);
  torso.add(chestGem);

  const pauldron = new THREE.Group();
  pauldron.position.set(0.25, 0.39, 0);
  const pCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.135, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    mats.leather
  );
  pCap.rotation.z = -0.45;
  const pTrim = new THREE.Mesh(new THREE.TorusGeometry(0.125, 0.018, 6, 16), mats.trimGold);
  pTrim.rotation.set(Math.PI / 2, 0.45, 0);
  pTrim.position.y = -0.02;
  const pSpike = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.09, 6), mats.trimGold);
  pSpike.position.set(0.06, 0.08, 0);
  pSpike.rotation.z = -0.6;
  pauldron.add(pCap, pTrim, pSpike);
  torso.add(pauldron);

  const { headGroup, faceMesh } = createChibiSculptedHead(mats);
  headPivot.add(headGroup);

  const headband = new THREE.Mesh(new THREE.TorusGeometry(0.348, 0.026, 10, 28), mats.leather);
  headband.rotation.x = Math.PI / 2 + 0.06;
  headband.position.set(0, 0.455, 0.005);
  headGroup.add(headband);

  const headbandPlate = new THREE.Mesh(new THREE.BoxGeometry(0.115, 0.052, 0.028), mats.trimGold);
  headbandPlate.position.set(0, 0.45, 0.348);
  headGroup.add(headbandPlate);

  const hairTailPivot = new THREE.Group();
  hairTailPivot.name = 'chibi_hairTail';
  hairTailPivot.position.set(0, 0.39, -0.34);

  for (const side of [-1, 1] as const) {
    const ribbonCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.025, 0.02, 0),
      new THREE.Vector3(side * 0.14, -0.08, -0.14),
      new THREE.Vector3(side * 0.24, -0.26, -0.18),
    ]);
    const ribbon = new THREE.Mesh(
      new THREE.TubeGeometry(ribbonCurve, 12, 0.022, 6, false),
      mats.leather
    );
    ribbon.scale.set(1.3, 0.45, 1);
    hairTailPivot.add(ribbon);

    const braidCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.15, -0.06, -0.02),
      new THREE.Vector3(side * 0.24, -0.22, -0.08),
      new THREE.Vector3(side * 0.29, -0.42, -0.02),
    ]);
    const braid = new THREE.Mesh(
      new THREE.TubeGeometry(braidCurve, 14, 0.044, 8, false),
      mats.hair
    );
    const bead = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.011, 6, 12), mats.trimGold);
    bead.position.set(side * 0.275, -0.37, -0.04);
    bead.rotation.x = Math.PI / 2;
    const tip = createCurvedHairSpike(0.052, 0.15, 0.048, side * 0.03, 0.02, mats.hair);
    tip.position.set(side * 0.3, -0.48, -0.01);
    tip.rotation.z = Math.PI + side * 0.22;
    hairTailPivot.add(braid, bead, tip);
  }
  headGroup.add(hairTailPivot);
  joints.hairTail = hairTailPivot;

  const desertScarf = new THREE.Mesh(new THREE.TorusGeometry(0.145, 0.036, 10, 20), mats.outfitSecondary);
  desertScarf.rotation.x = Math.PI / 2 + 0.24;
  desertScarf.position.set(0, 0.445, 0.02);
  torso.add(desertScarf);

  addOpenFaceHairShell(headGroup, mats.hair, 1.05, mats.hairHighlight);
  addStandardAnimeBangs(headGroup, mats.hair, mats.hairHighlight);

  const spikeSpecs: Array<[number, number, number, number, number, number, number, number]> = [
    [0, 0.72, 0.02, 0.16, 0.28, 0.22, 0, -0.2],
    [-0.18, 0.68, -0.05, 0.15, 0.27, 0.2, 0.45, -0.26],
    [0.18, 0.68, -0.05, 0.15, 0.27, 0.2, -0.45, -0.26],
    [-0.31, 0.54, -0.14, 0.14, 0.28, 0.18, 0.78, -0.34],
    [0.31, 0.54, -0.14, 0.14, 0.28, 0.18, -0.78, -0.34],
    [0, 0.56, -0.34, 0.19, 0.32, 0.18, 0, -0.82],
    [-0.22, 0.42, -0.33, 0.16, 0.32, 0.16, 0.42, -1.05],
    [0.22, 0.42, -0.33, 0.16, 0.32, 0.16, -0.42, -1.05],
    [0, 0.26, -0.37, 0.24, 0.34, 0.16, 0, -1.36],
    [-0.24, 0.18, -0.3, 0.16, 0.3, 0.15, 0.52, -1.4],
    [0.24, 0.18, -0.3, 0.16, 0.3, 0.15, -0.52, -1.4],
  ];
  for (const [sx, sy, sz, sw, sh, sd, rz, rx] of spikeSpecs) {
    const spike = createCurvedHairSpike(
      sw,
      sh,
      sd,
      -rz * 0.04,
      -0.06,
      sx === 0 && sy > 0.7 ? mats.hairHighlight : mats.hair
    );
    spike.position.set(sx, sy, sz);
    spike.rotation.set(rx, 0, rz);
    headGroup.add(spike);
  }

  for (const [side, armGrp, forearmGrp] of [
    [-1, armL, forearmL],
    [1, armR, forearmR],
  ] as const) {
    armGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 10), mats.skin));
    armGrp.add(createSculptedLimbSegment(0.062, 0.052, 0.22, mats.skin));

    const bicepBand = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.06, 0.036, 12), mats.leather);
    bicepBand.position.y = -0.1;
    armGrp.add(bicepBand);

    forearmGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 8), mats.skin));
    forearmGrp.add(createSculptedLimbSegment(0.058, 0.046, 0.2, mats.leather));

    const hand = createSculptedHand(mats.leather, mats.trimGold, side, true);
    hand.position.y = -0.2;
    forearmGrp.add(hand);

    const sword = createAlanDragonScimitar(mats);
    sword.position.set(side * 0.02, -0.045, 0.025);
    sword.rotation.set(Math.PI * 0.44, side * 0.28, side * -0.28);
    hand.add(sword);
  }

  for (const [legGrp, shinGrp] of [
    [legL, shinL],
    [legR, shinR],
  ] as const) {
    legGrp.add(new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 10), mats.outfitPrimary));
    legGrp.add(createSculptedLimbSegment(0.082, 0.066, 0.24, mats.outfitPrimary));
    const kneePad = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 8), mats.leather);
    kneePad.scale.set(0.95, 1.0, 1.15);
    kneePad.position.z = 0.014;
    shinGrp.add(kneePad);
    const boot = createSculptedChibiBoot(mats.leather, mats.outfitPrimary, mats.trimGold, 0.21);
    boot.position.y = -0.02;
    shinGrp.add(boot);
  }

  return { headMesh: faceMesh };
}

function getHeroMaterialConfig(templateId: string): {
  outfitPrimaryHex: number;
  outfitSecondaryHex: number;
  whiteFabricHex: number;
  accentColorHex: number;
  leatherHex: number;
  trimGoldHex: number;
  expression: ChibiFaceStyle['expression'];
  hasGlasses?: boolean;
} {
  switch (templateId) {
    case 'char_akachi':
      return {
        outfitPrimaryHex: 0x263449,
        outfitSecondaryHex: 0xf59e0b,
        whiteFabricHex: 0xf1f5f9,
        accentColorHex: 0xf59e0b,
        leatherHex: 0x1a2333,
        trimGoldHex: 0xf59e0b,
        expression: 'fierce',
      };
    case 'char_angela':
      return {
        outfitPrimaryHex: 0xf8fafc,
        outfitSecondaryHex: 0xfef08a,
        whiteFabricHex: 0xffffff,
        accentColorHex: 0x38bdf8,
        leatherHex: 0x92400e,
        trimGoldHex: 0xfbbf24,
        expression: 'gentle',
      };
    case 'char_ayumi':
      return {
        outfitPrimaryHex: 0x3730a3,
        outfitSecondaryHex: 0x7e22ce,
        whiteFabricHex: 0xf3e8ff,
        accentColorHex: 0xa855f7,
        leatherHex: 0x582f1b,
        trimGoldHex: 0xfacc15,
        expression: 'cheerful',
      };
    case 'char_babara':
      return {
        outfitPrimaryHex: 0xfefce8,
        outfitSecondaryHex: 0xfde047,
        whiteFabricHex: 0xffffff,
        accentColorHex: 0x38bdf8,
        leatherHex: 0x78350f,
        trimGoldHex: 0xfbbf24,
        expression: 'cheerful',
      };
    case 'char_butterfly':
      return {
        outfitPrimaryHex: 0x25334a,
        outfitSecondaryHex: 0x162033,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x38bdf8,
        leatherHex: 0x272356,
        trimGoldHex: 0xeab308,
        expression: 'cool',
      };
    case 'char_captain':
      return {
        outfitPrimaryHex: 0x1a2740,
        outfitSecondaryHex: 0x06b6d4,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x06b6d4,
        leatherHex: 0x26354d,
        trimGoldHex: 0xfbbf24,
        expression: 'confident',
        hasGlasses: true,
      };
    case 'char_caroline':
      return {
        outfitPrimaryHex: 0xf8fafc,
        outfitSecondaryHex: 0x24242b,
        whiteFabricHex: 0xfef2f2,
        accentColorHex: 0xf472b6,
        leatherHex: 0x61321a,
        trimGoldHex: 0xfbbf24,
        expression: 'cheerful',
      };
    case 'char_koichi':
      return {
        outfitPrimaryHex: 0x253652,
        outfitSecondaryHex: 0x18253a,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x3b82f6,
        leatherHex: 0x192231,
        trimGoldHex: 0xfbbf24,
        expression: 'cool',
      };
    case 'char_minhy':
      return {
        outfitPrimaryHex: 0xfdf2f8,
        outfitSecondaryHex: 0x272359,
        whiteFabricHex: 0xfff5f7,
        accentColorHex: 0xf472b6,
        leatherHex: 0x633820,
        trimGoldHex: 0xf59e0b,
        expression: 'serene',
      };
    case 'char_musa':
      return {
        outfitPrimaryHex: 0x1e293b,
        outfitSecondaryHex: 0x0f172a,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0xfacc15,
        leatherHex: 0x2a1f1d,
        trimGoldHex: 0xfbbf24,
        expression: 'cheerful',
      };
    case 'char_nahida':
      return {
        outfitPrimaryHex: 0xf8fafc,
        outfitSecondaryHex: 0x1e293b,
        whiteFabricHex: 0xffffff,
        accentColorHex: 0xfbbf24,
        leatherHex: 0x5c3a21,
        trimGoldHex: 0xf59e0b,
        expression: 'gentle',
      };
    case 'char_olivia':
      return {
        outfitPrimaryHex: 0xf8fafc,
        outfitSecondaryHex: 0x34d399,
        whiteFabricHex: 0xffffff,
        accentColorHex: 0x6ee7b7,
        leatherHex: 0x6b4423,
        trimGoldHex: 0xf59e0b,
        expression: 'gentle',
      };
    case 'char_raiven':
      return {
        outfitPrimaryHex: 0x1e2b40,
        outfitSecondaryHex: 0x334155,
        whiteFabricHex: 0xe2e8f0,
        accentColorHex: 0x38bdf8,
        leatherHex: 0x5c3a21,
        trimGoldHex: 0xf59e0b,
        expression: 'fierce',
      };
    case 'char_omega':
      return {
        outfitPrimaryHex: 0xe2e8f0,
        outfitSecondaryHex: 0x334155,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x38bdf8,
        leatherHex: 0x1e293b,
        trimGoldHex: 0xd97706,
        expression: 'cool',
      };
    case 'char_skai':
      return {
        outfitPrimaryHex: 0x1e3a6e,
        outfitSecondaryHex: 0x1e293b,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x38bdf8,
        leatherHex: 0x52341e,
        trimGoldHex: 0xfbbf24,
        expression: 'cheerful',
      };
    case 'char_upmax':
      return {
        outfitPrimaryHex: 0x263547,
        outfitSecondaryHex: 0x292d38,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x06b6d4,
        leatherHex: 0x6d4528,
        trimGoldHex: 0xd99b26,
        expression: 'cheerful',
      };
    case 'char_violet':
      return {
        outfitPrimaryHex: 0x1f1d2b,
        outfitSecondaryHex: 0x6b21a8,
        whiteFabricHex: 0xede9fe,
        accentColorHex: 0xa855f7,
        leatherHex: 0x18181b,
        trimGoldHex: 0xcbd5e1,
        expression: 'confident',
      };
    case 'char_windy':
      return {
        outfitPrimaryHex: 0x86c9a8,
        outfitSecondaryHex: 0xd1fae5,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x34d399,
        leatherHex: 0x7c5338,
        trimGoldHex: 0xd9a84e,
        expression: 'cheerful',
      };
    case 'char_sakura':
      return {
        outfitPrimaryHex: 0x262936,
        outfitSecondaryHex: 0x9f2c3f,
        whiteFabricHex: 0xe7dfd2,
        accentColorHex: 0xfb7185,
        leatherHex: 0x9f2c3f,
        trimGoldHex: 0xd9a84e,
        expression: 'fierce',
      };
    case 'char_mico':
      return {
        outfitPrimaryHex: 0xfce7f3,
        outfitSecondaryHex: 0xbe185d,
        whiteFabricHex: 0xfffafb,
        accentColorHex: 0xf472b6,
        leatherHex: 0x831843,
        trimGoldHex: 0xfbbf24,
        expression: 'serene',
      };
    case 'char_fishal':
      return {
        outfitPrimaryHex: 0x1e162e,
        outfitSecondaryHex: 0x4c1d95,
        whiteFabricHex: 0xf5f0ff,
        accentColorHex: 0xa855f7,
        leatherHex: 0x1c1726,
        trimGoldHex: 0xd9a84e,
        expression: 'confident',
      };
    case 'char_taraa':
      return {
        outfitPrimaryHex: 0x3d4d32,
        outfitSecondaryHex: 0x7c5a36,
        whiteFabricHex: 0xe7dfd2,
        accentColorHex: 0x34d399,
        leatherHex: 0x4a3222,
        trimGoldHex: 0xb68b4c,
        expression: 'fierce',
      };
    case 'char_payna':
      return {
        outfitPrimaryHex: 0x166534,
        outfitSecondaryHex: 0xb97a45,
        whiteFabricHex: 0xf8faf8,
        accentColorHex: 0x34d399,
        leatherHex: 0x6b4423,
        trimGoldHex: 0xd9b362,
        expression: 'serene',
      };
    case 'char_anna':
      return {
        outfitPrimaryHex: 0xf9a8d4,
        outfitSecondaryHex: 0xbbf7d0,
        whiteFabricHex: 0xfffafb,
        accentColorHex: 0xfde047,
        leatherHex: 0xf472b6,
        trimGoldHex: 0xfbbf24,
        expression: 'cheerful',
      };
    case 'char_dolia':
      return {
        outfitPrimaryHex: 0x99f6e4,
        outfitSecondaryHex: 0xc4b5fd,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x38bdf8,
        leatherHex: 0x0f766e,
        trimGoldHex: 0xfbbf24,
        expression: 'serene',
      };
    case 'char_azuzu':
      return {
        outfitPrimaryHex: 0x3f6212,
        outfitSecondaryHex: 0xea580c,
        whiteFabricHex: 0xfff7ed,
        accentColorHex: 0x4ade80,
        leatherHex: 0x6b4423,
        trimGoldHex: 0xd9b362,
        expression: 'cheerful',
      };
    case 'char_lunala':
      return {
        outfitPrimaryHex: 0x1e2545,
        outfitSecondaryHex: 0xc4b5fd,
        whiteFabricHex: 0xf1f5f9,
        accentColorHex: 0xc4b5fd,
        leatherHex: 0x334155,
        trimGoldHex: 0xe2e8f0,
        expression: 'serene',
      };
    case 'char_teannas':
      return {
        outfitPrimaryHex: 0x166534,
        outfitSecondaryHex: 0x34d399,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x34d399,
        leatherHex: 0x7c6244,
        trimGoldHex: 0xd9b362,
        expression: 'serene',
      };
    case 'char_tienquan':
      return {
        outfitPrimaryHex: 0xf8fafc,
        outfitSecondaryHex: 0x5eead4,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x38bdf8,
        leatherHex: 0x4b3621,
        trimGoldHex: 0xd9b362,
        expression: 'cool',
      };
    case 'char_daitruc':
      return {
        outfitPrimaryHex: 0xeab308,
        outfitSecondaryHex: 0xd97706,
        whiteFabricHex: 0xf1f5f9,
        accentColorHex: 0xf59e0b,
        leatherHex: 0x452c1e,
        trimGoldHex: 0xd9b362,
        expression: 'serene',
      };
    case 'char_daitien':
      return {
        outfitPrimaryHex: 0xf8fafc,
        outfitSecondaryHex: 0x0f766e,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x2dd4bf,
        leatherHex: 0x3b2f26,
        trimGoldHex: 0xd9b362,
        expression: 'serene',
      };
    case 'char_vuonglam':
      return {
        outfitPrimaryHex: 0xf8fafc,
        outfitSecondaryHex: 0x99f6e4,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0xfde047,
        leatherHex: 0x453528,
        trimGoldHex: 0xd9b362,
        expression: 'cool',
      };
    case 'char_taythi':
      return {
        outfitPrimaryHex: 0x4fd1c5,
        outfitSecondaryHex: 0x0f766e,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x67e8f9,
        leatherHex: 0x115e59,
        trimGoldHex: 0xe6c16d,
        expression: 'cheerful',
      };
    default: // char_alan
      return {
        outfitPrimaryHex: 0x3b281d,
        outfitSecondaryHex: 0x7c58b3,
        whiteFabricHex: 0xf8fafc,
        accentColorHex: 0x7c58b3,
        leatherHex: 0x52301f,
        trimGoldHex: 0xf59e0b,
        expression: 'confident',
      };
  }
}

/**
 * Builds a complete Stylized 3D Chibi Fantasy Hero Rig with articulated skeletal joints,
 * sculpted multi-layered anatomy/outfit/weapon, and all 8 AnimationClips.
 */
export function buildStylizedChibiHero(templateId: string): StylizedChibiRigResult {
  const def = CHARACTER_DATABASE[templateId] ?? CHARACTER_DATABASE.char_alan;
  const matCfg = getHeroMaterialConfig(def.id);

  const mats = createChibiMaterialSet({
    skinCss: def.palette.skinCss,
    hairHex: def.palette.hairHex,
    outfitPrimaryHex: matCfg.outfitPrimaryHex,
    outfitSecondaryHex: matCfg.outfitSecondaryHex,
    whiteFabricHex: matCfg.whiteFabricHex,
    accentColorHex: matCfg.accentColorHex,
    leatherHex: matCfg.leatherHex,
    trimGoldHex: matCfg.trimGoldHex,
    emissiveHex: def.palette.primaryHex,
    faceStyle: {
      skinCss: def.palette.skinCss,
      eyeCss: def.palette.eyeCss,
      hairCss: `#${def.palette.hairHex.toString(16).padStart(6, '0')}`,
      lash: def.palette.lash,
      cat: def.palette.cat,
      expression: matCfg.expression,
      hasGlasses: matCfg.hasGlasses,
    },
  });

  const bodyRoot = new THREE.Group();
  bodyRoot.name = `chibi_root_${templateId}`;

  const pelvis = new THREE.Group();
  pelvis.name = 'chibi_pelvis';
  pelvis.position.set(0, 0.525, 0);
  bodyRoot.add(pelvis);

  const torso = new THREE.Group();
  torso.name = 'chibi_torso';
  torso.position.set(0, 0.08, 0);
  pelvis.add(torso);

  const headPivot = new THREE.Group();
  headPivot.name = 'chibi_headPivot';
  headPivot.position.set(0, 0.51, 0);
  torso.add(headPivot);

  const armL = new THREE.Group();
  armL.name = 'chibi_armL';
  armL.position.set(-0.26, 0.39, 0);
  torso.add(armL);

  const forearmL = new THREE.Group();
  forearmL.name = 'chibi_forearmL';
  forearmL.position.set(0, -0.22, 0);
  armL.add(forearmL);

  const armR = new THREE.Group();
  armR.name = 'chibi_armR';
  armR.position.set(0.26, 0.39, 0);
  torso.add(armR);

  const forearmR = new THREE.Group();
  forearmR.name = 'chibi_forearmR';
  forearmR.position.set(0, -0.22, 0);
  armR.add(forearmR);

  const legL = new THREE.Group();
  legL.name = 'chibi_legL';
  legL.position.set(-0.125, -0.02, 0);
  pelvis.add(legL);

  const shinL = new THREE.Group();
  shinL.name = 'chibi_shinL';
  shinL.position.set(0, -0.24, 0);
  legL.add(shinL);

  const legR = new THREE.Group();
  legR.name = 'chibi_legR';
  legR.position.set(0.125, -0.02, 0);
  pelvis.add(legR);

  const shinR = new THREE.Group();
  shinR.name = 'chibi_shinR';
  shinR.position.set(0, -0.24, 0);
  legR.add(shinR);

  const joints: ChibiArticulatedJoints = {
    pelvis,
    torso,
    headPivot,
    armL,
    forearmL,
    armR,
    forearmR,
    legL,
    shinL,
    legR,
    shinR,
    pelvisRestPos: pelvis.position.clone(),
    basePose: {},
  };

  let built: { headMesh: THREE.Mesh };
  switch (def.id) {
    case 'char_akachi':
      built = buildAkachiChibiBody(joints, mats);
      break;
    case 'char_angela':
      built = buildAngelaChibiBody(joints, mats);
      break;
    case 'char_ayumi':
      built = buildAyumiChibiBody(joints, mats);
      break;
    case 'char_babara':
      built = buildBabaraChibiBody(joints, mats);
      break;
    case 'char_butterfly':
      built = buildButterflyChibiBody(joints, mats);
      break;
    case 'char_captain':
      built = buildCaptainChibiBody(joints, mats);
      break;
    case 'char_caroline':
      built = buildCarolineChibiBody(joints, mats);
      break;
    case 'char_koichi':
      built = buildKoichiChibiBody(joints, mats);
      break;
    case 'char_minhy':
      built = buildMinhyChibiBody(joints, mats);
      break;
    case 'char_musa':
      built = buildMusaChibiBody(joints, mats);
      break;
    case 'char_nahida':
      built = buildNahidaChibiBody(joints, mats);
      break;
    case 'char_olivia':
      built = buildOliviaChibiBody(joints, mats);
      break;
    case 'char_raiven':
      built = buildRaivenChibiBody(joints, mats);
      break;
    case 'char_omega':
      built = buildOmegaChibiBody(joints, mats);
      break;
    case 'char_skai':
      built = buildSkaiChibiBody(joints, mats);
      break;
    case 'char_upmax':
      built = buildUpmaxChibiBody(joints, mats);
      break;
    case 'char_violet':
      built = buildVioletChibiBody(joints, mats);
      break;
    case 'char_windy':
      built = buildWindyChibiBody(joints, mats);
      break;
    case 'char_sakura':
      built = buildSakuraChibiBody(joints, mats);
      break;
    case 'char_mico':
      built = buildMicoChibiBody(joints, mats);
      break;
    case 'char_fishal':
      built = buildFishalChibiBody(joints, mats);
      break;
    case 'char_taraa':
      built = buildTaraaChibiBody(joints, mats);
      break;
    case 'char_payna':
      built = buildPaynaChibiBody(joints, mats);
      break;
    case 'char_anna':
      built = buildAnnaChibiBody(joints, mats);
      break;
    case 'char_dolia':
      built = buildDoliaChibiBody(joints, mats);
      break;
    case 'char_azuzu':
      built = buildAzuzuChibiBody(joints, mats);
      break;
    case 'char_lunala':
      built = buildLunalaChibiBody(joints, mats);
      break;
    case 'char_teannas':
      built = buildTeannasChibiBody(joints, mats);
      break;
    case 'char_tienquan':
      built = buildTienQuanChibiBody(joints, mats);
      break;
    case 'char_daitruc':
      built = buildDaiTrucChibiBody(joints, mats);
      break;
    case 'char_daitien':
      built = buildDaiTienChibiBody(joints, mats);
      break;
    case 'char_vuonglam':
      built = buildVuongLamChibiBody(joints, mats);
      break;
    case 'char_taythi':
      built = buildTayThiChibiBody(joints, mats);
      break;
    default:
      built = buildAlanChibiBody(joints, mats);
      break;
  }

  setShadow(bodyRoot);

  const clips = buildChibiAnimationClips(def.id, joints);
  const clipList = ALL_CHIBI_ANIMATION_STATES.map((name) => clips[name]);

  return {
    templateId: def.id,
    bodyRoot,
    joints,
    clips,
    clipList,
    headMesh: built.headMesh,
    materials: mats,
    dispose: () => {
      const extraMats = new Set<THREE.Material>();
      bodyRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          m.geometry?.dispose();
          const matArr = Array.isArray(m.material) ? m.material : [m.material];
          for (const mat of matArr) {
            if (mat) extraMats.add(mat);
          }
        }
      });
      for (const mat of extraMats) mat.dispose();
      mats.dispose();
    },
  };
}

/**
 * Exports a Stylized Chibi Hero (geometry + PBR materials + all 8 AnimationClips) as a binary .GLB ArrayBuffer.
 */
export async function exportChibiHeroToGlb(templateId: string): Promise<ArrayBuffer> {
  const built = buildStylizedChibiHero(templateId);
  const exporter = new GLTFExporter();
  try {
    return await new Promise<ArrayBuffer>((resolve, reject) => {
      exporter.parse(
        built.bodyRoot,
        (result) => {
          if (result instanceof ArrayBuffer) {
            resolve(result);
          } else {
            const json = JSON.stringify(result);
            resolve(new TextEncoder().encode(json).buffer);
          }
        },
        (err) => reject(err),
        {
          binary: true,
          animations: built.clipList,
          onlyVisible: true,
        }
      );
    });
  } finally {
    built.dispose();
  }
}
