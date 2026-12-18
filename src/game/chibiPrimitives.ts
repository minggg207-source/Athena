import * as THREE from 'three';
import type { ChibiMaterialSet } from './chibiMaterials';

export function createChibiSculptedHead(
  mats: ChibiMaterialSet,
  opts: { cat?: boolean } = {}
): { headGroup: THREE.Group; faceMesh: THREE.Mesh } {
  const headGroup = new THREE.Group();
  headGroup.name = 'chibi_headMeshGroup';

  // Sculpted smooth Chibi cranium with soft cheeks & subtle chin taper
  const craniumGeo = new THREE.SphereGeometry(0.355, 36, 28);
  const pos = craniumGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i);
    const y = pos.getY(i);
    let z = pos.getZ(i);

    if (y < 0) {
      const t = Math.min(1, -y / 0.355);
      x *= 1 - t * 0.14;
      z *= 1 - t * 0.12;
      if (z > 0.08 && y < -0.14) {
        z -= 0.025 * t;
      }
    } else {
      x *= 1.02;
    }
    if (z > 0.24 && Math.abs(x) < 0.22 && Math.abs(y) < 0.2) {
      z = THREE.MathUtils.lerp(z, 0.305, 0.38);
    }
    pos.setXYZ(i, x, y * 0.94, z);
  }
  craniumGeo.computeVertexNormals();
  const cranium = new THREE.Mesh(craniumGeo, mats.skin);
  cranium.position.y = 0.29;
  headGroup.add(cranium);

  // Curved Anime Face Patch cleanly proud of front cranium
  const faceGeo = new THREE.SphereGeometry(
    0.366,
    32,
    24,
    -Math.PI * 0.34 + Math.PI / 2,
    Math.PI * 0.68,
    Math.PI * 0.2,
    Math.PI * 0.6
  );
  const fPos = faceGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < fPos.count; i++) {
    let x = fPos.getX(i);
    const y = fPos.getY(i);
    let z = fPos.getZ(i);
    if (y < 0) {
      const t = Math.min(1, -y / 0.366);
      x *= 1 - t * 0.14;
      z *= 1 - t * 0.12;
    }
    if (z > 0.24 && Math.abs(x) < 0.22 && Math.abs(y) < 0.2) {
      z = THREE.MathUtils.lerp(z, 0.318, 0.38);
    }
    fPos.setXYZ(i, x, y * 0.94, z);
  }
  faceGeo.computeVertexNormals();
  const faceMesh = new THREE.Mesh(faceGeo, mats.face);
  faceMesh.position.y = 0.29;
  faceMesh.name = 'chibi_faceMesh';
  headGroup.add(faceMesh);

  if (opts.cat) {
    // Sculpted 3D pointed black cat ears with soft pink inner ears
    const catInnerMat = new THREE.MeshStandardMaterial({
      color: 0xf472b6,
      roughness: 0.72,
      metalness: 0.02,
    });
    for (const side of [-1, 1] as const) {
      const earGrp = new THREE.Group();
      const outer = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.23, 12), mats.skin);
      outer.scale.set(1.0, 1.0, 0.62);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.066, 0.14, 10), catInnerMat);
      inner.scale.set(0.95, 0.95, 0.45);
      inner.position.set(0, -0.015, 0.036);
      earGrp.add(outer, inner);
      earGrp.position.set(side * 0.25, 0.64, 0.08);
      earGrp.rotation.set(0.16, side * 0.22, side * -0.46);
      headGroup.add(earGrp);
    }
  } else {
    // Tiny sculpted 3D Chibi nose button
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.021, 10, 8), mats.skin);
    nose.scale.set(0.9, 0.82, 1.3);
    nose.position.set(0, 0.255, 0.344);
    headGroup.add(nose);

    // Sculpted Left & Right Chibi Ears
    for (const side of [-1, 1] as const) {
      const earGrp = new THREE.Group();
      const earOuter = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 10), mats.skin);
      earOuter.scale.set(0.55, 1.05, 0.72);
      const earInner = new THREE.Mesh(
        new THREE.SphereGeometry(0.042, 10, 8),
        new THREE.MeshStandardMaterial({ color: 0xe6a585, roughness: 0.74 })
      );
      earInner.scale.set(0.42, 0.78, 0.52);
      earInner.position.set(side * 0.015, 0, 0.016);
      earGrp.add(earOuter, earInner);
      earGrp.position.set(side * 0.345, 0.24, -0.02);
      earGrp.rotation.set(0.1, side * -0.25, side * -0.14);
      headGroup.add(earGrp);
    }
  }

  return { headGroup, faceMesh };
}

/**
 * Adds a volumetric open-face hair cap covering back, sides, nape, and top crown
 * without ever clipping through the front face/eye area.
 */
export function addOpenFaceHairShell(
  headGroup: THREE.Group,
  hairMat: THREE.Material,
  napeLengthScale = 1.0,
  highlightMat?: THREE.Material
): void {
  const hairBackShell = new THREE.Mesh(
    new THREE.SphereGeometry(
      0.396,
      36,
      26,
      Math.PI * 0.68,
      Math.PI * 1.64,
      0.04,
      Math.PI * 0.88
    ),
    hairMat
  );
  hairBackShell.position.set(0, 0.305, -0.028);
  hairBackShell.scale.set(1.06, 0.99 * napeLengthScale, 1.07);
  headGroup.add(hairBackShell);

  const hairTopDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.398, 34, 22, 0, Math.PI * 2, 0, Math.PI * 0.44),
    hairMat
  );
  hairTopDome.position.set(0, 0.322, -0.008);
  hairTopDome.scale.set(1.06, 0.99, 1.07);
  headGroup.add(hairTopDome);

  // Subtle side-temple hair volume puffs for fuller 3/4 isometric silhouette
  for (const side of [-1, 1] as const) {
    const sideLock = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 14), hairMat);
    sideLock.scale.set(0.68, 1.18, 0.92);
    sideLock.position.set(side * 0.34, 0.31, -0.04);
    sideLock.rotation.z = side * -0.18;
    headGroup.add(sideLock);
  }

  // Stylized anime crown gloss band sitting subtly flush across upper hair dome
  if (highlightMat) {
    const crownHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.335, 0.014, 10, 34, Math.PI * 0.72),
      highlightMat
    );
    crownHalo.rotation.set(Math.PI * 0.46, 0, Math.PI * 0.14);
    crownHalo.position.set(0, 0.56, 0.015);
    crownHalo.scale.set(1.02, 0.94, 0.65);
    headGroup.add(crownHalo);
  }
}

export function createCurvedHairSpike(
  width: number,
  height: number,
  depth: number,
  curveX: number,
  curveZ: number,
  mat: THREE.Material
): THREE.Mesh {
  const geo = new THREE.ConeGeometry(width, height, 10, 6);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const t = THREE.MathUtils.clamp((y + height * 0.5) / height, 0, 1);
    const bend = t * t;
    pos.setXYZ(i, x + curveX * bend, y, z * (depth / width) + curveZ * bend);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

function createSilkyHairStrand(
  w: number,
  len: number,
  thick: number,
  bendX: number,
  bendZ: number,
  mat: THREE.Material
): THREE.Mesh {
  const geo = new THREE.SphereGeometry(1, 14, 14);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const downT = (1 - y) * 0.5;
    const taper = Math.sin(Math.pow(1 - downT, 0.65) * (Math.PI * 0.5));
    const nx = x * w * Math.max(0.14, taper) + bendX * downT * downT;
    const ny = (y - 1) * (len * 0.5);
    const nz = z * thick * Math.max(0.25, taper) + bendZ * downT;
    pos.setXYZ(i, nx, ny, nz);
  }
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mat);
}

export function addStandardAnimeBangs(
  headGroup: THREE.Group,
  hairMat: THREE.Material,
  highlightMat?: THREE.Material
): void {
  // Smooth front crown fringe band bridging hairTopDome seamlessly down to the brow
  const fringeArch = new THREE.Mesh(
    new THREE.SphereGeometry(0.39, 30, 16, Math.PI * 0.14, Math.PI * 0.72, Math.PI * 0.2, Math.PI * 0.23),
    hairMat
  );
  fringeArch.position.set(0, 0.315, 0.01);
  fringeArch.scale.set(1.04, 0.97, 1.05);
  headGroup.add(fringeArch);

  // Layered silky overlapping bangs draping neatly above the eyes + cheek-framing locks
  const bangSpecs: Array<[number, number, number, number, number, number, number, number]> = [
    [-0.27, 0.54, 0.23, 0.092, 0.23, 0.05, -0.055, -0.44],
    [-0.15, 0.585, 0.29, 0.088, 0.19, 0.046, -0.03, -0.22],
    [-0.03, 0.595, 0.315, 0.082, 0.17, 0.044, 0.025, -0.04],
    [0.09, 0.59, 0.305, 0.085, 0.18, 0.045, 0.03, 0.15],
    [0.21, 0.555, 0.26, 0.09, 0.21, 0.048, 0.052, 0.38],
    // Cheek-framing curved temple sideburns (layered left & right)
    [-0.34, 0.44, 0.12, 0.072, 0.33, 0.05, 0.05, -0.6],
    [0.34, 0.44, 0.12, 0.072, 0.33, 0.05, -0.05, 0.6],
  ];
  for (let i = 0; i < bangSpecs.length; i++) {
    const [bx, by, bz, bw, bl, bt, bendX, ry] = bangSpecs[i];
    const mat = i === 2 && highlightMat ? highlightMat : hairMat;
    const strand = createSilkyHairStrand(bw, bl, bt, bendX, 0.045, mat);
    strand.position.set(bx, by, bz);
    strand.rotation.set(-0.22, ry, 0);
    headGroup.add(strand);
  }
}

export function createSculptedLimbSegment(
  topR: number,
  botR: number,
  len: number,
  mat: THREE.Material,
  radialSegs = 20
): THREE.Mesh {
  const pts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(botR * 0.92, len * 0.04),
    new THREE.Vector2(botR, len * 0.22),
    new THREE.Vector2((topR + botR) * 0.52, len * 0.58),
    new THREE.Vector2(topR, len * 0.86),
    new THREE.Vector2(topR * 0.88, len * 0.97),
    new THREE.Vector2(0.001, len),
  ];
  const geo = new THREE.LatheGeometry(pts, radialSegs);
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.y = -len;
  return mesh;
}

export function createSculptedHand(
  handMat: THREE.Material,
  cuffMat: THREE.Material,
  side: -1 | 1,
  gripping = false
): THREE.Group {
  const hand = new THREE.Group();
  const cuff = new THREE.Mesh(new THREE.TorusGeometry(0.046, 0.014, 10, 18), cuffMat);
  cuff.rotation.x = Math.PI / 2;
  cuff.position.y = 0.012;
  hand.add(cuff);

  const palm = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), handMat);
  palm.scale.set(0.95, 1.08, 0.82);
  palm.position.y = -0.036;
  hand.add(palm);

  const thumb = new THREE.Mesh(new THREE.CapsuleGeometry(0.017, 0.034, 6, 10), handMat);
  thumb.position.set(-side * 0.044, -0.034, 0.026);
  thumb.rotation.set(0.5, 0, side * 0.55);
  hand.add(thumb);

  const fingers = new THREE.Mesh(new THREE.CapsuleGeometry(0.032, 0.034, 6, 10), handMat);
  fingers.position.set(0, -0.072, gripping ? 0.02 : 0.006);
  fingers.rotation.set(gripping ? 0.85 : 0.25, 0, Math.PI / 2);
  fingers.scale.set(0.9, 1.1, 0.82);
  hand.add(fingers);

  return hand;
}

export function createSculptedChibiBoot(
  bootMat: THREE.Material,
  soleMat: THREE.Material,
  trimMat: THREE.Material,
  cuffHeight = 0.14
): THREE.Group {
  const boot = new THREE.Group();

  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.068, 0.048, 20), trimMat);
  cuff.position.y = -0.02;
  boot.add(cuff);

  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.067, 0.063, cuffHeight, 20), bootMat);
  shaft.position.y = -cuffHeight * 0.5 - 0.01;
  boot.add(shaft);

  const footLen = 0.178;
  const vamp = new THREE.Mesh(new THREE.SphereGeometry(0.074, 18, 14), bootMat);
  vamp.scale.set(0.92, 0.72, 1.4);
  vamp.position.set(0, -cuffHeight - 0.022, 0.046);
  boot.add(vamp);

  // Subtle sculpted toe-cap accent for crisp silhouette read
  const toeCap = new THREE.Mesh(new THREE.SphereGeometry(0.056, 16, 12), trimMat);
  toeCap.scale.set(0.94, 0.62, 0.9);
  toeCap.position.set(0, -cuffHeight - 0.032, 0.118);
  boot.add(toeCap);

  const soleShape = new THREE.Shape();
  soleShape.moveTo(-0.066, -0.06);
  soleShape.quadraticCurveTo(-0.074, footLen * 0.55, 0, footLen * 0.84);
  soleShape.quadraticCurveTo(0.074, footLen * 0.55, 0.066, -0.06);
  soleShape.quadraticCurveTo(0, -0.088, -0.066, -0.06);
  const soleGeo = new THREE.ExtrudeGeometry(soleShape, {
    depth: 0.028,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  soleGeo.rotateX(Math.PI / 2);
  const sole = new THREE.Mesh(soleGeo, soleMat);
  sole.position.set(0, -cuffHeight - 0.04, 0.015);
  boot.add(sole);

  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.067, 0.012, 8, 20), trimMat);
  strap.rotation.x = Math.PI / 2;
  strap.position.y = -cuffHeight + 0.015;
  boot.add(strap);

  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.024, 0.016), trimMat);
  buckle.position.set(0, -cuffHeight + 0.015, 0.072);
  boot.add(buckle);

  return boot;
}

export function createContouredTorso(
  mat: THREE.Material,
  skinMat: THREE.Material,
  collarMat: THREE.Material,
  slim = false
): THREE.Group {
  const grp = new THREE.Group();
  const wScale = slim ? 0.92 : 1.04;
  const torsoPts = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.165 * wScale, 0.02),
    new THREE.Vector2(0.175 * wScale, 0.14),
    new THREE.Vector2(0.236 * wScale, 0.34),
    new THREE.Vector2(0.218 * wScale, 0.44),
    new THREE.Vector2(0.09, 0.48),
    new THREE.Vector2(0.001, 0.49),
  ];
  const chestMesh = new THREE.Mesh(new THREE.LatheGeometry(torsoPts, 24), mat);
  chestMesh.scale.set(1.02, 1.0, 0.84);
  grp.add(chestMesh);

  const collarRing = new THREE.Mesh(new THREE.TorusGeometry(0.118, 0.026, 10, 24), collarMat);
  collarRing.rotation.x = Math.PI / 2 + 0.18;
  collarRing.position.set(0, 0.43, 0.036);
  grp.add(collarRing);

  // Tailored subtle chest piping/lapel V-seam
  for (const side of [-1, 1] as const) {
    const lapel = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.15, 0.022), collarMat);
    lapel.position.set(side * 0.052 * wScale, 0.34, 0.165);
    lapel.rotation.set(-0.22, side * 0.18, side * 0.36);
    grp.add(lapel);
  }

  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.084, 0.11, 16), skinMat);
  neck.position.y = 0.48;
  grp.add(neck);

  return grp;
}

export function createFlaredSkirt(
  skirtMat: THREE.Material,
  hemTrimMat: THREE.Material,
  topR: number,
  botR: number,
  height: number
): THREE.Group {
  const skirt = new THREE.Group();
  const pts = [
    new THREE.Vector2(botR, 0),
    new THREE.Vector2(THREE.MathUtils.lerp(botR, topR, 0.45), height * 0.48),
    new THREE.Vector2(topR, height),
  ];
  const geo = new THREE.LatheGeometry(pts, 30);
  const mesh = new THREE.Mesh(geo, skirtMat);
  mesh.position.y = -height + 0.08;
  skirt.add(mesh);

  const hem = new THREE.Mesh(new THREE.TorusGeometry(botR, 0.017, 10, 32), hemTrimMat);
  hem.rotation.x = Math.PI / 2;
  hem.position.y = -height + 0.085;
  skirt.add(hem);

  const upperPiping = new THREE.Mesh(
    new THREE.TorusGeometry(THREE.MathUtils.lerp(botR, topR, 0.2), 0.009, 8, 28),
    hemTrimMat
  );
  upperPiping.rotation.x = Math.PI / 2;
  upperPiping.position.y = -height + 0.125;
  skirt.add(upperPiping);
  return skirt;
}

export function createRibbonBow(mat: THREE.Material, scale = 1): THREE.Group {
  const bow = new THREE.Group();
  for (const side of [-1, 1] as const) {
    const loop = new THREE.Mesh(new THREE.SphereGeometry(0.068 * scale, 10, 8), mat);
    loop.scale.set(1.45, 0.85, 0.45);
    loop.position.set(side * 0.075 * scale, 0.01 * scale, 0);
    loop.rotation.z = side * 0.32;
    const tail = new THREE.Mesh(new THREE.ConeGeometry(0.036 * scale, 0.16 * scale, 6), mat);
    tail.scale.set(1.0, 1.0, 0.35);
    tail.position.set(side * 0.045 * scale, -0.095 * scale, -0.01 * scale);
    tail.rotation.z = side * 0.25;
    bow.add(loop, tail);
  }
  const knot = new THREE.Mesh(new THREE.SphereGeometry(0.034 * scale, 8, 8), mat);
  bow.add(knot);
  return bow;
}

export function createFeatheredWing(
  featherMat: THREE.Material,
  goldMat: THREE.Material,
  side: -1 | 1
): THREE.Group {
  const wing = new THREE.Group();
  wing.name = side === -1 ? 'chibi_wingL' : 'chibi_wingR';
  wing.position.set(side * 0.08, 0.35, -0.18);

  // Sculpted gold wing shoulder frame
  const arcCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(side * 0.26, 0.18, -0.06),
    new THREE.Vector3(side * 0.56, 0.32, -0.12),
  ]);
  const spar = new THREE.Mesh(new THREE.TubeGeometry(arcCurve, 10, 0.022, 6, false), goldMat);
  wing.add(spar);

  // Layered sculpted feather blades
  const featherShape = new THREE.Shape();
  featherShape.moveTo(0, 0);
  featherShape.quadraticCurveTo(0.08, -0.18, 0.02, -0.44);
  featherShape.quadraticCurveTo(-0.06, -0.22, -0.02, 0);
  const featherGeo = new THREE.ExtrudeGeometry(featherShape, {
    depth: 0.014,
    bevelEnabled: true,
    bevelThickness: 0.004,
    bevelSize: 0.004,
    bevelSegments: 1,
  });

  const featherSpecs = [
    { x: 0.14, y: 0.09, len: 0.85, rz: 0.35 },
    { x: 0.26, y: 0.17, len: 1.05, rz: 0.48 },
    { x: 0.39, y: 0.24, len: 1.18, rz: 0.62 },
    { x: 0.52, y: 0.29, len: 1.02, rz: 0.78 },
  ];
  for (const f of featherSpecs) {
    const blade = new THREE.Mesh(featherGeo, featherMat);
    blade.position.set(side * f.x, f.y, -0.06);
    blade.scale.set(side * 0.9, f.len, 1);
    blade.rotation.set(0.18, side * -0.12, side * f.rz);
    wing.add(blade);
  }

  return wing;
}
