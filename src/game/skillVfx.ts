import * as THREE from 'three';
import type { SharedHeroAssetBank } from './heroRigVisuals';
import type { Vec3 } from './types';

interface ActiveVfx {
  group: THREE.Group;
  elapsed: number;
  duration: number;
  onUpdate: (t: number, dt: number) => void;
}

function disposeGroupMeshes(group: THREE.Object3D, sharedTextures: ReadonlySet<THREE.Texture>): void {
  group.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (mesh.geometry) {
      mesh.geometry.dispose();
    }
    const mats = Array.isArray(mesh.material) ? mesh.material : mesh.material ? [mesh.material] : [];
    for (const mat of mats) {
      if (!mat) continue;
      const anyMat = mat as THREE.MeshBasicMaterial;
      if (anyMat.map && !sharedTextures.has(anyMat.map)) {
        anyMat.map.dispose();
      }
      mat.dispose();
    }
  });
}

function createSacredRuneTexture(colorCss: string, accentCss: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const cx = 128;
  const cy = 128;

  // Soft outer glow halo
  const grad = ctx.createRadialGradient(cx, cy, 42, cx, cy, 124);
  grad.addColorStop(0, 'rgba(255, 255, 255, 0)');
  grad.addColorStop(0.68, accentCss);
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(cx, cy, 124, 0, Math.PI * 2);
  ctx.fill();

  // Concentric geometric rings
  ctx.strokeStyle = colorCss;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(cx, cy, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, 92, 0, Math.PI * 2);
  ctx.stroke();

  // Hexagram / sacred star glyph
  const drawPolygon = (radius: number, sides: number, rotOffset: number) => {
    ctx.beginPath();
    for (let i = 0; i <= sides; i++) {
      const a = rotOffset + (i / sides) * Math.PI * 2;
      const px = cx + Math.cos(a) * radius;
      const py = cy + Math.sin(a) * radius;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.stroke();
  };
  ctx.lineWidth = 3;
  drawPolygon(90, 3, -Math.PI / 2);
  drawPolygon(90, 3, Math.PI / 2);
  drawPolygon(54, 6, 0);

  // Cardinal rune ticks
  ctx.fillStyle = colorCss;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const tx = cx + Math.cos(a) * 100;
    const ty = cy + Math.sin(a) * 100;
    ctx.beginPath();
    ctx.arc(tx, ty, i % 3 === 0 ? 4 : 2, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createLightRoadTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 256);

  const grad = ctx.createLinearGradient(0, 0, 128, 0);
  grad.addColorStop(0, 'rgba(254, 240, 138, 0)');
  grad.addColorStop(0.18, 'rgba(253, 224, 71, 0.52)');
  grad.addColorStop(0.5, 'rgba(254, 249, 195, 0.86)');
  grad.addColorStop(0.82, 'rgba(253, 224, 71, 0.52)');
  grad.addColorStop(1, 'rgba(254, 240, 138, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 256);

  // Golden border rails
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.fillRect(20, 0, 3, 256);
  ctx.fillRect(105, 0, 3, 256);

  // Repeating sacred chevron glyphs along road
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.9)';
  ctx.lineWidth = 3;
  for (let y = 24; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(34, y + 18);
    ctx.lineTo(64, y);
    ctx.lineTo(94, y + 18);
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(64, y + 36, 7, 0, Math.PI * 2);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function createFeatherGeometry(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(0.09, 0.16, 0.05, 0.36);
  shape.quadraticCurveTo(0, 0.44, 0, 0.46);
  shape.quadraticCurveTo(0, 0.44, -0.05, 0.36);
  shape.quadraticCurveTo(-0.09, 0.16, 0, 0);
  return new THREE.ShapeGeometry(shape, 5);
}

export function createDragonSealTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);

  // Fiery amber radial glow
  const glow = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
  glow.addColorStop(0, 'rgba(254, 249, 195, 0.95)');
  glow.addColorStop(0.38, 'rgba(250, 204, 21, 0.72)');
  glow.addColorStop(0.75, 'rgba(245, 158, 11, 0.25)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(64, 64, 58, 0, Math.PI * 2);
  ctx.fill();

  // Outer flame-etched seal arc
  ctx.strokeStyle = 'rgba(254, 240, 138, 0.85)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(64, 64, 46, 0.2, Math.PI * 1.85);
  ctx.stroke();

  // S-coiled Dragon Rune (Long Ấn glyph)
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = '#fef08a';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(86, 26);
  ctx.bezierCurveTo(44, 18, 34, 52, 66, 64);
  ctx.bezierCurveTo(98, 76, 86, 108, 42, 98);
  ctx.stroke();

  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 4.5;
  ctx.stroke();

  // Dragon crest horns & eye dot at top of S
  ctx.fillStyle = '#fef9c3';
  ctx.beginPath();
  ctx.moveTo(86, 26);
  ctx.lineTo(100, 16);
  ctx.lineTo(92, 34);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  ctx.arc(78, 28, 3, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGroundCrackTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  const dust = ctx.createRadialGradient(128, 128, 12, 128, 128, 120);
  dust.addColorStop(0, 'rgba(251, 191, 36, 0.45)');
  dust.addColorStop(0.45, 'rgba(180, 83, 9, 0.28)');
  dust.addColorStop(1, 'rgba(15, 23, 42, 0)');
  ctx.fillStyle = dust;
  ctx.beginPath();
  ctx.arc(128, 128, 120, 0, Math.PI * 2);
  ctx.fill();

  // Jagged radial cracks
  for (let i = 0; i < 8; i++) {
    const baseAng = (i / 8) * Math.PI * 2 + 0.18;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
    ctx.lineWidth = 4.5;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    let r = 16;
    let a = baseAng;
    for (let seg = 0; seg < 4; seg++) {
      r += 24;
      a += (seg % 2 === 0 ? 1 : -1) * 0.16;
      ctx.lineTo(128 + Math.cos(a) * r, 128 + Math.sin(a) * r);
    }
    ctx.stroke();

    ctx.strokeStyle = 'rgba(254, 240, 138, 0.72)';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGoldenDragonGroup(scale = 1): THREE.Group {
  const dragon = new THREE.Group();
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 32; i++) {
    const u = i / 32;
    const a = u * Math.PI * 3.8;
    const rad = (1.55 * (1 - u * 0.34) + Math.sin(u * Math.PI) * 0.25) * scale;
    pts.push(new THREE.Vector3(Math.cos(a) * rad, (0.28 + u * 3.55) * scale, Math.sin(a) * rad));
  }
  const curve = new THREE.CatmullRomCurve3(pts);

  const bodyMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.94,
  });
  const spine = new THREE.Mesh(new THREE.TubeGeometry(curve, 40, 0.17 * scale, 8, false), bodyMat);
  dragon.add(spine);

  const outerAuraMat = new THREE.MeshBasicMaterial({
    color: 0xf59e0b,
    transparent: true,
    opacity: 0.36,
    depthWrite: false,
  });
  const outerAura = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.28 * scale, 7, false), outerAuraMat);
  dragon.add(outerAura);

  // Dorsal spine ridges along dragon curve
  const ridgeGeo = new THREE.ConeGeometry(0.08 * scale, 0.26 * scale, 4);
  const ridgeMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.92 });
  for (let i = 2; i < pts.length - 3; i += 3) {
    const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
    ridge.position.copy(pts[i]);
    ridge.position.y += 0.14 * scale;
    ridge.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.35;
    dragon.add(ridge);
  }

  // Sculpted Dragon Head at apex
  const tip = pts[pts.length - 1];
  const prev = pts[pts.length - 3];
  const head = new THREE.Group();
  head.position.copy(tip);
  head.lookAt(tip.x + (tip.x - prev.x), tip.y + (tip.y - prev.y) + 0.15 * scale, tip.z + (tip.z - prev.z));

  const snout = new THREE.Mesh(new THREE.ConeGeometry(0.24 * scale, 0.65 * scale, 6), bodyMat);
  snout.rotation.x = Math.PI / 2;
  snout.position.z = 0.22 * scale;
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(0.24 * scale, 0.1 * scale, 0.44 * scale), ridgeMat);
  jaw.position.set(0, -0.1 * scale, 0.16 * scale);
  jaw.rotation.x = 0.24;

  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.05 * scale, 6, 6), eyeMat);
  eyeL.position.set(-0.11 * scale, 0.08 * scale, 0.15 * scale);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.11 * scale;

  const hornGeo = new THREE.ConeGeometry(0.055 * scale, 0.55 * scale, 5);
  const hornL = new THREE.Mesh(hornGeo, ridgeMat);
  hornL.position.set(-0.12 * scale, 0.22 * scale, -0.14 * scale);
  hornL.rotation.set(-0.85, 0, 0.32);
  const hornR = hornL.clone();
  hornR.position.x = 0.12 * scale;
  hornR.rotation.z = -0.32;

  head.add(snout, jaw, eyeL, eyeR, hornL, hornR);
  dragon.add(head);

  return dragon;
}

export function createSacredHaloGroup(scale = 1): THREE.Group {
  const grp = new THREE.Group();
  const outerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.62 * scale, 0.025 * scale, 6, 28),
    new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.88 })
  );
  const innerRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.45 * scale, 0.018 * scale, 6, 24),
    new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.72 })
  );
  // Geometric hex star lines inside halo
  const triMat = new THREE.MeshBasicMaterial({
    color: 0xfef9c3,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
  });
  const hex1 = new THREE.Mesh(new THREE.RingGeometry(0.32 * scale, 0.355 * scale, 3), triMat);
  const hex2 = new THREE.Mesh(new THREE.RingGeometry(0.32 * scale, 0.355 * scale, 3), triMat);
  hex2.rotation.z = Math.PI;
  grp.add(outerRing, innerRing, hex1, hex2);
  return grp;
}

export class SkillVfxManager {
  private readonly parent: THREE.Group;
  private readonly activeVfx: ActiveVfx[] = [];
  private readonly goldRuneTex: THREE.CanvasTexture;
  private readonly purpleRuneTex: THREE.CanvasTexture;
  private readonly pinkRuneTex: THREE.CanvasTexture;
  private readonly lightRoadTex: THREE.CanvasTexture;
  private readonly dragonSealTex: THREE.CanvasTexture;
  private readonly groundCrackTex: THREE.CanvasTexture;
  private readonly assets: SharedHeroAssetBank;
  private readonly sharedTextures: Set<THREE.Texture>;

  constructor(parent: THREE.Group, assets: SharedHeroAssetBank) {
    this.parent = parent;
    this.assets = assets;
    this.goldRuneTex = createSacredRuneTexture('#fef9c3', 'rgba(250, 204, 21, 0.36)');
    this.purpleRuneTex = createSacredRuneTexture('#e9d5ff', 'rgba(168, 85, 247, 0.38)');
    this.pinkRuneTex = createSacredRuneTexture('#fecdd3', 'rgba(244, 114, 182, 0.38)');
    this.lightRoadTex = createLightRoadTexture();
    this.dragonSealTex = createDragonSealTexture();
    this.groundCrackTex = createGroundCrackTexture();
    this.sharedTextures = new Set<THREE.Texture>([
      this.goldRuneTex,
      this.purpleRuneTex,
      this.pinkRuneTex,
      this.lightRoadTex,
      this.dragonSealTex,
      this.groundCrackTex,
      ...assets.sharedTextures,
    ]);
  }

  public clear(): void {
    for (const item of this.activeVfx) {
      this.parent.remove(item.group);
      disposeGroupMeshes(item.group, this.sharedTextures);
    }
    this.activeVfx.length = 0;
  }

  public dispose(): void {
    this.clear();
    for (const tex of this.sharedTextures) {
      tex.dispose();
    }
  }

  public update(dtSec: number): void {
    for (let i = this.activeVfx.length - 1; i >= 0; i--) {
      const item = this.activeVfx[i];
      item.elapsed += dtSec;
      const t = Math.min(1, item.elapsed / item.duration);
      item.onUpdate(t, dtSec);
      if (item.elapsed >= item.duration) {
        this.parent.remove(item.group);
        disposeGroupMeshes(item.group, this.sharedTextures);
        this.activeVfx.splice(i, 1);
      }
    }
  }

  private pushVfx(duration: number, onUpdate: (t: number, dt: number) => void, group = new THREE.Group()): void {
    this.parent.add(group);
    this.activeVfx.push({ group, elapsed: 0, duration, onUpdate });
  }

  /**
   * Basic-attack VFX across all heroes (including Minh Ý's hit-3 TRUE damage piercing spiral lance).
   */
  public spawnBasicAttackVfx(params: {
    templateId: string;
    casterPos: Vec3;
    targetPos: Vec3;
    colorHex: number;
    vfxVariant?: string;
  }): void {
    const { templateId, casterPos, targetPos, colorHex, vfxVariant } = params;

    // Minh Ý 3rd hit: 3ST CHUẨN (Xuyên giáp) - Piercing Spiral Golden-Pink Lance
    if (templateId === 'char_minhy' && vfxVariant === 'MINHY_TRUE_LANCE') {
      const grp = new THREE.Group();
      const dx = targetPos.x - casterPos.x;
      const dz = targetPos.z - casterPos.z;
      const dist = Math.max(1.2, Math.hypot(dx, dz));

      const pivot = new THREE.Group();
      pivot.position.set(casterPos.x, 1.12, casterPos.z);
      pivot.lookAt(targetPos.x, 1.12, targetPos.z);

      const coreMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96 });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, dist, 8), coreMat);
      beam.rotation.x = Math.PI / 2;
      beam.position.z = dist * 0.5;
      pivot.add(beam);

      const spiralPts: THREE.Vector3[] = [];
      for (let i = 0; i <= 20; i++) {
        const u = i / 20;
        const a = u * Math.PI * 6;
        spiralPts.push(new THREE.Vector3(Math.cos(a) * 0.24, Math.sin(a) * 0.24, u * dist));
      }
      const spiralMat = new THREE.MeshBasicMaterial({ color: 0xfb7185, transparent: true, opacity: 0.92 });
      const spiral = new THREE.Mesh(
        new THREE.TubeGeometry(new THREE.CatmullRomCurve3(spiralPts), 24, 0.045, 5, false),
        spiralMat
      );
      pivot.add(spiral);

      const tipMat = new THREE.MeshBasicMaterial({
        map: this.assets.sakuraFlowerTex,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const tip = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 1.15), tipMat);
      tip.position.set(targetPos.x, 1.12, targetPos.z);
      tip.lookAt(casterPos.x, 1.12, casterPos.z);
      grp.add(pivot, tip);

      this.pushVfx(
        0.58,
        (t, dt) => {
          spiral.rotation.z += dt * 16;
          tip.rotation.z -= dt * 8;
          tip.scale.setScalar(0.75 + t * 0.75);
          const fade = t > 0.45 ? (1 - t) / 0.55 : 1;
          coreMat.opacity = 0.96 * fade;
          spiralMat.opacity = 0.92 * fade;
          tipMat.opacity = 0.96 * fade;
        },
        grp
      );
      return;
    }

    // Alan 3rd Long Ấn proc on basic attack: summon coiling Golden Dragon
    if (templateId === 'char_alan' && vfxVariant === 'ALAN_DRAGON') {
      this.spawnAlanSkill1Vfx(casterPos, targetPos, true);
      return;
    }

    // Olivia Basic Attack (Đạn Dược Thuật): glowing mint medical syringe dart + muzzle & hit cross burst
    if (templateId === 'char_olivia') {
      const grp = new THREE.Group();
      const dart = new THREE.Group();
      const tipMat = new THREE.MeshBasicMaterial({ color: 0xa7f3d0, transparent: true, opacity: 0.98 });
      const vialMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.92 });
      const trailMat = new THREE.MeshBasicMaterial({
        color: 0x6ee7b7,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
      });

      const needle = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.34, 8), tipMat);
      needle.rotation.x = Math.PI / 2;
      needle.position.z = 0.24;
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.32, 8), vialMat);
      body.rotation.x = Math.PI / 2;
      const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.12, 0.85, 6), trailMat);
      trail.rotation.x = Math.PI / 2;
      trail.position.z = -0.5;
      dart.add(needle, body, trail);
      dart.position.set(casterPos.x, 1.12, casterPos.z);
      dart.lookAt(targetPos.x, 1.05, targetPos.z);

      const hitRingMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const hitRing = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.56, 20), hitRingMat);
      hitRing.rotation.x = -Math.PI / 2;
      hitRing.position.set(targetPos.x, 0.08, targetPos.z);

      grp.add(dart, hitRing);
      this.pushVfx(
        0.44,
        (t) => {
          const flyT = Math.min(1, t / 0.68);
          const ease = 1 - Math.pow(1 - flyT, 2);
          dart.position.set(
            THREE.MathUtils.lerp(casterPos.x, targetPos.x, ease),
            1.12 + Math.sin(flyT * Math.PI) * 0.16,
            THREE.MathUtils.lerp(casterPos.z, targetPos.z, ease)
          );
          const dartFade = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.2) : 1;
          tipMat.opacity = 0.98 * dartFade;
          vialMat.opacity = 0.92 * dartFade;
          trailMat.opacity = 0.65 * dartFade;

          if (t >= 0.55) {
            const ht = (t - 0.55) / 0.45;
            hitRing.scale.setScalar(0.6 + ht * 1.45);
            hitRingMat.opacity = (1 - ht) * 0.9;
          }
        },
        grp
      );
      this.spawnHealCrossesVfx(targetPos, 0x6ee7b7, 3);
      return;
    }

    // Skai Basic Attack (Xả Đạn Súng Đôi): twin staggered amber/cyan pistol tracer bolts & muzzle sparks
    if (templateId === 'char_skai') {
      this.spawnSkaiDualShotVfx(casterPos, targetPos, 2);
      return;
    }

    // Upmax Basic Attack (Đạn Công Nghệ): crisp cyan energy bolt from compact personal pistol
    if (templateId === 'char_upmax') {
      this.spawnSkaiDualShotVfx(casterPos, targetPos, 1);
      return;
    }

    // Violet Basic Attack (Đạn Hoa Hồng): sleek purple-pink single-pistol tracer shot
    if (templateId === 'char_violet') {
      this.spawnVioletPistolShotVfx(casterPos, targetPos, 1);
      return;
    }

    // Windy Basic Attack (Lưỡi Gió): curved mint-green wind blade crescent
    if (templateId === 'char_windy') {
      this.spawnWindyWindBladeVfx(casterPos, targetPos);
      return;
    }

    // Sakura Basic Attack (Quyền Cước Tốc Độ): rose-gold fist shockwave + fluttering sakura petals
    if (templateId === 'char_sakura') {
      this.spawnSakuraFistStrikeVfx(casterPos, targetPos);
      return;
    }

    const isMelee =
      templateId === 'char_akachi' ||
      templateId === 'char_alan' ||
      templateId === 'char_butterfly' ||
      templateId === 'char_caroline' ||
      templateId === 'char_nahida' ||
      templateId === 'char_raiven' ||
      (templateId === 'char_omega' && vfxVariant !== 'OMEGA_TURRET_SHOT');

    const grp = new THREE.Group();
    if (isMelee) {
      const slashMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const arc = new THREE.Mesh(
        new THREE.RingGeometry(0.65, 1.08, 18, 1, -Math.PI * 0.42, Math.PI * 0.84),
        slashMat
      );
      arc.position.set(targetPos.x, 1.05, targetPos.z);
      arc.rotation.x = -Math.PI * 0.35;
      arc.rotation.z = Math.atan2(targetPos.z - casterPos.z, targetPos.x - casterPos.x);
      grp.add(arc);

      this.pushVfx(
        0.34,
        (t) => {
          arc.scale.setScalar(0.75 + t * 0.65);
          arc.rotation.y = (t - 0.5) * 1.4;
          slashMat.opacity = (1 - t) * 0.92;
        },
        grp
      );
    } else {
      const projTex =
        templateId === 'char_minhy'
          ? this.assets.sakuraFlowerTex
          : templateId === 'char_babara' || templateId === 'char_musa'
            ? this.assets.noteTex
            : templateId === 'char_ayumi'
              ? this.assets.pawTex
              : null;

      const boltMat = new THREE.MeshBasicMaterial({
        color: projTex ? 0xffffff : colorHex,
        map: projTex ?? undefined,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
      });
      const bolt = projTex
        ? new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), boltMat)
        : new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), boltMat);
      const trailMat = new THREE.MeshBasicMaterial({
        color: colorHex,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.13, 0.82, 6), trailMat);
      trail.rotation.x = Math.PI / 2;
      trail.position.z = -0.42;
      const proj = new THREE.Group();
      proj.add(bolt, trail);
      proj.position.set(casterPos.x, 1.15, casterPos.z);
      proj.lookAt(targetPos.x, 1.05, targetPos.z);
      grp.add(proj);

      this.pushVfx(
        0.34,
        (t) => {
          const ease = 1 - Math.pow(1 - t, 2);
          proj.position.set(
            THREE.MathUtils.lerp(casterPos.x, targetPos.x, ease),
            1.1 + Math.sin(t * Math.PI) * 0.24,
            THREE.MathUtils.lerp(casterPos.z, targetPos.z, ease)
          );
          bolt.rotation.z += 0.32;
          if (t > 0.78) {
            const fade = 1 - (t - 0.78) / 0.22;
            boltMat.opacity = fade;
            trailMat.opacity = fade * 0.6;
          }
        },
        grp
      );
    }
  }

  /**
   * Signature per-hero Skill 1 3D VFX.
   */
  public spawnSkill1Vfx(params: {
    templateId: string;
    casterPos: Vec3;
    targetPos: Vec3;
    secondaryPos?: Vec3;
    vfxVariant?: string;
    colorHex: number;
    radius?: number;
    range?: number;
  }): void {
    const { templateId, casterPos, targetPos, secondaryPos, vfxVariant, colorHex, radius = 2.0, range = 8 } = params;

    switch (templateId) {
      case 'char_angela':
        this.spawnAngelaSkill1Vfx(secondaryPos ?? casterPos, targetPos);
        return;
      case 'char_akachi':
        this.spawnAkachiSkill1Vfx(casterPos, targetPos);
        return;
      case 'char_alan':
        this.spawnAlanSkill1Vfx(secondaryPos ?? casterPos, targetPos, vfxVariant === 'ALAN_DRAGON');
        return;
      case 'char_ayumi':
        this.spawnAyumiSkill1Vfx(casterPos, targetPos);
        return;
      case 'char_babara':
        this.spawnBabaraSkill1Vfx(casterPos, targetPos, radius);
        return;
      case 'char_butterfly':
        this.spawnButterflySkill1Vfx(secondaryPos ?? casterPos, targetPos, vfxVariant === 'BUTTERFLY_FIRST');
        return;
      case 'char_captain':
        this.spawnCaptainSkill1Vfx(casterPos, targetPos, range, vfxVariant === 'CAPTAIN_OVERDRIVE');
        return;
      case 'char_caroline':
        this.spawnCarolineSkill1Vfx(secondaryPos ?? casterPos, targetPos);
        return;
      case 'char_koichi':
        this.spawnKoichiSkill1Vfx(casterPos, targetPos);
        return;
      case 'char_minhy':
        if (vfxVariant === 'MINHY_PLACE' || vfxVariant === 'MINHY_RECAST' || vfxVariant === 'MINHY_CHARM') {
          this.spawnMinhySkill1Vfx(secondaryPos ?? casterPos, targetPos, vfxVariant);
        } else {
          this.spawnMinhySakuraSkillVfx(casterPos, targetPos, colorHex, vfxVariant === 'MINHY_TRUE_LANCE');
        }
        return;
      case 'char_musa':
        this.spawnMusaStarfallVfx(targetPos, radius);
        return;
      case 'char_nahida':
        this.spawnNahidaLightSlashVfx(secondaryPos ?? casterPos, targetPos);
        return;
      case 'char_olivia':
        this.spawnOliviaLuckyDartVfx(casterPos, targetPos, vfxVariant);
        return;
      case 'char_raiven':
        this.spawnRaivenJudgementVfx(secondaryPos ?? casterPos, casterPos, targetPos);
        return;
      case 'char_omega':
        if (vfxVariant === 'OMEGA_DEFENSE_TURRET') {
          this.spawnOmegaDefenseTurretVfx(secondaryPos ?? casterPos, targetPos);
        } else {
          this.spawnOmegaDestructionSlamVfx(secondaryPos ?? casterPos, targetPos, radius);
        }
        return;
      case 'char_skai':
        this.spawnSkaiTumbleBarrageVfx(secondaryPos ?? casterPos, casterPos, targetPos, vfxVariant);
        return;
      case 'char_upmax':
        this.spawnUpmaxTurretBarrageVfx(secondaryPos ?? casterPos, targetPos);
        return;
      case 'char_violet':
        this.spawnVioletBarrageVfx(secondaryPos ?? casterPos, casterPos, targetPos, vfxVariant);
        return;
      case 'char_windy':
        this.spawnWindyGaleVfx(casterPos, targetPos, vfxVariant === 'WINDY_GALE_PULL');
        return;
      case 'char_sakura':
        this.spawnSakuraSkill1Vfx(casterPos, targetPos);
        return;
      default: {
        // Fallback radial burst
        const mat = new THREE.MeshBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity: 0.85,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.75, 24), mat);
        ring.rotation.x = -Math.PI / 2;
        ring.position.set(targetPos.x, 0.08, targetPos.z);
        const grp = new THREE.Group();
        grp.add(ring);
        this.pushVfx(
          0.7,
          (t) => {
            ring.scale.setScalar(1 + t * radius);
            mat.opacity = (1 - t) * 0.85;
          },
          grp
        );
      }
    }
  }

  /**
   * Active-Triggered Passive 3D VFX (Ayumi swap, Koichi tactical mine plant, Minh Ý umbrella place/recast).
   */
  public spawnActivePassiveCastVfx(params: {
    templateId: string;
    casterPos: Vec3;
    targetPos: Vec3;
    secondaryPos?: Vec3;
    vfxVariant?: string;
    colorHex: number;
  }): void {
    const { templateId, casterPos, targetPos, secondaryPos, vfxVariant, colorHex } = params;
    if (templateId === 'char_minhy') {
      this.spawnMinhySkill1Vfx(secondaryPos ?? casterPos, targetPos, vfxVariant ?? 'MINHY_PLACE');
      return;
    }
    if (templateId === 'char_ayumi') {
      this.spawnTwinSwapRings(casterPos, targetPos, 0xa855f7, this.purpleRuneTex);
      this.spawnHealCrossesVfx(casterPos, 0x34d399, 5);
      this.spawnHealCrossesVfx(targetPos, 0x34d399, 5);
      return;
    }
    if (templateId === 'char_koichi') {
      const grp = new THREE.Group();
      const mineMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.96 });
      const mine = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.16, 12), mineMat);
      mine.position.set(casterPos.x, 1.15, casterPos.z);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.72, 20), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(targetPos.x, 0.08, targetPos.z);
      grp.add(mine, ring);
      this.pushVfx(
        0.72,
        (t) => {
          const flight = Math.min(1, t / 0.55);
          mine.position.set(
            THREE.MathUtils.lerp(casterPos.x, targetPos.x, flight),
            THREE.MathUtils.lerp(1.15, 0.1, flight) + Math.sin(flight * Math.PI) * 1.1,
            THREE.MathUtils.lerp(casterPos.z, targetPos.z, flight)
          );
          mine.rotation.y += 0.25;
          const landT = Math.max(0, (t - 0.5) / 0.5);
          ring.scale.setScalar(0.6 + landT * 1.5);
          ringMat.opacity = t < 0.5 ? 0.2 : (1 - landT) * 0.92;
          mineMat.opacity = 1 - Math.max(0, (t - 0.7) / 0.3);
        },
        grp
      );
      return;
    }
    if (templateId === 'char_omega') {
      this.spawnOmegaTransformVfx(casterPos, vfxVariant === 'OMEGA_TRANSFORM_DEFENSE');
      return;
    }
    if (templateId === 'char_upmax') {
      this.spawnUpmaxGeniusLeapVfx(casterPos, targetPos);
      return;
    }

    const mat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.75, 24), mat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(targetPos.x, 0.08, targetPos.z);
    const grp = new THREE.Group();
    grp.add(ring);
    this.pushVfx(
      0.7,
      (t) => {
        ring.scale.setScalar(1 + t * 1.6);
        mat.opacity = (1 - t) * 0.85;
      },
      grp
    );
  }

  private spawnMinhySakuraSkillVfx(casterPos: Vec3, targetPos: Vec3, colorHex: number, isTrueHit: boolean): void {
    this.spawnBasicAttackVfx({
      templateId: 'char_minhy',
      casterPos,
      targetPos,
      colorHex,
      vfxVariant: isTrueHit ? 'MINHY_TRUE_LANCE' : undefined,
    });
    const grp = new THREE.Group();
    const runeMat = new THREE.MeshBasicMaterial({
      map: isTrueHit ? this.goldRuneTex : this.pinkRuneTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(isTrueHit ? 3.2 : 2.3, isTrueHit ? 3.2 : 2.3), runeMat);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(targetPos.x, 0.07, targetPos.z);
    grp.add(disc);
    this.pushVfx(
      0.75,
      (t, dt) => {
        disc.rotation.z += dt * 2.8;
        disc.scale.setScalar(0.55 + t * 0.65);
        runeMat.opacity = (1 - t) * 0.92;
      },
      grp
    );
  }

  public spawnPassiveVfx(params: {
    templateId: string;
    passiveKey: string;
    casterPos: Vec3;
    targetPos?: Vec3;
    colorHex: number;
  }): void {
    const { passiveKey, casterPos, targetPos, colorHex } = params;

    if (passiveKey === 'ANGELA_RETRIBUTION') {
      // Phán Quyết Cuối Cùng: radiant golden judgment pillar + shockwave + scattering feathers
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 0, casterPos.z);

      const pillarMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.46,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 1.5, 5.2, 16, 1, true), pillarMat);
      pillar.position.y = 2.6;

      const glyphMat = new THREE.MeshBasicMaterial({
        map: this.goldRuneTex,
        transparent: true,
        opacity: 0.9,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const glyph = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), glyphMat);
      glyph.rotation.x = -Math.PI / 2;
      glyph.position.y = 0.07;

      const waveMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const wave = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.95, 28), waveMat);
      wave.rotation.x = -Math.PI / 2;
      wave.position.y = 0.08;

      const featherGeo = createFeatherGeometry();
      const featherMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      });
      const feathers: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number; rot: number }> = [];
      for (let i = 0; i < 12; i++) {
        const ang = (i / 12) * Math.PI * 2;
        const f = new THREE.Mesh(featherGeo, featherMat);
        f.position.set(Math.cos(ang) * 0.4, 0.5 + (i % 3) * 0.25, Math.sin(ang) * 0.4);
        f.scale.setScalar(0.85);
        grp.add(f);
        feathers.push({
          mesh: f,
          vx: Math.cos(ang) * 3.1,
          vy: 2.2 + (i % 4) * 0.55,
          vz: Math.sin(ang) * 3.1,
          rot: (i % 2 === 0 ? 1 : -1) * 4.5,
        });
      }

      grp.add(pillar, glyph, wave);
      this.pushVfx(
        1.05,
        (t, dt) => {
          pillar.scale.set(1 + t * 0.65, 1 + t * 0.35, 1 + t * 0.65);
          pillarMat.opacity = (1 - t) * 0.46;
          glyph.rotation.z += dt * 1.4;
          glyph.scale.setScalar(0.8 + t * 0.6);
          glyphMat.opacity = (1 - t) * 0.9;
          wave.scale.setScalar(1 + t * 3.8);
          waveMat.opacity = (1 - t) * 0.85;
          featherMat.opacity = 1 - t;
          for (const f of feathers) {
            f.mesh.position.x += f.vx * dt;
            f.mesh.position.y += f.vy * dt;
            f.mesh.position.z += f.vz * dt;
            f.vy -= 2.8 * dt;
            f.mesh.rotation.z += f.rot * dt;
            f.mesh.rotation.x += 2.0 * dt;
          }
        },
        grp
      );
      return;
    }

    if (passiveKey === 'RAIVEN_CONCENTRATION') {
      // Tập Trung: Hào quang miễn kháng cyan & đá vỡ bốc nhẹ quanh Raiven
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 0, casterPos.z);

      const pillarMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 1.05, 3.2, 18, 1, true), pillarMat);
      pillar.position.y = 1.6;

      const waveMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const wave = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.95, 24), waveMat);
      wave.rotation.x = -Math.PI / 2;
      wave.position.y = 0.08;

      const pebbleGeo = new THREE.DodecahedronGeometry(0.11, 0);
      const pebbleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.9, metalness: 0.05 });
      const pebbles: Array<{ mesh: THREE.Mesh; ang: number; baseR: number; spd: number }> = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const p = new THREE.Mesh(pebbleGeo, pebbleMat);
        p.position.set(Math.cos(ang) * 0.85, 0.14, Math.sin(ang) * 0.85);
        grp.add(p);
        pebbles.push({ mesh: p, ang, baseR: 0.85 + (i % 2) * 0.25, spd: 1.4 + (i % 3) * 0.45 });
      }

      grp.add(pillar, wave);
      this.pushVfx(
        0.85,
        (t, dt) => {
          pillar.scale.set(1 + t * 0.4, 1 + t * 0.2, 1 + t * 0.4);
          pillarMat.opacity = (1 - t) * 0.38;
          wave.scale.setScalar(0.8 + t * 2.5);
          waveMat.opacity = (1 - t) * 0.9;
          for (const pb of pebbles) {
            pb.ang += dt * 2.2;
            pb.mesh.position.set(
              Math.cos(pb.ang) * pb.baseR,
              0.14 + Math.sin(t * Math.PI) * pb.spd * 0.7,
              Math.sin(pb.ang) * pb.baseR
            );
            pb.mesh.rotation.x += dt * 4;
            pb.mesh.rotation.y += dt * 3;
          }
        },
        grp
      );
      return;
    }

    if (passiveKey === 'OMEGA_TRANSFORM_DEFENSE' || passiveKey === 'OMEGA_TRANSFORM_DESTRUCTION') {
      this.spawnOmegaTransformVfx(casterPos, passiveKey === 'OMEGA_TRANSFORM_DEFENSE');
      return;
    }

    if (passiveKey === 'SKAI_RUN_AND_GUN') {
      const grp = new THREE.Group();
      const windMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const windRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 22), windMat);
      windRing.rotation.x = -Math.PI / 2;
      windRing.position.set(casterPos.x, 0.1, casterPos.z);
      grp.add(windRing);
      this.pushVfx(
        0.48,
        (t) => {
          windRing.scale.setScalar(0.75 + t * 1.6);
          windMat.opacity = (1 - t) * 0.85;
        },
        grp
      );
      if (targetPos) {
        this.spawnSkaiDualShotVfx(casterPos, targetPos, 2);
      }
      return;
    }

    if (passiveKey === 'VIOLET_GRAPPLE_PURSUIT') {
      this.spawnVioletGrapplePursuitVfx(casterPos, targetPos ?? casterPos);
      return;
    }

    if (passiveKey === 'ALAN_SEAL_HEAL') {
      // Long Ấn kích hoạt: Coiling Golden Dragon + CC-Immune Aura + Green Healing Burst & '+' Motes
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 0, casterPos.z);

      const dragon = createGoldenDragonGroup(0.76);
      grp.add(dragon);

      const healRingMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const healRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.92, 26), healRingMat);
      healRing.rotation.x = -Math.PI / 2;
      healRing.position.y = 0.08;

      const ccRuneMat = new THREE.MeshBasicMaterial({
        map: this.goldRuneTex,
        transparent: true,
        opacity: 0.86,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const ccRune = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), ccRuneMat);
      ccRune.rotation.x = -Math.PI / 2;
      ccRune.position.y = 0.072;

      const plusMat = new THREE.MeshBasicMaterial({
        color: 0x4ade80,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      });
      const plusGroup: Array<{ grp: THREE.Group; ang: number; vy: number }> = [];
      const hBarGeo = new THREE.BoxGeometry(0.24, 0.07, 0.04);
      const vBarGeo = new THREE.BoxGeometry(0.07, 0.24, 0.04);
      for (let i = 0; i < 6; i++) {
        const pg = new THREE.Group();
        pg.add(new THREE.Mesh(hBarGeo, plusMat), new THREE.Mesh(vBarGeo, plusMat));
        const ang = (i / 6) * Math.PI * 2;
        pg.position.set(Math.cos(ang) * 0.72, 0.55 + (i % 3) * 0.25, Math.sin(ang) * 0.72);
        grp.add(pg);
        plusGroup.push({ grp: pg, ang, vy: 1.15 + (i % 2) * 0.4 });
      }

      grp.add(healRing, ccRune);
      this.pushVfx(
        1.05,
        (t, dt) => {
          const fade = t > 0.68 ? (1 - t) / 0.32 : 1;
          dragon.rotation.y += dt * 4.2;
          dragon.position.y = t * 0.35;
          dragon.traverse((o) => {
            const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
            if (m && typeof m.opacity === 'number') {
              m.opacity = Math.min(0.95, (m.color.getHex() === 0xf59e0b ? 0.38 : 0.94) * fade);
            }
          });
          ccRune.rotation.z += dt * 1.8;
          ccRuneMat.opacity = 0.86 * fade;
          healRing.scale.setScalar(0.85 + t * 1.9);
          healRingMat.opacity = (1 - t) * 0.88;
          plusMat.opacity = 0.95 * fade;
          for (const p of plusGroup) {
            p.ang += dt * 1.6;
            p.grp.position.x = Math.cos(p.ang) * 0.82;
            p.grp.position.z = Math.sin(p.ang) * 0.82;
            p.grp.position.y += p.vy * dt;
          }
        },
        grp
      );
      return;
    }

    if (passiveKey === 'AYUMI_SWAP' && targetPos) {
      this.spawnTwinSwapRings(casterPos, targetPos, 0xa855f7, this.purpleRuneTex);
      // Add rising +2HP emerald crosses at rescued ally's old/new coordinates
      this.spawnHealCrossesVfx(casterPos, 0x34d399, 5);
      this.spawnHealCrossesVfx(targetPos, 0x34d399, 5);
      return;
    }

    if (passiveKey === 'NAHIDA_PRAYER') {
      const destinations = targetPos ? [casterPos, targetPos] : [casterPos];
      for (const dest of destinations) {
        const grp = new THREE.Group();
        grp.position.set(dest.x, 0, dest.z);
        const runeMat = new THREE.MeshBasicMaterial({
          map: this.goldRuneTex,
          transparent: true,
          opacity: 0.92,
          depthWrite: false,
          polygonOffset: true,
          polygonOffsetFactor: -1,
          polygonOffsetUnits: -1,
        });
        const rune = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), runeMat);
        rune.rotation.x = -Math.PI / 2;
        rune.position.y = 0.08;

        const shieldDomeMat = new THREE.MeshBasicMaterial({
          color: 0xfde047,
          wireframe: true,
          transparent: true,
          opacity: 0.45,
        });
        const shieldDome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.95, 1), shieldDomeMat);
        shieldDome.position.y = 0.95;

        const pillarMat = new THREE.MeshBasicMaterial({
          color: 0xfef08a,
          transparent: true,
          opacity: 0.34,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.95, 3.4, 14, 1, true), pillarMat);
        pillar.position.y = 1.7;

        grp.add(rune, shieldDome, pillar);
        this.pushVfx(
          0.95,
          (t, dt) => {
            const fade = t > 0.6 ? (1 - t) / 0.4 : 1;
            rune.rotation.z += dt * 2.1;
            rune.scale.setScalar(0.75 + t * 0.55);
            runeMat.opacity = 0.92 * fade;
            shieldDome.rotation.y += dt * 2.4;
            shieldDome.scale.setScalar(0.9 + Math.sin(t * Math.PI) * 0.2);
            shieldDomeMat.opacity = 0.45 * fade;
            pillar.scale.set(1 + t * 0.3, 1 + t * 0.15, 1 + t * 0.3);
            pillarMat.opacity = 0.34 * fade;
          },
          grp
        );
      }
      return;
    }

    if (passiveKey === 'AKACHI_IRON_WILL') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 0, casterPos.z);
      const flareMat = new THREE.MeshBasicMaterial({
        map: this.assets.flameAuraTex,
        color: 0xf97316,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const flare = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), flareMat);
      flare.rotation.x = -Math.PI / 2;
      flare.position.y = 0.08;
      const domeMat = new THREE.MeshBasicMaterial({ color: 0xfde047, wireframe: true, transparent: true, opacity: 0.48 });
      const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.15, 1), domeMat);
      dome.position.y = 1.05;
      grp.add(flare, dome);
      this.pushVfx(
        0.85,
        (t, dt) => {
          flare.rotation.z -= dt * 4.5;
          flare.scale.setScalar(0.8 + t * 0.75);
          flareMat.opacity = (1 - t) * 0.78;
          dome.rotation.y += dt * 3;
          domeMat.opacity = (1 - t) * 0.48;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'BABARA_MELODY') {
      this.spawnHealCrossesVfx(casterPos, 0xfde047, 4);
      if (targetPos) this.spawnHealCrossesVfx(targetPos, 0x34d399, 5);
      return;
    }

    if (passiveKey === 'BUTTERFLY_ASSASSIN') {
      this.spawnButterflySwarmVfx(casterPos, 6, 0x38bdf8);
      this.spawnHealCrossesVfx(casterPos, 0x34d399, 4);
      return;
    }

    if (passiveKey === 'CAPTAIN_SHIELD') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 1.0, casterPos.z);
      const panelMat = new THREE.MeshBasicMaterial({
        map: this.assets.hexShieldTex,
        transparent: true,
        opacity: 0.62,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const front = new THREE.Mesh(new THREE.PlaneGeometry(1.48, 1.48), panelMat);
      front.position.z = 0.88;
      const back = front.clone();
      back.position.z = -0.88;
      grp.add(front, back);
      this.pushVfx(
        0.75,
        (t, dt) => {
          grp.rotation.y += dt * 2.5;
          grp.scale.setScalar(0.85 + t * 0.4);
          panelMat.opacity = (1 - t) * 0.62;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'CAROLINE_EVADE') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 0, casterPos.z);
      const ghostMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.65, depthWrite: false });
      const ghostA = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.3, 1.4, 8), ghostMat);
      ghostA.position.set(-0.6, 0.85, 0);
      const ghostB = ghostA.clone();
      ghostB.position.set(0.6, 0.85, 0);
      grp.add(ghostA, ghostB);
      this.pushVfx(
        0.72,
        (t) => {
          ghostA.position.x = -0.45 - t * 0.65;
          ghostB.position.x = 0.45 + t * 0.65;
          ghostMat.opacity = (1 - t) * 0.65;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'KOICHI_TRAP') {
      const trapPos = targetPos ?? casterPos;
      const grp = new THREE.Group();
      grp.position.set(trapPos.x, 0, trapPos.z);
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.95, side: THREE.DoubleSide, depthWrite: false });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.85, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      const cylMat = new THREE.MeshBasicMaterial({ color: 0x93c5fd, transparent: true, opacity: 0.95 });
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.42, 10), cylMat);
      core.position.y = 0.25;
      grp.add(ring, core);
      this.pushVfx(
        0.85,
        (t) => {
          ring.scale.setScalar(0.8 + t * 2.4);
          ringMat.opacity = (1 - t) * 0.95;
          core.scale.setScalar(1 + t * 1.1);
          cylMat.opacity = (1 - t) * 0.95;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'KOICHI_RELOAD') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 1.45, casterPos.z);
      const mat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.96 });
      const shell = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.34, 8), mat);
      const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), mat);
      tip.position.y = 0.26;
      const ringMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.4, 0.56, 20), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.35;
      grp.add(shell, tip, ring);
      this.pushVfx(
        0.82,
        (t, dt) => {
          shell.rotation.y += dt * 8;
          grp.position.y = 1.45 + t * 0.85;
          mat.opacity = 1 - t;
          ring.scale.setScalar(0.8 + t * 1.2);
          ringMat.opacity = (1 - t) * 0.9;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'MINHY_GUARD') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 1.05, casterPos.z);
      const shieldMat = new THREE.MeshBasicMaterial({
        map: this.assets.yinYangTex,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const shield = new THREE.Mesh(new THREE.CircleGeometry(1.1, 24), shieldMat);
      shield.position.z = 0.65;
      grp.add(shield);
      this.pushVfx(
        0.7,
        (t, dt) => {
          shield.rotation.z += dt * 3.5;
          shield.scale.setScalar(0.8 + t * 0.45);
          shieldMat.opacity = (1 - t) * 0.95;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'MUSA_HARMONY') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 0, casterPos.z);
      const waveMatA = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const waveA = new THREE.Mesh(new THREE.RingGeometry(0.6, 1.05, 32), waveMatA);
      waveA.rotation.x = -Math.PI / 2;
      waveA.position.y = 0.09;

      const waveMatB = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const waveB = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.78, 32), waveMatB);
      waveB.rotation.x = -Math.PI / 2;
      waveB.position.y = 0.22;

      const noteMat = new THREE.MeshBasicMaterial({
        map: this.assets.noteTex,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const notes: Array<{ mesh: THREE.Mesh; ang: number }> = [];
      for (let i = 0; i < 6; i++) {
        const ang = (i / 6) * Math.PI * 2;
        const n = new THREE.Mesh(new THREE.PlaneGeometry(0.48, 0.48), noteMat);
        n.position.set(Math.cos(ang) * 0.7, 0.95, Math.sin(ang) * 0.7);
        grp.add(n);
        notes.push({ mesh: n, ang });
      }
      grp.add(waveA, waveB);

      this.pushVfx(
        0.82,
        (t, dt) => {
          waveA.scale.setScalar(0.85 + t * 6.2);
          waveMatA.opacity = (1 - t) * 0.92;
          waveB.scale.setScalar(0.6 + t * 5.0);
          waveMatB.opacity = (1 - t) * 0.85;
          noteMat.opacity = (1 - t) * 0.94;
          for (const item of notes) {
            item.ang += dt * 2.2;
            const r = 0.75 + t * 5.2;
            item.mesh.position.set(Math.cos(item.ang) * r, 0.95 + Math.sin(t * Math.PI) * 0.45, Math.sin(item.ang) * r);
            item.mesh.rotation.y = -item.ang;
          }
        },
        grp
      );
      return;
    }

    if (passiveKey === 'MUSA_STARFALL_WAVE') {
      this.spawnMusaStarfallVfx(targetPos ?? casterPos, 2.8);
      return;
    }

    if (passiveKey === 'BADGE_SAO_DOI_NGOI') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 0, casterPos.z);
      const domeMat = new THREE.MeshBasicMaterial({
        color: 0xfacc15,
        wireframe: true,
        transparent: true,
        opacity: 0.52,
      });
      const dome = new THREE.Mesh(new THREE.SphereGeometry(1.18, 14, 10), domeMat);
      dome.position.y = 1.05;
      const runeMat = new THREE.MeshBasicMaterial({
        map: this.goldRuneTex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const rune = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 3.0), runeMat);
      rune.rotation.x = -Math.PI / 2;
      rune.position.y = 0.08;
      const haloMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const halo = new THREE.Mesh(new THREE.RingGeometry(0.8, 1.02, 24), haloMat);
      halo.rotation.x = -Math.PI / 2;
      halo.position.y = 1.95;
      grp.add(dome, rune, halo);
      this.pushVfx(
        1.0,
        (t, dt) => {
          dome.rotation.y += dt * 2.2;
          domeMat.opacity = (1 - t) * 0.52;
          rune.rotation.z -= dt * 1.8;
          runeMat.opacity = (1 - t) * 0.88;
          halo.scale.setScalar(0.9 + t * 0.7);
          haloMat.opacity = (1 - t) * 0.85;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'BADGE_HOA_HONG_MAU') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 0, casterPos.z);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xe11d48,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.95, 24), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.08;
      const petalMat = new THREE.MeshBasicMaterial({
        color: 0xfb7185,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
      });
      const petals: Array<{ mesh: THREE.Mesh; ang: number; vy: number }> = [];
      const petalGeo = new THREE.PlaneGeometry(0.22, 0.14);
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const p = new THREE.Mesh(petalGeo, petalMat);
        p.position.set(Math.cos(ang) * 0.65, 0.35 + (i % 3) * 0.18, Math.sin(ang) * 0.65);
        grp.add(p);
        petals.push({ mesh: p, ang, vy: 1.4 + (i % 2) * 0.45 });
      }
      grp.add(ring);
      this.pushVfx(
        0.9,
        (t, dt) => {
          ring.scale.setScalar(0.85 + t * 2.1);
          ringMat.opacity = (1 - t) * 0.92;
          petalMat.opacity = 1 - t;
          for (const p of petals) {
            p.ang += dt * 3.2;
            p.mesh.position.x = Math.cos(p.ang) * (0.65 + t * 0.45);
            p.mesh.position.z = Math.sin(p.ang) * (0.65 + t * 0.45);
            p.mesh.position.y += p.vy * dt;
            p.mesh.rotation.x += dt * 4;
          }
        },
        grp
      );
      return;
    }

    if (passiveKey === 'BADGE_NGOC_BANG') {
      const grp = new THREE.Group();
      grp.position.set(casterPos.x, 1.05, casterPos.z);
      const crystalMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        wireframe: true,
        transparent: true,
        opacity: 0.54,
      });
      const prism = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 1), crystalMat);
      const ringMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.65, 0.98, 6), ringMat);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = -0.95;
      grp.add(prism, ring);
      this.pushVfx(
        0.85,
        (t, dt) => {
          prism.rotation.y += dt * 3.4;
          prism.scale.setScalar(0.9 + t * 0.35);
          crystalMat.opacity = (1 - t) * 0.54;
          ring.scale.setScalar(1 + t * 1.4);
          ringMat.opacity = (1 - t) * 0.85;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'BADGE_NHAT_KY_MA_PHAP') {
      const dest = targetPos ?? casterPos;
      const grp = new THREE.Group();
      const orbMat = new THREE.MeshBasicMaterial({
        color: 0xc084fc,
        transparent: true,
        opacity: 0.96,
      });
      const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 12, 12), orbMat);
      orb.position.set(casterPos.x, 1.2, casterPos.z);
      const burstMat = new THREE.MeshBasicMaterial({
        color: 0xa855f7,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const burst = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 22), burstMat);
      burst.rotation.x = -Math.PI / 2;
      burst.position.set(dest.x, 0.1, dest.z);
      grp.add(orb, burst);
      this.pushVfx(
        0.65,
        (t) => {
          const flight = Math.min(1, t / 0.65);
          orb.position.set(
            casterPos.x + (dest.x - casterPos.x) * flight,
            1.2 + Math.sin(flight * Math.PI) * 0.8,
            casterPos.z + (dest.z - casterPos.z) * flight
          );
          orbMat.opacity = t < 0.75 ? 0.96 : Math.max(0, (1 - t) * 4);
          const impactT = Math.max(0, (t - 0.5) / 0.5);
          burst.scale.setScalar(0.5 + impactT * 2.1);
          burstMat.opacity = t < 0.5 ? 0.15 : (1 - impactT) * 0.92;
        },
        grp
      );
      return;
    }

    if (passiveKey === 'OLIVIA_MEDIC_CARE') {
      // Nội tại Y Đức / Chăm sóc: mint-green healing aura rings & rising '+' crosses
      const spots = targetPos && (targetPos.x !== casterPos.x || targetPos.z !== casterPos.z)
        ? [casterPos, targetPos]
        : [casterPos];
      for (const spot of spots) {
        const grp = new THREE.Group();
        grp.position.set(spot.x, 0, spot.z);
        const auraMat = new THREE.MeshBasicMaterial({
          color: 0x34d399,
          transparent: true,
          opacity: 0.88,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const auraRing = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.95, 26), auraMat);
        auraRing.rotation.x = -Math.PI / 2;
        auraRing.position.y = 0.08;

        const crossMat = new THREE.MeshBasicMaterial({
          map: this.assets.medCrossTex,
          transparent: true,
          opacity: 0.95,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const crossSprites: Array<{ m: THREE.Mesh; vy: number }> = [];
        for (let i = 0; i < 4; i++) {
          const a = (i / 4) * Math.PI * 2;
          const sp = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), crossMat);
          sp.position.set(Math.cos(a) * 0.72, 0.55 + (i % 2) * 0.25, Math.sin(a) * 0.72);
          grp.add(sp);
          crossSprites.push({ m: sp, vy: 1.2 + (i % 2) * 0.35 });
        }
        grp.add(auraRing);
        this.pushVfx(
          0.9,
          (t, dt) => {
            auraRing.scale.setScalar(0.85 + t * 1.65);
            auraMat.opacity = (1 - t) * 0.88;
            crossMat.opacity = (1 - t) * 0.95;
            for (const c of crossSprites) {
              c.m.position.y += c.vy * dt;
            }
          },
          grp
        );
      }
      return;
    }

    // Compact signature passive fallback
    const grp = new THREE.Group();
    grp.position.set(casterPos.x, 0, casterPos.z);
    const ringMat = new THREE.MeshBasicMaterial({
      color: colorHex,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.78, 24), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.08;
    grp.add(ring);
    this.pushVfx(
      0.7,
      (t) => {
        ring.scale.setScalar(1 + t * 1.9);
        ringMat.opacity = (1 - t) * 0.9;
      },
      grp
    );
  }

  private spawnHealCrossesVfx(pos: Vec3, colorHex: number, count: number): void {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);
    const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.95, side: THREE.DoubleSide });
    const hGeo = new THREE.BoxGeometry(0.22, 0.065, 0.03);
    const vGeo = new THREE.BoxGeometry(0.065, 0.22, 0.03);
    const crosses: Array<{ m: THREE.Group; vy: number }> = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const g = new THREE.Group();
      g.add(new THREE.Mesh(hGeo, mat), new THREE.Mesh(vGeo, mat));
      g.position.set(Math.cos(a) * 0.65, 0.4 + (i % 3) * 0.22, Math.sin(a) * 0.65);
      grp.add(g);
      crosses.push({ m: g, vy: 1.25 + (i % 2) * 0.35 });
    }
    this.pushVfx(
      0.85,
      (t, dt) => {
        mat.opacity = 1 - t;
        for (const c of crosses) c.m.position.y += c.vy * dt;
      },
      grp
    );
  }

  private spawnButterflySwarmVfx(pos: Vec3, count: number, colorHex: number): void {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);
    const mat = new THREE.MeshBasicMaterial({
      map: this.assets.butterflyWingTex,
      color: colorHex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wg = new THREE.PlaneGeometry(0.26, 0.26);
    const list: Array<{ g: THREE.Group; wL: THREE.Mesh; wR: THREE.Mesh; ang: number; vy: number }> = [];
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const bg = new THREE.Group();
      const wL = new THREE.Mesh(wg, mat);
      wL.position.x = -0.12;
      const wR = new THREE.Mesh(wg, mat);
      wR.position.x = 0.12;
      bg.add(wL, wR);
      bg.position.set(Math.cos(a) * 0.6, 0.6 + (i % 3) * 0.25, Math.sin(a) * 0.6);
      grp.add(bg);
      list.push({ g: bg, wL, wR, ang: a, vy: 1.2 + (i % 3) * 0.3 });
    }
    this.pushVfx(
      0.95,
      (t, dt) => {
        mat.opacity = (1 - t) * 0.95;
        for (let i = 0; i < list.length; i++) {
          const item = list[i];
          item.ang += dt * 3.2;
          const rad = 0.65 + t * 1.15;
          item.g.position.x = Math.cos(item.ang) * rad;
          item.g.position.z = Math.sin(item.ang) * rad;
          item.g.position.y += item.vy * dt;
          item.g.rotation.y = -item.ang;
          const flap = Math.sin(t * 26 + i) * 0.6;
          item.wL.rotation.y = Math.PI - flap;
          item.wR.rotation.y = flap;
        }
      },
      grp
    );
  }

  // === 1. ANGELA: Con Đường Ánh Sáng + Kết Giới Bảo Hộ + Lông Vũ Vàng ===
  private spawnAngelaSkill1Vfx(angelaPos: Vec3, allyPos: Vec3): void {
    const grp = new THREE.Group();

    // A. Con Đường Ánh Sáng (Light Path) connecting Angela to protected ally (or projecting forward on self-cast)
    const dx = allyPos.x - angelaPos.x;
    const dz = allyPos.z - angelaPos.z;
    const dist = Math.hypot(dx, dz);
    const roadMat = new THREE.MeshBasicMaterial({
      map: this.lightRoadTex,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    if (dist > 0.35) {
      const road = new THREE.Mesh(new THREE.PlaneGeometry(1.65, dist + 1.4), roadMat);
      road.rotation.order = 'YXZ';
      road.rotation.x = -Math.PI / 2;
      road.rotation.y = Math.atan2(dx, dz);
      road.position.set((angelaPos.x + allyPos.x) * 0.5, 0.062, (angelaPos.z + allyPos.z) * 0.5);
      grp.add(road);
    } else {
      const forwardSign = angelaPos.x <= 0 ? 1 : -1;
      const road = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 5.2), roadMat);
      road.rotation.order = 'YXZ';
      road.rotation.x = -Math.PI / 2;
      road.rotation.y = forwardSign > 0 ? Math.PI / 2 : -Math.PI / 2;
      road.position.set(angelaPos.x + forwardSign * 1.8, 0.062, angelaPos.z);
      grp.add(road);
    }

    // B. Sacred Golden Ground Rune Circle under protected ally
    const runeMat = new THREE.MeshBasicMaterial({
      map: this.goldRuneTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const runeDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), runeMat);
    runeDisc.rotation.x = -Math.PI / 2;
    runeDisc.position.set(allyPos.x, 0.068, allyPos.z);
    grp.add(runeDisc);

    // C. Kết Giới Bảo Hộ (Golden Geodesic Shield Dome + subtle outer halo)
    const domeGrp = new THREE.Group();
    domeGrp.position.set(allyPos.x, 0.95, allyPos.z);
    const hexFrameMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      wireframe: true,
      transparent: true,
      opacity: 0.56,
    });
    const hexFrame = new THREE.Mesh(new THREE.IcosahedronGeometry(1.36, 1), hexFrameMat);
    const innerGlowMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const innerGlow = new THREE.Mesh(new THREE.SphereGeometry(1.3, 18, 14), innerGlowMat);
    domeGrp.add(hexFrame, innerGlow);
    grp.add(domeGrp);

    // D. Angelic Sacred Halo hovering behind Angela while casting
    const castHalo = createSacredHaloGroup(0.95);
    castHalo.position.set(angelaPos.x, 1.45, angelaPos.z);
    castHalo.lookAt(allyPos.x, 1.45, allyPos.z);
    grp.add(castHalo);

    // E. Floating Golden Feathers rising around both Angela & protected ally
    const featherGeo = createFeatherGeometry();
    const featherMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
    });
    const feathers: Array<{ mesh: THREE.Mesh; baseX: number; baseZ: number; ang: number; speedY: number }> = [];
    for (let i = 0; i < 10; i++) {
      const origin = i < 4 ? angelaPos : allyPos;
      const ang = (i / 10) * Math.PI * 2;
      const r = 0.7 + (i % 3) * 0.25;
      const f = new THREE.Mesh(featherGeo, featherMat);
      f.position.set(origin.x + Math.cos(ang) * r, 0.3 + (i % 4) * 0.25, origin.z + Math.sin(ang) * r);
      f.scale.setScalar(0.8);
      grp.add(f);
      feathers.push({ mesh: f, baseX: origin.x, baseZ: origin.z, ang, speedY: 1.4 + (i % 3) * 0.35 });
    }

    this.pushVfx(
      1.25,
      (t, dt) => {
        const pulse = t < 0.25 ? t / 0.25 : 1 - (t - 0.25) * 0.25;
        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;

        this.lightRoadTex.offset.y -= dt * 1.8;
        roadMat.opacity = 0.84 * fade;

        runeDisc.rotation.z += dt * 1.4;
        runeDisc.scale.setScalar(0.55 + Math.sin(Math.min(1, t * 2) * (Math.PI / 2)) * 0.55);
        runeMat.opacity = 0.88 * fade;

        domeGrp.rotation.y += dt * 1.8;
        const dScale = t < 0.2 ? 0.35 + (t / 0.2) * 0.65 : 1 + Math.sin(t * 9) * 0.03;
        domeGrp.scale.setScalar(dScale);
        hexFrameMat.opacity = 0.56 * fade * pulse;
        innerGlowMat.opacity = 0.14 * fade;

        castHalo.rotation.z += dt * 2.2;
        castHalo.scale.setScalar(0.75 + Math.sin(t * Math.PI) * 0.4);

        featherMat.opacity = 0.95 * fade;
        for (let i = 0; i < feathers.length; i++) {
          const f = feathers[i];
          f.ang += dt * 1.5;
          const rad = 0.85 + Math.sin(t * Math.PI) * 0.35;
          f.mesh.position.x = f.baseX + Math.cos(f.ang) * rad;
          f.mesh.position.z = f.baseZ + Math.sin(f.ang) * rad;
          f.mesh.position.y += f.speedY * dt;
          f.mesh.rotation.y = -f.ang;
          f.mesh.rotation.z = Math.sin(t * 8 + i) * 0.45;
        }
      },
      grp
    );
  }

  // === 2. AKACHI: Liên Hoàn Quyền -> Cước Pháp -> Tất Sát Quyền (3ST + Choáng) ===
  private spawnAkachiSkill1Vfx(center: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();
    const ang = Math.atan2(targetPos.x - center.x, targetPos.z - center.z);

    // Phase 1: Rapid multi-fist golden impact bursts (Liên hoàn quyền)
    const fistMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.88 });
    const fists: Array<{ mesh: THREE.Mesh; offsetX: number; offsetY: number; delay: number }> = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.15, 1), fistMat);
      f.position.set(center.x, 1.05, center.z);
      grp.add(f);
      fists.push({
        mesh: f,
        offsetX: (i % 2 === 0 ? 1 : -1) * 0.35,
        offsetY: 0.9 + (i - 1.5) * 0.16,
        delay: i * 0.08,
      });
    }

    // Phase 2: Golden sweeping high-kick arc (Cước pháp)
    const kickMat = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const kickArc = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.58, 24, 1, -0.3, Math.PI * 1.15), kickMat);
    kickArc.position.set(center.x, 1.15, center.z);
    kickArc.rotation.set(0.35, ang, -0.35);
    grp.add(kickArc);

    // Phase 3: Heavy ground-shattering smash + shockwaves + Stun Halo
    const crackMat = new THREE.MeshBasicMaterial({
      map: this.groundCrackTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), crackMat);
    crack.rotation.x = -Math.PI / 2;
    crack.position.set(center.x, 0.068, center.z);
    grp.add(crack);

    const flameMat = new THREE.MeshBasicMaterial({
      map: this.assets.flameAuraTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const flameRing = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), flameMat);
    flameRing.rotation.x = -Math.PI / 2;
    flameRing.position.set(center.x, 0.08, center.z);
    grp.add(flameRing);

    const stunCrown = new THREE.Group();
    stunCrown.position.set(targetPos.x, 2.25, targetPos.z);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), starMat);
      st.position.set(Math.cos(a) * 0.68, 0, Math.sin(a) * 0.68);
      stunCrown.add(st);
    }
    grp.add(stunCrown);

    this.pushVfx(
      1.15,
      (t, dt) => {
        for (const f of fists) {
          const lt = Math.max(0, Math.min(1, (t - f.delay) / 0.34));
          f.mesh.visible = lt > 0 && lt < 1;
          if (f.mesh.visible) {
            const forward = lt * 1.65;
            f.mesh.position.set(
              center.x + Math.sin(ang) * forward + Math.cos(ang) * f.offsetX,
              f.offsetY,
              center.z + Math.cos(ang) * forward - Math.sin(ang) * f.offsetX
            );
            f.mesh.scale.setScalar(0.85 + lt * 0.65);
          }
        }
        fistMat.opacity = t < 0.5 ? 0.88 : Math.max(0, 1 - (t - 0.5) / 0.2);

        if (t >= 0.26 && t <= 0.75) {
          const kt = (t - 0.26) / 0.49;
          kickMat.opacity = Math.sin(kt * Math.PI) * 0.92;
          kickArc.rotation.z += dt * 11;
          kickArc.scale.setScalar(0.85 + kt * 0.75);
        } else {
          kickMat.opacity = 0;
        }

        if (t >= 0.48) {
          const st = (t - 0.48) / 0.52;
          crack.scale.setScalar(0.65 + st * 0.55);
          crackMat.opacity = (1 - st) * 0.9;
          flameRing.rotation.z -= dt * 5;
          flameRing.scale.setScalar(0.75 + st * 0.82);
          flameMat.opacity = (1 - st) * 0.78;
          stunCrown.rotation.y += dt * 8;
          starMat.opacity = 1 - st;
        }
      },
      grp
    );
  }

  public spawnKnockoutCrackVfx(pos: Vec3, colorHex: number): void {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);

    const crackMat = new THREE.MeshBasicMaterial({
      map: this.groundCrackTex,
      transparent: true,
      opacity: 0.96,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), crackMat);
    crack.rotation.x = -Math.PI / 2;
    crack.position.y = 0.064;

    const dustMat = new THREE.MeshBasicMaterial({
      color: colorHex === 0xfacc15 ? 0xfef08a : 0xfda4af,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const dustRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.98, 28), dustMat);
    dustRing.rotation.x = -Math.PI / 2;
    dustRing.position.y = 0.088;

    const goldRingMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const goldRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.65, 28), goldRingMat);
    goldRing.rotation.x = -Math.PI / 2;
    goldRing.position.y = 0.11;

    // Vertical mobile KO finisher beam pillar
    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.72, 4.6, 16, 1, true), pillarMat);
    pillar.position.y = 2.3;

    // Crossed X-slash finisher flare
    const slashMatA = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const slashMatB = slashMatA.clone();
    slashMatB.color.setHex(0xf43f5e);
    const slashGeo = new THREE.PlaneGeometry(3.1, 0.24);
    const slashA = new THREE.Mesh(slashGeo, slashMatA);
    slashA.position.y = 1.25;
    slashA.rotation.z = Math.PI / 4;
    const slashB = new THREE.Mesh(slashGeo, slashMatB);
    slashB.position.y = 1.25;
    slashB.rotation.z = -Math.PI / 4;

    // Diamond KO crest + 8 radial shatter shards
    const crestMat = new THREE.MeshBasicMaterial({
      color: 0xfacc15,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const crest = new THREE.Mesh(new THREE.OctahedronGeometry(0.36, 0), crestMat);
    crest.position.y = 1.4;

    const shardGeo = new THREE.OctahedronGeometry(0.13, 0);
    const shards: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; vx: number; vy: number; vz: number }> = [];
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 + 0.2;
      const mat = new THREE.MeshBasicMaterial({
        color: i % 2 === 0 ? 0xfacc15 : colorHex,
        transparent: true,
        opacity: 0.94,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(shardGeo, mat);
      mesh.position.set(Math.cos(a) * 0.28, 0.95, Math.sin(a) * 0.28);
      grp.add(mesh);
      shards.push({
        mesh,
        mat,
        vx: Math.cos(a) * (3.2 + (i % 3) * 0.8),
        vy: 3.4 + (i % 2) * 1.4,
        vz: Math.sin(a) * (3.2 + (i % 3) * 0.8),
      });
    }

    grp.add(crack, dustRing, goldRing, pillar, slashA, slashB, crest);
    this.pushVfx(
      1.15,
      (t, dt) => {
        crack.scale.setScalar(0.75 + Math.min(1, t * 2.8) * 0.45);
        crackMat.opacity = t > 0.58 ? (1 - t) / 0.42 : 0.96;

        dustRing.scale.setScalar(1 + t * 2.8);
        dustMat.opacity = (1 - t) * 0.82;

        goldRing.scale.setScalar(1 + t * 3.4);
        goldRingMat.opacity = (1 - t) * 0.9;

        const pillarCurve = t < 0.22 ? t / 0.22 : Math.max(0, 1 - (t - 0.22) / 0.78);
        pillar.scale.set(0.7 + t * 0.9, 0.6 + t * 0.9, 0.7 + t * 0.9);
        pillarMat.opacity = pillarCurve * 0.78;

        const slashCurve = t < 0.14 ? t / 0.14 : Math.max(0, 1 - (t - 0.14) / 0.45);
        const slashExpand = 0.55 + Math.min(1, t * 3.2) * 0.85;
        slashA.scale.set(slashExpand, slashCurve, 1);
        slashB.scale.set(slashExpand, slashCurve, 1);
        slashMatA.opacity = slashCurve * 0.95;
        slashMatB.opacity = slashCurve * 0.92;

        crest.position.y = 1.35 + t * 1.5;
        crest.rotation.y += dt * 6;
        crest.scale.setScalar(Math.max(0.01, (1 - t) * 1.2));
        crestMat.opacity = (1 - t) * 0.95;

        for (const s of shards) {
          s.vy -= 9.5 * dt;
          s.mesh.position.x += s.vx * dt;
          s.mesh.position.y = Math.max(0.08, s.mesh.position.y + s.vy * dt);
          s.mesh.position.z += s.vz * dt;
          s.mesh.rotation.x += dt * 8;
          s.mesh.rotation.z += dt * 6;
          s.mat.opacity = Math.max(0, 1 - t * 1.05);
        }
      },
      grp
    );
  }

  // === 3. ALAN: Lướt Kiếm + Song Kiếm Trảm + Triệu Hồi Long Ấn (3 Seals) ===
  private spawnAlanSkill1Vfx(fromPos: Vec3, toPos: Vec3, withDragon: boolean): void {
    const grp = new THREE.Group();
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const moveDist = Math.hypot(dx, dz);
    const angle = moveDist > 0.15 ? Math.atan2(dx, dz) : toPos.x <= 0 ? Math.PI / 2 : -Math.PI / 2;

    // 1. Lướt kiếm golden dash streak + sand/fire trail
    const streakLen = Math.max(2.6, moveDist + 1.2);
    const streakStartX = moveDist > 0.15 ? (fromPos.x + toPos.x) * 0.5 : toPos.x - Math.sin(angle) * 1.1;
    const streakStartZ = moveDist > 0.15 ? (fromPos.z + toPos.z) * 0.5 : toPos.z - Math.cos(angle) * 1.1;

    const dashRibbonMat = new THREE.MeshBasicMaterial({
      map: this.lightRoadTex,
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dashRibbon = new THREE.Mesh(new THREE.PlaneGeometry(1.35, streakLen), dashRibbonMat);
    dashRibbon.rotation.order = 'YXZ';
    dashRibbon.rotation.x = -Math.PI / 2;
    dashRibbon.rotation.y = angle;
    dashRibbon.position.set(streakStartX, 0.065, streakStartZ);
    grp.add(dashRibbon);

    // 2. Layered Golden Dual-Blade Crescent Slashes (Lướt chém)
    const slashMatA = new THREE.MeshBasicMaterial({
      color: 0xf59e0b,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const slashMatB = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const slashA = new THREE.Mesh(new THREE.RingGeometry(1.05, 1.78, 26, 1, -0.2, Math.PI * 1.25), slashMatA);
    const slashB = new THREE.Mesh(new THREE.RingGeometry(0.9, 1.48, 24, 1, -0.1, Math.PI * 1.15), slashMatB);
    slashA.position.set(toPos.x, 1.05, toPos.z);
    slashB.position.set(toPos.x, 1.08, toPos.z);
    slashA.rotation.set(0.45, angle, 0.42);
    slashB.rotation.set(-0.48, angle, -0.42);
    grp.add(slashA, slashB);

    // 3. Stage 2 (3 Seals): Triệu hồi Long Ấn — Shattered Earth + 3D Coiling Golden Dragon + 3 Seal Runes + Heal Wave
    let dragonGrp: THREE.Group | null = null;
    let crackMesh: THREE.Mesh | null = null;
    let crackMat: THREE.MeshBasicMaterial | null = null;
    let dragonRing: THREE.Mesh | null = null;
    let dragonRingMat: THREE.MeshBasicMaterial | null = null;
    let healWave: THREE.Mesh | null = null;
    let healWaveMat: THREE.MeshBasicMaterial | null = null;
    const sealRunes: Array<{ mesh: THREE.Mesh; ang: number }> = [];
    let sealRuneMat: THREE.MeshBasicMaterial | null = null;
    let stunRing: THREE.Group | null = null;
    let stunStarMat: THREE.MeshBasicMaterial | null = null;

    if (withDragon) {
      crackMat = new THREE.MeshBasicMaterial({
        map: this.groundCrackTex,
        transparent: true,
        opacity: 0.96,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      crackMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), crackMat);
      crackMesh.rotation.x = -Math.PI / 2;
      crackMesh.position.set(toPos.x, 0.068, toPos.z);
      grp.add(crackMesh);

      dragonGrp = createGoldenDragonGroup(1.02);
      dragonGrp.position.set(toPos.x, 0, toPos.z);
      grp.add(dragonGrp);

      dragonRingMat = new THREE.MeshBasicMaterial({
        color: 0xfbbf24,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      dragonRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.38, 28), dragonRingMat);
      dragonRing.rotation.x = -Math.PI / 2;
      dragonRing.position.set(toPos.x, 0.082, toPos.z);
      grp.add(dragonRing);

      healWaveMat = new THREE.MeshBasicMaterial({
        color: 0x34d399,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      healWave = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.82, 24), healWaveMat);
      healWave.rotation.x = -Math.PI / 2;
      healWave.position.set(toPos.x, 0.088, toPos.z);
      grp.add(healWave);

      sealRuneMat = new THREE.MeshBasicMaterial({
        map: this.dragonSealTex,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      for (let i = 0; i < 3; i++) {
        const ang = (i / 3) * Math.PI * 2;
        const sm = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 0.95), sealRuneMat);
        sm.position.set(toPos.x + Math.cos(ang) * 1.45, 1.15 + i * 0.35, toPos.z + Math.sin(ang) * 1.45);
        grp.add(sm);
        sealRunes.push({ mesh: sm, ang });
      }

      // Stun shock crown burst for enemies caught in AOE
      stunRing = new THREE.Group();
      stunRing.position.set(toPos.x, 2.3, toPos.z);
      stunStarMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.92 });
      const haloRing = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.035, 6, 24), stunStarMat);
      haloRing.rotation.x = Math.PI / 2;
      stunRing.add(haloRing);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), stunStarMat);
        st.position.set(Math.cos(a) * 0.85, 0.08, Math.sin(a) * 0.85);
        stunRing.add(st);
      }
      grp.add(stunRing);
    }

    this.pushVfx(
      withDragon ? 1.25 : 0.78,
      (t, dt) => {
        const fade = t > 0.65 ? (1 - t) / 0.35 : 1;
        dashRibbonMat.opacity = 0.88 * (1 - t);

        slashA.rotation.z += dt * 10;
        slashB.rotation.z -= dt * 10;
        const s = 0.82 + t * 1.05;
        slashA.scale.setScalar(s);
        slashB.scale.setScalar(s);
        slashMatA.opacity = (1 - t) * 0.95;
        slashMatB.opacity = (1 - t) * 0.96;

        if (dragonGrp && crackMesh && crackMat && dragonRing && dragonRingMat && healWave && healWaveMat && stunRing && stunStarMat && sealRuneMat) {
          dragonGrp.rotation.y += dt * 4.8;
          dragonGrp.position.y = Math.sin(Math.min(1, t * 1.4) * (Math.PI / 2)) * 0.65;
          dragonGrp.traverse((o) => {
            const m = (o as THREE.Mesh).material as THREE.MeshBasicMaterial | undefined;
            if (m && typeof m.opacity === 'number') {
              m.opacity = (m.color.getHex() === 0xf59e0b ? 0.38 : 0.94) * fade;
            }
          });

          crackMesh.scale.setScalar(0.6 + Math.min(1, t * 3) * 0.55);
          crackMat.opacity = 0.95 * fade;

          dragonRing.scale.setScalar(0.9 + t * 2.8);
          dragonRingMat.opacity = (1 - t) * 0.9;

          healWave.scale.setScalar(0.8 + t * 2.4);
          healWaveMat.opacity = (1 - t) * 0.84;

          sealRuneMat.opacity = 0.96 * fade;
          for (let i = 0; i < sealRunes.length; i++) {
            const sr = sealRunes[i];
            sr.ang += dt * 3.0;
            const r = 1.45 + t * 0.45;
            sr.mesh.position.set(toPos.x + Math.cos(sr.ang) * r, 1.0 + i * 0.35 + t * 0.9, toPos.z + Math.sin(sr.ang) * r);
            sr.mesh.rotation.y = -sr.ang;
          }

          stunRing.rotation.y += dt * 7.5;
          stunStarMat.opacity = (1 - t) * 0.9;
        }
      },
      grp
    );
  }

  // === 4. AYUMI: Ma Pháp Meo Meo (Cầu phép + Dấu chân mèo + Choáng) ===
  private spawnAyumiSkill1Vfx(casterPos: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();

    const orbMat = new THREE.MeshBasicMaterial({ color: 0xd8b4fe, transparent: true, opacity: 0.96 });
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(0.42, 1), orbMat);
    const orbitRingMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0.9 });
    const orbitRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 6, 20), orbitRingMat);
    const proj = new THREE.Group();
    proj.add(orb, orbitRing);
    proj.position.set(casterPos.x, 1.25, casterPos.z);
    grp.add(proj);

    // Floating Cat Pawprints around impact
    const pawMat = new THREE.MeshBasicMaterial({
      map: this.assets.pawTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const paws: Array<{ mesh: THREE.Mesh; ang: number }> = [];
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const pm = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.55), pawMat);
      pm.position.set(targetPos.x + Math.cos(a) * 0.9, 1.0, targetPos.z + Math.sin(a) * 0.9);
      grp.add(pm);
      paws.push({ mesh: pm, ang: a });
    }

    const sealMat = new THREE.MeshBasicMaterial({
      map: this.purpleRuneTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const seal = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.2), sealMat);
    seal.rotation.x = -Math.PI / 2;
    seal.position.set(targetPos.x, 0.07, targetPos.z);
    grp.add(seal);

    const stunStars = new THREE.Group();
    stunStars.position.set(targetPos.x, 2.25, targetPos.z);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, transparent: true, opacity: 0 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.14, 0), starMat);
      st.position.set(Math.cos(a) * 0.58, 0, Math.sin(a) * 0.58);
      stunStars.add(st);
    }
    grp.add(stunStars);

    this.pushVfx(
      1.08,
      (t, dt) => {
        if (t < 0.36) {
          const ft = t / 0.36;
          proj.position.set(
            THREE.MathUtils.lerp(casterPos.x, targetPos.x, ft),
            1.25 + Math.sin(ft * Math.PI) * 0.72,
            THREE.MathUtils.lerp(casterPos.z, targetPos.z, ft)
          );
          orbitRing.rotation.x += dt * 10;
          orbitRing.rotation.y += dt * 8;
        } else {
          proj.visible = false;
          const bt = (t - 0.36) / 0.64;
          seal.rotation.z += dt * 2.4;
          seal.scale.setScalar(0.5 + bt * 0.9);
          sealMat.opacity = (1 - bt) * 0.95;
          pawMat.opacity = (1 - bt) * 0.96;
          for (const p of paws) {
            p.ang += dt * 2.2;
            const r = 0.65 + bt * 1.1;
            p.mesh.position.set(targetPos.x + Math.cos(p.ang) * r, 0.9 + bt * 0.9, targetPos.z + Math.sin(p.ang) * r);
            p.mesh.rotation.y = -p.ang;
          }
          stunStars.rotation.y += dt * 7;
          starMat.opacity = 1 - bt;
        }
      },
      grp
    );
  }

  // === 5. BABARA: Nốt Nhạc Nhảy Múa (3 Bolts -> Khóa Sol & Nốt Khổng Lồ -> Đại Hồi Phục) ===
  private spawnBabaraSkill1Vfx(casterPos: Vec3, targetPos: Vec3, radius: number): void {
    const grp = new THREE.Group();

    // 1. Giant 3D Golden Eighth Note + Floating Treble Clef Halo at target
    const noteMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.96 });
    const noteGrp = new THREE.Group();
    const noteHead = new THREE.Mesh(new THREE.SphereGeometry(0.4, 12, 10), noteMat);
    noteHead.scale.set(1.25, 0.85, 0.85);
    const noteStem = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.4, 8), noteMat);
    noteStem.position.set(0.34, 0.72, 0);
    const noteFlag = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.24, 0.08), noteMat);
    noteFlag.position.set(0.58, 1.28, 0);
    noteFlag.rotation.z = -0.35;
    noteGrp.add(noteHead, noteStem, noteFlag);
    noteGrp.position.set(targetPos.x, 1.8, targetPos.z);

    const clefMat = new THREE.MeshBasicMaterial({
      map: this.assets.clefTex,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const clefBanner = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 1.45), clefMat);
    clefBanner.position.set(targetPos.x, 1.78, targetPos.z);
    grp.add(noteGrp, clefBanner);

    // 2. Slowing Golden Soundwaves at Target + Radiant Team Healing Symphony Dome at Caster
    const waveMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.84,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.5, 0.98, 28), waveMat);
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(targetPos.x, 0.082, targetPos.z);

    const healWaveMat = new THREE.MeshBasicMaterial({
      color: 0x34d399,
      transparent: true,
      opacity: 0.8,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const healWave = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.15, 28), healWaveMat);
    healWave.rotation.x = -Math.PI / 2;
    healWave.position.set(casterPos.x, 0.078, casterPos.z);

    const healDomeMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      wireframe: true,
      transparent: true,
      opacity: 0.3,
    });
    const healDome = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), healDomeMat);
    healDome.position.set(casterPos.x, 1.1, casterPos.z);
    grp.add(wave, healWave, healDome);

    this.spawnHealCrossesVfx(casterPos, 0x34d399, 6);

    this.pushVfx(
      1.18,
      (t, dt) => {
        const fade = t > 0.68 ? (1 - t) / 0.32 : 1;
        noteGrp.rotation.y += dt * 3.8;
        noteGrp.position.y = 1.65 + Math.sin(t * Math.PI * 3) * 0.32;
        noteMat.opacity = 0.92 * fade;

        clefBanner.rotation.y -= dt * 2.2;
        clefBanner.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.3);
        clefMat.opacity = 0.82 * fade;

        wave.scale.setScalar(0.85 + t * (radius + 1.8));
        waveMat.opacity = (1 - t) * 0.84;
        healWave.scale.setScalar(1 + t * 5.2);
        healWaveMat.opacity = (1 - t) * 0.8;
        healDome.rotation.y += dt * 1.5;
        healDome.scale.setScalar(0.8 + t * 0.85);
        healDomeMat.opacity = (1 - t) * 0.3;
      },
      grp
    );
  }

  // === 6. BUTTERFLY: Kiếm Vũ Bóng Đêm (Áp sát -> 3 Trảm Kích Cyan -> Bầy Bướm Băng) ===
  private spawnButterflySkill1Vfx(fromPos: Vec3, toPos: Vec3, isFirstStrike: boolean): void {
    const grp = new THREE.Group();
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const len = Math.max(1.2, Math.hypot(dx, dz));

    const dashMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, depthWrite: false });
    const dash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 1.05, len), dashMat);
    dash.position.set((fromPos.x + toPos.x) * 0.5, 0.95, (fromPos.z + toPos.z) * 0.5);
    dash.lookAt(toPos.x, 0.95, toPos.z);
    grp.add(dash);

    const arcs: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
    const arcCount = isFirstStrike ? 3 : 2;
    for (let i = 0; i < arcCount; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: i === 1 ? 0xe0f2fe : 0x38bdf8,
        transparent: true,
        opacity: 0.96,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const arc = new THREE.Mesh(new THREE.RingGeometry(0.88, 1.55, 24, 1, -0.2, Math.PI * 1.25), mat);
      arc.position.set(toPos.x, 1.05, toPos.z);
      arc.rotation.set((i - 1) * 0.75, i * 1.15, i * 0.85);
      grp.add(arc);
      arcs.push({ mesh: arc, mat });
    }

    this.spawnButterflySwarmVfx(toPos, isFirstStrike ? 8 : 5, 0x7dd3fc);

    this.pushVfx(
      0.86,
      (t, dt) => {
        dashMat.opacity = (1 - t) * 0.72;
        for (let i = 0; i < arcs.length; i++) {
          arcs[i].mesh.rotation.z += dt * (i % 2 === 0 ? 12 : -12);
          arcs[i].mesh.scale.setScalar(0.8 + t * (isFirstStrike ? 1.15 : 0.85));
          arcs[i].mat.opacity = (1 - t) * 0.96;
        }
      },
      grp
    );
  }

  // === 7. CAPTAIN: Đại Bác Laser (Tụ Năng Lượng Lục Giác -> Tia Laser Đa Tầng -> Oanh Tạc Tinh Thể) ===
  private spawnCaptainSkill1Vfx(casterPos: Vec3, targetPos: Vec3, range: number, overdrive: boolean): void {
    const grp = new THREE.Group();
    const beamLen = Math.max(4, range);
    const widthMult = overdrive ? 1.38 : 1.0;

    const beamPivot = new THREE.Group();
    beamPivot.position.set(casterPos.x, 1.08, casterPos.z);
    beamPivot.lookAt(targetPos.x, 1.08, targetPos.z);

    const coreMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.98 });
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.12 * widthMult, 0.12 * widthMult, beamLen, 10), coreMat);
    core.rotation.x = Math.PI / 2;
    core.position.z = beamLen * 0.5;

    const outerMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.44, depthWrite: false });
    const outer = new THREE.Mesh(new THREE.CylinderGeometry(0.34 * widthMult, 0.34 * widthMult, beamLen, 12), outerMat);
    outer.rotation.x = Math.PI / 2;
    outer.position.z = beamLen * 0.5;

    const muzzleMat = new THREE.MeshBasicMaterial({
      map: this.assets.hexShieldTex,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const muzzle = new THREE.Mesh(new THREE.PlaneGeometry(1.38, 1.38), muzzleMat);
    muzzle.position.z = 0.72;
    beamPivot.add(core, outer, muzzle);
    grp.add(beamPivot);

    // Impact crater & jagged ice/energy shards at impact zone
    const shardMat = new THREE.MeshBasicMaterial({ color: 0x67e8f9, transparent: true, opacity: 0.92 });
    const shards: THREE.Mesh[] = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const sh = new THREE.Mesh(new THREE.ConeGeometry(0.18 * widthMult, 0.95 * widthMult, 5), shardMat);
      sh.position.set(targetPos.x + Math.cos(a) * 0.65, 0.45, targetPos.z + Math.sin(a) * 0.65);
      sh.rotation.set(Math.sin(a) * 0.55, 0, -Math.cos(a) * 0.55);
      grp.add(sh);
      shards.push(sh);
    }

    const impactRingMat = new THREE.MeshBasicMaterial({
      color: 0x22d3ee,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const impactRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.92, 6), impactRingMat);
    impactRing.rotation.x = -Math.PI / 2;
    impactRing.position.set(targetPos.x, 0.08, targetPos.z);
    grp.add(impactRing);

    this.pushVfx(
      0.92,
      (t, dt) => {
        const pulse = Math.sin(t * Math.PI);
        core.scale.set(0.65 + pulse * 0.8, 1, 0.65 + pulse * 0.8);
        outer.scale.set(0.75 + pulse * 0.75, 1, 0.75 + pulse * 0.75);
        muzzle.rotation.z += dt * 7;
        const fade = t > 0.6 ? (1 - t) / 0.4 : 1;
        coreMat.opacity = 0.98 * fade;
        outerMat.opacity = 0.44 * fade;
        muzzleMat.opacity = 0.82 * fade;
        shardMat.opacity = 0.92 * fade;
        impactRing.scale.setScalar(0.8 + t * (overdrive ? 2.8 : 2.1));
        impactRingMat.opacity = (1 - t) * 0.9;
      },
      grp
    );
  }

  // === 8. CAROLINE: Vũ Điệu Tử Thần (Dash Hoa Hồng -> Tia Lửa Lưỡi Liềm Hồng & 5 Đạn Chùm) ===
  private spawnCarolineSkill1Vfx(fromPos: Vec3, toPos: Vec3): void {
    const grp = new THREE.Group();
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const dashLen = Math.max(0.8, Math.hypot(dx, dz));
    const baseAngle = Math.atan2(dx, dz);

    const trailMat = new THREE.MeshBasicMaterial({ color: 0xf472b6, transparent: true, opacity: 0.75, depthWrite: false });
    const trail = new THREE.Mesh(new THREE.PlaneGeometry(0.9, dashLen + 0.6), trailMat);
    trail.rotation.order = 'YXZ';
    trail.rotation.x = -Math.PI / 2;
    trail.rotation.y = baseAngle;
    trail.position.set((fromPos.x + toPos.x) * 0.5, 0.07, (fromPos.z + toPos.z) * 0.5);
    grp.add(trail);

    // Sweeping pink muzzle flash crescent + 5 golden shotgun pellet cones
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xf472b6,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const crescent = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.35, 22, 1, -Math.PI * 0.45, Math.PI * 0.9), flashMat);
    crescent.position.set(toPos.x, 1.05, toPos.z);
    crescent.rotation.set(-Math.PI / 2, 0, baseAngle - Math.PI / 2);
    grp.add(crescent);

    const coneMat = new THREE.MeshBasicMaterial({
      color: 0xfef08a,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const pellets: THREE.Mesh[] = [];
    for (let i = -2; i <= 2; i++) {
      const a = baseAngle + i * 0.22;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.14, 2.7, 6), coneMat);
      p.rotation.x = Math.PI / 2;
      p.rotation.z = -a;
      p.position.set(toPos.x + Math.sin(a) * 1.35, 1.02, toPos.z + Math.cos(a) * 1.35);
      grp.add(p);
      pellets.push(p);
    }

    // Scattering Rose Petals
    const petalMat = new THREE.MeshBasicMaterial({
      map: this.assets.rosePetalTex,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const petalRing = new THREE.Group();
    petalRing.position.set(toPos.x, 0.9, toPos.z);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const pet = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), petalMat);
      pet.position.set(Math.cos(a) * 1.35, (i % 3) * 0.35, Math.sin(a) * 1.35);
      pet.rotation.set(0.4, -a, 0.5);
      petalRing.add(pet);
    }
    grp.add(petalRing);

    this.pushVfx(
      0.84,
      (t, dt) => {
        trailMat.opacity = (1 - t) * 0.75;
        crescent.scale.setScalar(0.8 + t * 0.95);
        flashMat.opacity = (1 - t) * 0.94;
        petalRing.rotation.y += dt * 8.5;
        petalRing.scale.setScalar(0.8 + t * 0.95);
        coneMat.opacity = (1 - t) * 0.92;
        petalMat.opacity = (1 - t) * 0.95;
        for (const p of pellets) p.scale.z = 1 + t * 0.7;
      },
      grp
    );
  }

  // === 9. KOICHI: Thiện Xạ (Khóa Tâm Bắn Tỉa + Đạn Vàng Siêu Thanh 4ST) ===
  private spawnKoichiSkill1Vfx(casterPos: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();

    const reticleMat = new THREE.MeshBasicMaterial({
      map: this.assets.reticleTex,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const reticle = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.95), reticleMat);
    reticle.position.set(targetPos.x, 1.15, targetPos.z);
    reticle.lookAt(casterPos.x, 1.15, casterPos.z);
    grp.add(reticle);

    const dx = targetPos.x - casterPos.x;
    const dz = targetPos.z - casterPos.z;
    const dist = Math.max(1, Math.hypot(dx, dz));
    const railMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.96 });
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, dist, 8), railMat);
    rail.position.set((casterPos.x + targetPos.x) * 0.5, 1.12, (casterPos.z + targetPos.z) * 0.5);
    rail.lookAt(targetPos.x, 1.12, targetPos.z);
    rail.rotateX(Math.PI / 2);
    grp.add(rail);

    const bulletMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.98 });
    const bullet = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.48, 8), bulletMat);
    bullet.position.set(casterPos.x, 1.12, casterPos.z);
    bullet.lookAt(targetPos.x, 1.12, targetPos.z);
    bullet.rotateX(Math.PI / 2);
    grp.add(bullet);

    const sonicMat = new THREE.MeshBasicMaterial({
      color: 0x93c5fd,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const sonic = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.54, 20), sonicMat);
    sonic.position.set(casterPos.x + dx * 0.25, 1.12, casterPos.z + dz * 0.25);
    sonic.lookAt(targetPos.x, 1.12, targetPos.z);
    grp.add(sonic);

    this.pushVfx(
      0.84,
      (t, dt) => {
        reticle.rotation.z += dt * 3.8;
        reticle.scale.setScalar(1.25 - t * 0.52);
        reticleMat.opacity = (1 - t) * 0.86;
        const bt = Math.min(1, t / 0.32);
        bullet.position.set(
          THREE.MathUtils.lerp(casterPos.x, targetPos.x, bt),
          1.12,
          THREE.MathUtils.lerp(casterPos.z, targetPos.z, bt)
        );
        bulletMat.opacity = t < 0.45 ? 0.98 : Math.max(0, 1 - (t - 0.45) / 0.35);
        railMat.opacity = t > 0.28 ? Math.max(0, 1 - (t - 0.28) / 0.52) : 0.96;
        sonic.scale.setScalar(0.8 + t * 2.5);
        sonicMat.opacity = (1 - t) * 0.9;
      },
      grp
    );
  }

  // === 10. MINH Ý: Âm Dương Tủy Tán (Đặt Ô Âm Dương -> Hoán Đổi & Bộc Phát Mandala Anh Đào / Mê Hoặc) ===
  private spawnMinhySkill1Vfx(fromPos: Vec3, toPos: Vec3, variant?: string): void {
    const grp = new THREE.Group();

    const glyphMat = new THREE.MeshBasicMaterial({
      map: variant === 'MINHY_PLACE' ? this.assets.yinYangTex : this.pinkRuneTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const glyph = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), glyphMat);
    glyph.rotation.x = -Math.PI / 2;
    glyph.position.set(toPos.x, 0.072, toPos.z);
    grp.add(glyph);

    if (variant === 'MINHY_RECAST' || variant === 'MINHY_CHARM') {
      const originGlyph = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), glyphMat.clone());
      originGlyph.rotation.x = -Math.PI / 2;
      originGlyph.position.set(fromPos.x, 0.072, fromPos.z);
      grp.add(originGlyph);

      // Giant 3D Sakura Mandala Blossom erupting on swap detonation
      const mandalaGroundMat = new THREE.MeshBasicMaterial({
        map: this.assets.sakuraFlowerTex,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mandalaAirMat = new THREE.MeshBasicMaterial({
        map: this.assets.sakuraFlowerTex,
        transparent: true,
        opacity: 0.52,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mandalaA = new THREE.Mesh(new THREE.PlaneGeometry(3.3, 3.3), mandalaGroundMat);
      mandalaA.rotation.x = -Math.PI / 2;
      mandalaA.position.set(toPos.x, 0.14, toPos.z);
      const mandalaB = new THREE.Mesh(new THREE.PlaneGeometry(2.0, 2.0), mandalaAirMat);
      mandalaB.position.set(toPos.x, 1.15, toPos.z);
      grp.add(mandalaA, mandalaB);

      const swirlMat = new THREE.MeshBasicMaterial({
        map: this.assets.sakuraFlowerTex,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const petals = new THREE.Group();
      petals.position.set(toPos.x, 0.95, toPos.z);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.PlaneGeometry(0.32, 0.32), swirlMat);
        p.position.set(Math.cos(a) * 1.45, (i % 4) * 0.32, Math.sin(a) * 1.45);
        p.rotation.set(0.5, -a, 0.4);
        petals.add(p);
      }
      grp.add(petals);

      // Extra Charm Heart burst when >= 3 Sakura stacks trigger Mê Hoặc
      const heartMat = new THREE.MeshBasicMaterial({
        map: this.assets.heartTex,
        transparent: true,
        opacity: variant === 'MINHY_CHARM' ? 0.95 : 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const hearts: Array<{ m: THREE.Mesh; vy: number }> = [];
      if (variant === 'MINHY_CHARM') {
        for (let i = 0; i < 6; i++) {
          const a = (i / 6) * Math.PI * 2;
          const hm = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.4), heartMat);
          hm.position.set(toPos.x + Math.cos(a) * 0.85, 0.8 + (i % 2) * 0.35, toPos.z + Math.sin(a) * 0.85);
          grp.add(hm);
          hearts.push({ m: hm, vy: 1.3 + (i % 3) * 0.35 });
        }
      }

      this.pushVfx(
        1.1,
        (t, dt) => {
          glyph.rotation.z -= dt * 2.5;
          glyphMat.opacity = (1 - t) * 0.9;
          mandalaA.rotation.z += dt * 3.2;
          mandalaB.rotation.z -= dt * 3.2;
          mandalaA.scale.setScalar(0.55 + t * 1.1);
          mandalaB.scale.setScalar(0.55 + t * 0.95);
          mandalaGroundMat.opacity = (1 - t) * 0.88;
          mandalaAirMat.opacity = (1 - t) * 0.52;
          petals.rotation.y -= dt * 7.5;
          petals.scale.setScalar(0.75 + t * 0.95);
          swirlMat.opacity = (1 - t) * 0.9;
          heartMat.opacity = (1 - t) * 0.95;
          for (const h of hearts) {
            h.m.position.y += h.vy * dt;
          }
        },
        grp
      );
    } else {
      this.pushVfx(
        0.85,
        (t, dt) => {
          glyph.rotation.z -= dt * 2.2;
          glyph.scale.setScalar(0.6 + t * 0.55);
          glyphMat.opacity = (1 - t) * 0.95;
        },
        grp
      );
    }
  }

  private spawnTwinSwapRings(posA: Vec3, posB: Vec3, colorHex: number, tex: THREE.Texture): void {
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: colorHex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const rA = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), mat);
    rA.rotation.x = -Math.PI / 2;
    rA.position.set(posA.x, 0.07, posA.z);
    const rB = rA.clone();
    rB.position.set(posB.x, 0.07, posB.z);
    grp.add(rA, rB);

    this.pushVfx(
      0.8,
      (t, dt) => {
        rA.rotation.z += dt * 4;
        rB.rotation.z -= dt * 4;
        rA.scale.setScalar(0.7 + t * 0.65);
        rB.scale.setScalar(0.7 + t * 0.65);
        mat.opacity = (1 - t) * 0.94;
      },
      grp
    );
  }

  // === 11. MUSA: Khúc Hát Sao Trời (Mưa Sao Băng Diện Rộng & Sóng Âm Tinh Tú) ===
  private spawnMusaStarfallVfx(centerPos: Vec3, radius: number): void {
    const grp = new THREE.Group();
    const zoneDiam = Math.max(4.6, radius * 2.1);

    const runeMat = new THREE.MeshBasicMaterial({
      map: this.goldRuneTex,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const runeDisc = new THREE.Mesh(new THREE.PlaneGeometry(zoneDiam, zoneDiam), runeMat);
    runeDisc.rotation.x = -Math.PI / 2;
    runeDisc.position.set(centerPos.x, 0.08, centerPos.z);
    grp.add(runeDisc);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.15, 32), ringMat);
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.set(centerPos.x, 0.09, centerPos.z);
    grp.add(shockRing);

    const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.98 });
    const tailMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.72, depthWrite: false });
    const meteors: Array<{
      pivot: THREE.Group;
      startX: number;
      startY: number;
      startZ: number;
      endX: number;
      endZ: number;
      delay: number;
    }> = [];

    for (let i = 0; i < 7; i++) {
      const ang = (i / 7) * Math.PI * 2 + 0.3;
      const dist = i === 0 ? 0 : 0.9 + (i % 3) * 0.72;
      const endX = centerPos.x + Math.cos(ang) * dist;
      const endZ = centerPos.z + Math.sin(ang) * dist;
      const startX = endX - 2.2;
      const startY = 6.8 + (i % 3) * 1.1;
      const startZ = endZ - 1.6;

      const mPivot = new THREE.Group();
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), starMat);
      const tail = new THREE.Mesh(new THREE.ConeGeometry(0.16, 1.55, 6), tailMat);
      tail.position.set(-0.42, 0.65, -0.3);
      tail.rotation.set(-0.35, 0, -0.5);
      mPivot.add(core, tail);
      mPivot.position.set(startX, startY, startZ);
      grp.add(mPivot);

      meteors.push({
        pivot: mPivot,
        startX,
        startY,
        startZ,
        endX,
        endZ,
        delay: i * 0.06,
      });
    }

    this.pushVfx(
      1.05,
      (t, dt) => {
        runeDisc.rotation.z += dt * 1.8;
        runeMat.opacity = (1 - t) * 0.9;
        shockRing.scale.setScalar(0.8 + t * (zoneDiam * 0.55));
        ringMat.opacity = (1 - t) * 0.88;

        for (const m of meteors) {
          const mt = THREE.MathUtils.clamp((t - m.delay) / 0.45, 0, 1);
          if (mt <= 0) {
            m.pivot.visible = false;
          } else if (mt < 1) {
            m.pivot.visible = true;
            m.pivot.position.set(
              THREE.MathUtils.lerp(m.startX, m.endX, mt),
              THREE.MathUtils.lerp(m.startY, 0.25, mt),
              THREE.MathUtils.lerp(m.startZ, m.endZ, mt)
            );
            m.pivot.rotation.y += dt * 8;
          } else {
            m.pivot.visible = false;
          }
        }
        const fade = t > 0.72 ? (1 - t) / 0.28 : 1;
        starMat.opacity = 0.98 * fade;
        tailMat.opacity = 0.72 * fade;
      },
      grp
    );
  }

  // === 12. NAHIDA: Kiếm Thuật Ánh Sáng (Đòn chớp nhoáng kiếm đơn ánh sáng vàng) ===
  private spawnNahidaLightSlashVfx(fromPos: Vec3, toPos: Vec3): void {
    const grp = new THREE.Group();
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const moveDist = Math.hypot(dx, dz);
    const angle = moveDist > 0.15 ? Math.atan2(dx, dz) : toPos.x <= 0 ? Math.PI / 2 : -Math.PI / 2;

    const streakLen = Math.max(2.4, moveDist + 1.0);
    const midX = moveDist > 0.15 ? (fromPos.x + toPos.x) * 0.5 : toPos.x - Math.sin(angle) * 0.9;
    const midZ = moveDist > 0.15 ? (fromPos.z + toPos.z) * 0.5 : toPos.z - Math.cos(angle) * 0.9;

    const dashMat = new THREE.MeshBasicMaterial({
      map: this.lightRoadTex,
      color: 0xfef08a,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const dashRibbon = new THREE.Mesh(new THREE.PlaneGeometry(1.1, streakLen), dashMat);
    dashRibbon.rotation.order = 'YXZ';
    dashRibbon.rotation.x = -Math.PI / 2;
    dashRibbon.rotation.y = angle;
    dashRibbon.position.set(midX, 0.07, midZ);
    grp.add(dashRibbon);

    const slashMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const slashArc = new THREE.Mesh(new THREE.RingGeometry(0.92, 1.68, 26, 1, -0.25, Math.PI * 1.25), slashMat);
    const slashCore = new THREE.Mesh(new THREE.RingGeometry(1.15, 1.42, 24, 1, -0.15, Math.PI * 1.1), coreMat);
    slashArc.position.set(toPos.x, 1.05, toPos.z);
    slashCore.position.set(toPos.x, 1.08, toPos.z);
    slashArc.rotation.set(0.32, angle, 0.28);
    slashCore.rotation.set(0.32, angle, 0.28);
    grp.add(slashArc, slashCore);

    const featherGeo = createFeatherGeometry();
    const featherMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
    });
    const feathers: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number }> = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const ft = new THREE.Mesh(featherGeo, featherMat);
      ft.position.set(toPos.x, 0.9, toPos.z);
      grp.add(ft);
      feathers.push({
        mesh: ft,
        vx: Math.cos(a) * 2.4,
        vy: 1.8 + (i % 2) * 0.6,
        vz: Math.sin(a) * 2.4,
      });
    }

    this.pushVfx(
      0.72,
      (t, dt) => {
        dashMat.opacity = (1 - t) * 0.9;
        slashArc.scale.setScalar(0.85 + t * 0.65);
        slashCore.scale.setScalar(0.85 + t * 0.72);
        slashArc.rotation.z += dt * 7;
        slashCore.rotation.z += dt * 7;
        const fade = t > 0.45 ? (1 - t) / 0.55 : 1;
        slashMat.opacity = 0.96 * fade;
        coreMat.opacity = 0.95 * fade;
        featherMat.opacity = 0.92 * (1 - t);
        for (const f of feathers) {
          f.mesh.position.x += f.vx * dt;
          f.mesh.position.y += f.vy * dt;
          f.mesh.position.z += f.vz * dt;
          f.vy -= 2.5 * dt;
          f.mesh.rotation.z += dt * 5;
        }
      },
      grp
    );
  }

  // === 13. OLIVIA: Đạn May Mắn (Bắn đạn y học 1ST + ngẫu nhiên Choáng / Tê liệt / Làm chậm) ===
  private spawnOliviaLuckyDartVfx(casterPos: Vec3, targetPos: Vec3, variant?: string): void {
    const grp = new THREE.Group();

    // 1. Muzzle energy ring at Olivia
    const muzzleMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const muzzleRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.42, 18), muzzleMat);
    muzzleRing.position.set(casterPos.x, 1.15, casterPos.z);
    muzzleRing.lookAt(targetPos.x, 1.15, targetPos.z);
    grp.add(muzzleRing);

    // 2. High-speed glowing mint-green medical dart projectile
    const dart = new THREE.Group();
    const tipMat = new THREE.MeshBasicMaterial({ color: 0xd1fae5, transparent: true, opacity: 0.98 });
    const coreMat = new THREE.MeshBasicMaterial({ color: 0x34d399, transparent: true, opacity: 0.95 });
    const trailMat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    });
    const needle = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.44, 10), tipMat);
    needle.rotation.x = Math.PI / 2;
    needle.position.z = 0.28;
    const vial = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.4, 10), coreMat);
    vial.rotation.x = Math.PI / 2;
    const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.17, 1.15, 8), trailMat);
    trail.rotation.x = Math.PI / 2;
    trail.position.z = -0.65;
    dart.add(needle, vial, trail);
    dart.position.set(casterPos.x, 1.15, casterPos.z);
    dart.lookAt(targetPos.x, 1.05, targetPos.z);
    grp.add(dart);

    // 3. Impact mint-gold burst ring & medical target reticle at target
    const impactColor =
      variant === 'OLIVIA_LUCKY_STUN'
        ? 0xfde047
        : variant === 'OLIVIA_LUCKY_SLOW'
          ? 0x38bdf8
          : 0xfef08a;
    const impactRingMat = new THREE.MeshBasicMaterial({
      color: impactColor,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const impactRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.85, 24), impactRingMat);
    impactRing.rotation.x = -Math.PI / 2;
    impactRing.position.set(targetPos.x, 0.08, targetPos.z);

    const reticleMat = new THREE.MeshBasicMaterial({
      map: this.assets.medReticleTex,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const reticle = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), reticleMat);
    reticle.position.set(targetPos.x, 1.08, targetPos.z);
    reticle.lookAt(casterPos.x, 1.08, casterPos.z);
    grp.add(impactRing, reticle);

    // 4. Variant-specific status burst (STUN stars / PARALYZE lightning / SLOW ice crystals)
    const statusGroup = new THREE.Group();
    statusGroup.position.set(targetPos.x, 0, targetPos.z);
    statusGroup.visible = false;
    grp.add(statusGroup);

    const fadeMaterials: THREE.MeshBasicMaterial[] = [];
    if (variant === 'OLIVIA_LUCKY_STUN') {
      const ringMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 });
      const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.98 });
      fadeMaterials.push(ringMat, starMat);
      for (const tilt of [0.28, -0.28]) {
        const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.025, 6, 26), ringMat);
        orbit.rotation.set(Math.PI / 2 + tilt, 0, tilt * 0.6);
        orbit.position.y = 1.92;
        statusGroup.add(orbit);
      }
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
        star.position.set(Math.cos(a) * 0.68, 1.95 + Math.sin(a * 2) * 0.1, Math.sin(a) * 0.68);
        statusGroup.add(star);
      }
    } else if (variant === 'OLIVIA_LUCKY_SLOW') {
      const iceMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const crystalMat = new THREE.MeshBasicMaterial({ color: 0xbae6fd, transparent: true, opacity: 0.95 });
      fadeMaterials.push(iceMat, crystalMat);
      const frostRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.05, 24), iceMat);
      frostRing.rotation.x = -Math.PI / 2;
      frostRing.position.y = 0.09;
      statusGroup.add(frostRing);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const flake = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), crystalMat);
        flake.scale.set(1.1, 0.35, 1.1);
        flake.position.set(Math.cos(a) * 0.82, 1.05 + (i % 2) * 0.3, Math.sin(a) * 0.82);
        statusGroup.add(flake);
      }
    } else {
      // OLIVIA_LUCKY_PARALYZE: golden-yellow & cyan jagged electric lightning arcs
      const boltYellowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96 });
      const boltCyanMat = new THREE.MeshBasicMaterial({ color: 0x22d3ee, transparent: true, opacity: 0.9 });
      fadeMaterials.push(boltYellowMat, boltCyanMat);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const r = 0.88;
        const curve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(Math.cos(a) * 0.18, 1.1, Math.sin(a) * 0.18),
          new THREE.Vector3(Math.cos(a + 0.18) * (r * 0.55), 1.35 + (i % 2) * 0.25, Math.sin(a + 0.18) * (r * 0.55)),
          new THREE.Vector3(Math.cos(a - 0.16) * (r * 0.85), 0.78 + (i % 2) * 0.2, Math.sin(a - 0.16) * (r * 0.85)),
          new THREE.Vector3(Math.cos(a) * (r * 1.18), 1.05, Math.sin(a) * (r * 1.18)),
        ]);
        const bolt = new THREE.Mesh(
          new THREE.TubeGeometry(curve, 12, 0.036, 5, false),
          i % 2 === 0 ? boltYellowMat : boltCyanMat
        );
        statusGroup.add(bolt);
      }
    }

    this.pushVfx(
      1.1,
      (t, dt) => {
        const muzT = Math.min(1, t / 0.28);
        muzzleRing.scale.setScalar(0.6 + muzT * 1.6);
        muzzleMat.opacity = (1 - muzT) * 0.92;

        const flightT = Math.min(1, t / 0.34);
        const ease = 1 - Math.pow(1 - flightT, 2);
        dart.position.set(
          THREE.MathUtils.lerp(casterPos.x, targetPos.x, ease),
          1.15,
          THREE.MathUtils.lerp(casterPos.z, targetPos.z, ease)
        );
        const dartFade = t < 0.34 ? 1 : Math.max(0, 1 - (t - 0.34) / 0.12);
        tipMat.opacity = 0.98 * dartFade;
        coreMat.opacity = 0.95 * dartFade;
        trailMat.opacity = 0.72 * dartFade;

        if (t >= 0.3) {
          const it = (t - 0.3) / 0.7;
          impactRing.scale.setScalar(0.75 + it * 1.9);
          impactRingMat.opacity = (1 - it) * 0.92;
          reticle.scale.setScalar(0.85 + Math.sin(it * Math.PI) * 0.35);
          reticleMat.opacity = (1 - it) * 0.9;

          statusGroup.visible = true;
          statusGroup.rotation.y += dt * (variant === 'OLIVIA_LUCKY_PARALYZE' ? 6.5 : 3.2);
          for (const m of fadeMaterials) {
            m.opacity = (1 - it) * 0.95;
          }
        }
      },
      grp
    );
    this.spawnHealCrossesVfx(targetPos, 0x34d399, 5);
  }

  // === 14. RAIVEN: Nhát Chém Phán Quyết (Hành quân lao tới -> Bổ trọng kiếm nổ đất 3 ST Chuẩn + Choáng) ===
  private spawnRaivenJudgementVfx(fromPos: Vec3, dashPos: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();
    const dx = targetPos.x - fromPos.x;
    const dz = targetPos.z - fromPos.z;
    const dashDist = Math.hypot(dashPos.x - fromPos.x, dashPos.z - fromPos.z);
    const angle =
      dashDist > 0.15
        ? Math.atan2(dashPos.x - fromPos.x, dashPos.z - fromPos.z)
        : Math.hypot(dx, dz) > 0.1
          ? Math.atan2(dx, dz)
          : 0;

    // 1. Cyan Marching Dash Trail (Hành Quân)
    if (dashDist > 0.15) {
      const roadMat = new THREE.MeshBasicMaterial({
        map: this.lightRoadTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(1.25, dashDist + 1.1), roadMat);
      road.rotation.order = 'YXZ';
      road.rotation.x = -Math.PI / 2;
      road.rotation.y = angle;
      road.position.set((fromPos.x + dashPos.x) * 0.5, 0.075, (fromPos.z + dashPos.z) * 0.5);
      grp.add(road);

      this.pushVfx(
        0.72,
        (t) => {
          roadMat.opacity = (1 - t) * 0.9;
        },
        grp
      );
    }

    const impactGrp = new THREE.Group();

    // 2. Massive Overhead Golden Judgement Cleave Crescent
    const cleaveMat = new THREE.MeshBasicMaterial({
      color: 0xfbbf24,
      transparent: true,
      opacity: 0.96,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cleaveCoreMat = new THREE.MeshBasicMaterial({
      color: 0xfef9c3,
      transparent: true,
      opacity: 0.98,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const cleaveArc = new THREE.Mesh(new THREE.RingGeometry(0.95, 2.05, 28, 1, -0.35, Math.PI * 1.2), cleaveMat);
    const cleaveCore = new THREE.Mesh(new THREE.RingGeometry(1.28, 1.72, 26, 1, -0.25, Math.PI * 1.05), cleaveCoreMat);
    cleaveArc.position.set(targetPos.x, 1.45, targetPos.z);
    cleaveCore.position.set(targetPos.x, 1.45, targetPos.z);
    cleaveArc.rotation.set(0, angle + Math.PI / 2, 0.4);
    cleaveCore.rotation.set(0, angle + Math.PI / 2, 0.4);
    impactGrp.add(cleaveArc, cleaveCore);

    // 3. Cracked Earth Decal + Golden Impact Shockwave Ring
    const crackMat = new THREE.MeshBasicMaterial({
      map: this.groundCrackTex,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const crackDisc = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 3.5), crackMat);
    crackDisc.rotation.x = -Math.PI / 2;
    crackDisc.position.set(targetPos.x, 0.068, targetPos.z);

    const shockMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.0, 26), shockMat);
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.set(targetPos.x, 0.085, targetPos.z);
    impactGrp.add(crackDisc, shockRing);

    // 4. Shattered Earth Rock Chunks flying outward on impact
    const rockGeo = new THREE.DodecahedronGeometry(0.16, 0);
    const rockMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.88, metalness: 0.06 });
    const debris: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number }> = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 + 0.25;
      const rk = new THREE.Mesh(rockGeo, rockMat);
      rk.scale.set(1.15, 0.75, 0.9);
      rk.position.set(targetPos.x + Math.cos(a) * 0.35, 0.25, targetPos.z + Math.sin(a) * 0.35);
      impactGrp.add(rk);
      debris.push({
        mesh: rk,
        vx: Math.cos(a) * (2.6 + (i % 2) * 0.9),
        vy: 3.1 + (i % 3) * 0.65,
        vz: Math.sin(a) * (2.6 + (i % 2) * 0.9),
      });
    }

    // 5. Golden Stun Halo & Orbiting Stars over struck target
    const stunGrp = new THREE.Group();
    stunGrp.position.set(targetPos.x, 1.98, targetPos.z);
    const haloMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.92 });
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.96 });
    for (const tilt of [0.28, -0.28]) {
      const orbit = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.025, 6, 26), haloMat);
      orbit.rotation.set(Math.PI / 2 + tilt, 0, tilt * 0.5);
      stunGrp.add(orbit);
    }
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), starMat);
      star.position.set(Math.cos(a) * 0.68, Math.sin(a * 2) * 0.08, Math.sin(a) * 0.68);
      stunGrp.add(star);
    }
    impactGrp.add(stunGrp);

    this.pushVfx(
      1.05,
      (t, dt) => {
        const swingT = Math.min(1, t / 0.38);
        cleaveArc.rotation.z = 1.25 - swingT * 2.15;
        cleaveCore.rotation.z = 1.25 - swingT * 2.15;
        cleaveArc.scale.setScalar(0.88 + swingT * 0.42);
        cleaveCore.scale.setScalar(0.88 + swingT * 0.42);
        const cleaveFade = t > 0.42 ? Math.max(0, 1 - (t - 0.42) / 0.35) : 1;
        cleaveMat.opacity = 0.96 * cleaveFade;
        cleaveCoreMat.opacity = 0.98 * cleaveFade;

        const impactT = Math.max(0, (t - 0.14) / 0.86);
        shockRing.scale.setScalar(0.6 + impactT * 2.8);
        shockMat.opacity = (1 - impactT) * 0.9;
        crackDisc.scale.setScalar(0.75 + Math.min(1, impactT * 2.4) * 0.35);
        crackMat.opacity = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) * 0.92 : 0.92;

        for (const d of debris) {
          d.mesh.position.x += d.vx * dt;
          d.mesh.position.y = Math.max(0.08, d.mesh.position.y + d.vy * dt);
          d.mesh.position.z += d.vz * dt;
          d.vy -= 9.5 * dt;
          d.mesh.rotation.x += dt * 7;
          d.mesh.rotation.y += dt * 5;
        }

        stunGrp.rotation.y += dt * 5.2;
        const stunFade = t > 0.65 ? Math.max(0, 1 - (t - 0.65) / 0.35) : 1;
        haloMat.opacity = 0.92 * stunFade;
        starMat.opacity = 0.96 * stunFade;
      },
      impactGrp
    );
  }

  // === 15. OMEGA: Nội tại Biến Đổi + Chế Độ Hủy Diệt (Càn quét & Hất tung) + Chế Độ Phòng Thủ (Trụ Súng Kiên Cố) ===
  private spawnOmegaTransformVfx(pos: Vec3, toDefense: boolean): void {
    const grp = new THREE.Group();
    grp.position.set(pos.x, 0, pos.z);
    const primary = toDefense ? 0x38bdf8 : 0xf59e0b;

    const hexCageMat = new THREE.MeshBasicMaterial({
      color: primary,
      wireframe: true,
      transparent: true,
      opacity: 0.62,
    });
    const hexCage = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, 1.9, 6), hexCageMat);
    hexCage.position.y = 0.98;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const groundRing = new THREE.Mesh(new THREE.RingGeometry(0.65, 1.05, 6), ringMat);
    groundRing.rotation.x = -Math.PI / 2;
    groundRing.position.y = 0.08;

    const holoMat = new THREE.MeshBasicMaterial({
      map: this.assets.hexShieldTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const holoPanel = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 1.4), holoMat);
    holoPanel.position.set(0, 1.05, 0.72);

    grp.add(hexCage, groundRing, holoPanel);
    this.pushVfx(
      0.72,
      (t, dt) => {
        const fade = t > 0.65 ? (1 - t) / 0.35 : 1;
        hexCage.rotation.y += dt * 4.5;
        hexCage.scale.setScalar(0.85 + Math.sin(t * Math.PI) * 0.3);
        hexCageMat.opacity = 0.62 * fade;
        groundRing.rotation.z -= dt * 3.0;
        groundRing.scale.setScalar(0.8 + t * 1.45);
        ringMat.opacity = (1 - t) * 0.92;
        holoPanel.scale.setScalar(0.75 + t * 0.5);
        holoMat.opacity = 0.85 * fade;
      },
      grp
    );
  }

  private spawnOmegaDestructionSlamVfx(fromPos: Vec3, targetPos: Vec3, radius: number): void {
    const grp = new THREE.Group();
    const dx = targetPos.x - fromPos.x;
    const dz = targetPos.z - fromPos.z;
    const dist = Math.hypot(dx, dz);
    const angle = dist > 0.15 ? Math.atan2(dx, dz) : 0;

    // 1. Jet-thruster boost trail
    if (dist > 0.2) {
      const roadMat = new THREE.MeshBasicMaterial({
        map: this.lightRoadTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(1.35, dist + 1.0), roadMat);
      road.rotation.order = 'YXZ';
      road.rotation.x = -Math.PI / 2;
      road.rotation.y = angle;
      road.position.set((fromPos.x + targetPos.x) * 0.5, 0.075, (fromPos.z + targetPos.z) * 0.5);
      grp.add(road);
      this.pushVfx(
        0.68,
        (t) => {
          roadMat.opacity = (1 - t) * 0.92;
        },
        grp
      );
    }

    // 2. Seismic Cyan-White Knockup Explosion + Earth Crack + Upward Energy Pillars + CC Stars
    const impactGrp = new THREE.Group();
    const crackMat = new THREE.MeshBasicMaterial({
      map: this.groundCrackTex,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 3.8), crackMat);
    crack.rotation.x = -Math.PI / 2;
    crack.position.set(targetPos.x, 0.068, targetPos.z);

    const waveMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const wave = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.05, 26), waveMat);
    wave.rotation.x = -Math.PI / 2;
    wave.position.set(targetPos.x, 0.088, targetPos.z);

    const pillarMat = new THREE.MeshBasicMaterial({
      color: 0xbae6fd,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const knockPillars: Array<{ mesh: THREE.Mesh; speedY: number }> = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.2, 1.5, 8), pillarMat);
      p.position.set(targetPos.x + Math.cos(a) * 0.95, 0.65, targetPos.z + Math.sin(a) * 0.95);
      impactGrp.add(p);
      knockPillars.push({ mesh: p, speedY: 2.2 + (i % 2) * 0.8 });
    }

    const stunGrp = new THREE.Group();
    stunGrp.position.set(targetPos.x, 2.05, targetPos.z);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.94 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2;
      const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), starMat);
      star.position.set(Math.cos(a) * 0.72, 0, Math.sin(a) * 0.72);
      stunGrp.add(star);
    }

    impactGrp.add(crack, wave, stunGrp);
    this.pushVfx(
      1.05,
      (t, dt) => {
        wave.scale.setScalar(0.65 + t * (radius + 1.2));
        waveMat.opacity = (1 - t) * 0.92;
        crack.scale.setScalar(0.75 + Math.min(1, t * 2.5) * 0.35);
        crackMat.opacity = t > 0.62 ? ((1 - t) / 0.38) * 0.94 : 0.94;
        pillarMat.opacity = (1 - t) * 0.85;
        for (const kp of knockPillars) {
          kp.mesh.position.y += kp.speedY * dt;
          kp.mesh.scale.y = 1 + t * 0.9;
        }
        stunGrp.rotation.y += dt * 5.8;
        starMat.opacity = t > 0.65 ? (1 - t) / 0.35 : 0.94;
      },
      impactGrp
    );
  }

  private spawnOmegaDefenseTurretVfx(casterPos: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();

    // 1. Twin holographic bunker hex shields + fortress ring around Omega
    const shieldMat = new THREE.MeshBasicMaterial({
      map: this.assets.hexShieldTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shieldL = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.35), shieldMat);
    shieldL.position.set(casterPos.x - 0.68, 0.82, casterPos.z + 0.62);
    shieldL.rotation.y = 0.32;
    const shieldR = new THREE.Mesh(new THREE.PlaneGeometry(1.25, 1.35), shieldMat);
    shieldR.position.set(casterPos.x + 0.68, 0.82, casterPos.z + 0.62);
    shieldR.rotation.y = -0.32;

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const fortressRing = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.35, 6), ringMat);
    fortressRing.rotation.x = -Math.PI / 2;
    fortressRing.position.set(casterPos.x, 0.085, casterPos.z);

    grp.add(shieldL, shieldR, fortressRing);

    // 2. Shoulder Rail-Cannon cyan beam & target burst if shooting an enemy
    const dx = targetPos.x - casterPos.x;
    const dz = targetPos.z - casterPos.z;
    const shotDist = Math.hypot(dx, dz);
    let beamMat: THREE.MeshBasicMaterial | null = null;
    let impactRing: THREE.Mesh | null = null;
    let impactMat: THREE.MeshBasicMaterial | null = null;

    if (shotDist > 0.35) {
      beamMat = new THREE.MeshBasicMaterial({
        color: 0xbae6fd,
        transparent: true,
        opacity: 0.96,
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, shotDist, 10), beamMat);
      beam.rotation.x = Math.PI / 2;
      const beamPivot = new THREE.Group();
      beamPivot.position.set((casterPos.x + targetPos.x) * 0.5, 1.28, (casterPos.z + targetPos.z) * 0.5);
      beamPivot.lookAt(targetPos.x, 1.28, targetPos.z);
      beamPivot.add(beam);

      impactMat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      impactRing = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.85, 20), impactMat);
      impactRing.rotation.x = -Math.PI / 2;
      impactRing.position.set(targetPos.x, 0.09, targetPos.z);
      grp.add(beamPivot, impactRing);
    }

    this.pushVfx(
      0.95,
      (t, dt) => {
        const fade = t > 0.62 ? (1 - t) / 0.38 : 1;
        shieldMat.opacity = 0.92 * fade;
        shieldL.scale.setScalar(0.92 + Math.sin(t * Math.PI) * 0.22);
        shieldR.scale.setScalar(0.92 + Math.sin(t * Math.PI) * 0.22);
        fortressRing.rotation.z -= dt * 2.1;
        fortressRing.scale.setScalar(0.85 + t * 0.65);
        ringMat.opacity = (1 - t) * 0.9;
        if (beamMat) {
          beamMat.opacity = Math.max(0, 1 - t * 1.8) * 0.96;
        }
        if (impactRing && impactMat) {
          impactRing.scale.setScalar(0.6 + t * 2.2);
          impactMat.opacity = (1 - t) * 0.94;
        }
      },
      grp
    );
  }

  // === 16. SKAI: Súng đôi (Bắn Đôi Linh Hoạt & Mưa Đạn Nhào Lộn 1-2-3 ST) ===
  private spawnSkaiDualShotVfx(casterPos: Vec3, targetPos: Vec3, boltCount: number): void {
    const dx = targetPos.x - casterPos.x;
    const dz = targetPos.z - casterPos.z;
    const len = Math.hypot(dx, dz) || 1;
    const perpX = -dz / len;
    const perpZ = dx / len;

    for (let i = 0; i < boltCount; i++) {
      const side = i % 2 === 0 ? -1 : 1;
      const delayRatio = Math.floor(i / 2) * 0.16;
      const grp = new THREE.Group();

      const flashMat = new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.95,
        side: THREE.DoubleSide,
      });
      const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.18, 0), flashMat);
      flash.position.set(casterPos.x + perpX * side * 0.24, 1.12, casterPos.z + perpZ * side * 0.24);

      const tracerMat = new THREE.MeshBasicMaterial({
        color: i === boltCount - 1 && boltCount >= 5 ? 0x38bdf8 : 0xfbbf24,
        transparent: true,
        opacity: 0.98,
      });
      const tracer = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.055, 0.72, 8), tracerMat);
      tracer.rotation.x = Math.PI / 2;

      const trailMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.7,
        depthWrite: false,
      });
      const trail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.045, 0.85, 6), trailMat);
      trail.rotation.x = Math.PI / 2;
      trail.position.z = -0.52;

      const bullet = new THREE.Group();
      bullet.add(tracer, trail);
      const sx = casterPos.x + perpX * side * 0.24;
      const sz = casterPos.z + perpZ * side * 0.24;
      const tx = targetPos.x + perpX * side * 0.1;
      const tz = targetPos.z + perpZ * side * 0.1;
      bullet.position.set(sx, 1.12, sz);
      bullet.lookAt(tx, 1.05, tz);

      const sparkMat = new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const sparkRing = new THREE.Mesh(new THREE.RingGeometry(0.18, 0.42, 16), sparkMat);
      sparkRing.rotation.x = -Math.PI / 2;
      sparkRing.position.set(tx, 0.09, tz);

      grp.add(flash, bullet, sparkRing);
      this.pushVfx(
        0.42 + delayRatio * 0.4,
        (t) => {
          const lt = Math.max(0, Math.min(1, (t - delayRatio) / (1 - delayRatio)));
          const muzFade = lt < 0.25 ? 1 - lt / 0.25 : 0;
          flash.scale.setScalar(0.8 + lt * 1.4);
          flashMat.opacity = 0.95 * muzFade;

          const flyT = Math.min(1, lt / 0.6);
          bullet.visible = t >= delayRatio;
          bullet.position.set(
            THREE.MathUtils.lerp(sx, tx, flyT),
            1.1 + (i % 2) * 0.06,
            THREE.MathUtils.lerp(sz, tz, flyT)
          );
          const bulletFade = lt > 0.58 ? Math.max(0, 1 - (lt - 0.58) / 0.18) : 1;
          tracerMat.opacity = 0.98 * bulletFade;
          trailMat.opacity = 0.7 * bulletFade;

          if (lt >= 0.55) {
            const ht = (lt - 0.55) / 0.45;
            sparkRing.scale.setScalar(0.6 + ht * 1.4);
            sparkMat.opacity = (1 - ht) * 0.92;
          }
        },
        grp
      );
    }
  }

  private spawnSkaiTumbleBarrageVfx(
    fromPos: Vec3,
    castPos: Vec3,
    targetPos: Vec3,
    vfxVariant?: string
  ): void {
    const cycleStep =
      vfxVariant === 'SKAI_TUMBLE_BARRAGE_3' ? 3 : vfxVariant === 'SKAI_TUMBLE_BARRAGE_2' ? 2 : 1;
    const grp = new THREE.Group();

    // 1. Acrobatic cyan wind evasion cyclone around Skai
    const windMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const windRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.05, 24), windMat);
    windRing.rotation.x = -Math.PI / 2;
    windRing.position.set(castPos.x, 0.12, castPos.z);

    const spiralMat = new THREE.MeshBasicMaterial({
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.82,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const spiral = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.045, 8, 26, Math.PI * 1.4), spiralMat);
    spiral.rotation.x = Math.PI / 2;
    spiral.position.set(castPos.x, 0.95, castPos.z);
    grp.add(windRing, spiral);

    // Tumble trail if Skai flipped away from melee threat
    const dashDist = Math.hypot(castPos.x - fromPos.x, castPos.z - fromPos.z);
    let trailMat: THREE.MeshBasicMaterial | null = null;
    if (dashDist > 0.2) {
      trailMat = new THREE.MeshBasicMaterial({
        map: this.lightRoadTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.86,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const road = new THREE.Mesh(new THREE.PlaneGeometry(1.05, dashDist + 0.8), trailMat);
      road.rotation.order = 'YXZ';
      road.rotation.x = -Math.PI / 2;
      road.rotation.y = Math.atan2(castPos.x - fromPos.x, castPos.z - fromPos.z);
      road.position.set((fromPos.x + castPos.x) * 0.5, 0.075, (fromPos.z + castPos.z) * 0.5);
      grp.add(road);
    }

    // 2. Impact shockwave scaled by 1 -> 2 -> 3 ST sequence
    const shockColor = cycleStep === 3 ? 0xfbbf24 : 0x38bdf8;
    const shockMat = new THREE.MeshBasicMaterial({
      color: shockColor,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shockRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.95, 24), shockMat);
    shockRing.rotation.x = -Math.PI / 2;
    shockRing.position.set(targetPos.x, 0.095, targetPos.z);
    grp.add(shockRing);

    this.pushVfx(
      0.85,
      (t, dt) => {
        windRing.scale.setScalar(0.8 + t * 1.9);
        windMat.opacity = (1 - t) * 0.9;
        spiral.rotation.z += dt * 9.5;
        spiral.position.y = 0.95 + Math.sin(t * Math.PI) * 0.45;
        spiralMat.opacity = (1 - t) * 0.82;
        if (trailMat) {
          trailMat.opacity = (1 - t) * 0.86;
        }
        const hitT = Math.max(0, (t - 0.18) / 0.82);
        shockRing.scale.setScalar(0.65 + hitT * (1.3 + cycleStep * 0.65));
        shockMat.opacity = (1 - hitT) * 0.94;
      },
      grp
    );

    // 3. Fire dual-pistol volley proportional to sequence (2 -> 4 -> 6 rounds!)
    this.spawnSkaiDualShotVfx(castPos, targetPos, cycleStep * 2);
  }

  private spawnUpmaxGeniusLeapVfx(fromPos: Vec3, toPos: Vec3): void {
    const grp = new THREE.Group();

    const makePad = (pos: Vec3, col: number) => {
      const m = new THREE.MeshBasicMaterial({
        color: col,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const r = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.88, 24), m);
      r.rotation.x = -Math.PI / 2;
      r.position.set(pos.x, 0.1, pos.z);
      return { r, m };
    };

    const startPad = makePad(fromPos, 0x06b6d4);
    const endPad = makePad(toPos, 0xfbbf24);
    grp.add(startPad.r, endPad.r);

    const dist = Math.hypot(toPos.x - fromPos.x, toPos.z - fromPos.z);
    let arcMat: THREE.MeshBasicMaterial | null = null;
    if (dist > 0.25) {
      arcMat = new THREE.MeshBasicMaterial({
        map: this.lightRoadTex,
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.88,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const arc = new THREE.Mesh(new THREE.PlaneGeometry(0.9, dist + 0.6), arcMat);
      arc.rotation.order = 'YXZ';
      arc.rotation.x = -Math.PI / 2;
      arc.rotation.y = Math.atan2(toPos.x - fromPos.x, toPos.z - fromPos.z);
      arc.position.set((fromPos.x + toPos.x) * 0.5, 0.085, (fromPos.z + toPos.z) * 0.5);
      grp.add(arc);
    }

    this.pushVfx(
      0.72,
      (t) => {
        startPad.r.scale.setScalar(0.8 + t * 1.4);
        startPad.m.opacity = (1 - t) * 0.92;
        endPad.r.scale.setScalar(0.6 + t * 1.85);
        endPad.m.opacity = (1 - t) * 0.92;
        if (arcMat) arcMat.opacity = (1 - t) * 0.88;
      },
      grp
    );
  }

  private spawnUpmaxTurretBarrageVfx(castPos: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();
    const dx = targetPos.x - castPos.x;
    const dz = targetPos.z - castPos.z;
    const len = Math.max(0.01, Math.hypot(dx, dz));
    const nx = dx / len;
    const nz = dz / len;
    const perpX = -nz;
    const perpZ = nx;

    const turretMats: THREE.MeshBasicMaterial[] = [];
    const beams: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];

    // Twin deployed robot-bike turrets flanking Upmax
    for (const side of [-1, 1] as const) {
      const tx = castPos.x + perpX * side * 0.72 + nx * 0.28;
      const tz = castPos.z + perpZ * side * 0.72 + nz * 0.28;

      const baseMat = new THREE.MeshBasicMaterial({ color: 0x334155, transparent: true, opacity: 0.95 });
      const coreMat = new THREE.MeshBasicMaterial({ color: 0x06b6d4, transparent: true, opacity: 0.98 });
      turretMats.push(baseMat, coreMat);

      const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.42, 12), baseMat);
      pod.position.set(tx, 0.28, tz);
      const cannonHead = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.42), coreMat);
      cannonHead.position.set(tx, 0.56, tz);
      cannonHead.lookAt(targetPos.x, 0.9, targetPos.z);
      grp.add(pod, cannonHead);

      const bDist = Math.max(0.2, Math.hypot(targetPos.x - tx, targetPos.z - tz));
      const beamMat = new THREE.MeshBasicMaterial({
        color: 0x22d3ee,
        transparent: true,
        opacity: 0.96,
      });
      const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.105, bDist, 10), beamMat);
      beam.position.set((tx + targetPos.x) * 0.5, 0.78, (tz + targetPos.z) * 0.5);
      beam.lookAt(targetPos.x, 0.85, targetPos.z);
      beam.rotateX(Math.PI / 2);
      grp.add(beam);
      beams.push({ mesh: beam, mat: beamMat });
    }

    // Impact gear-tech shockwave ring (2 ST turret + 1 ST follow-up)
    const impactMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const impactRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 1.05, 24), impactMat);
    impactRing.rotation.x = -Math.PI / 2;
    impactRing.position.set(targetPos.x, 0.1, targetPos.z);
    grp.add(impactRing);

    this.pushVfx(
      0.95,
      (t) => {
        const beamFade = t < 0.25 ? t / 0.25 : Math.max(0, 1 - (t - 0.25) / 0.55);
        for (const b of beams) {
          b.mesh.scale.set(0.8 + beamFade * 0.45, 1, 0.8 + beamFade * 0.45);
          b.mat.opacity = 0.96 * beamFade;
        }
        const podFade = t > 0.72 ? Math.max(0, 1 - (t - 0.72) / 0.28) : 1;
        for (const tm of turretMats) {
          tm.opacity = 0.95 * podFade;
        }
        const ringT = Math.max(0, (t - 0.18) / 0.82);
        impactRing.scale.setScalar(0.7 + ringT * 2.1);
        impactMat.opacity = (1 - ringT) * 0.94;
      },
      grp
    );

    // Personal blaster follow-up round (+1 ST) staggered slightly after turret volley
    this.spawnSkaiDualShotVfx(castPos, targetPos, 2);
  }

  private spawnVioletPistolShotVfx(casterPos: Vec3, targetPos: Vec3, volleyCount: number): void {
    const dx = targetPos.x - casterPos.x;
    const dz = targetPos.z - casterPos.z;
    const dist = Math.max(0.25, Math.hypot(dx, dz));
    const nx = dx / dist;
    const nz = dz / dist;
    const perpX = -nz;
    const perpZ = nx;

    for (let i = 0; i < volleyCount; i++) {
      const grp = new THREE.Group();
      const spread = volleyCount === 1 ? 0 : (i - (volleyCount - 1) / 2) * 0.22;
      const sx = casterPos.x + perpX * spread;
      const sz = casterPos.z + perpZ * spread;

      const boltMat = new THREE.MeshBasicMaterial({
        color: i === volleyCount - 1 && volleyCount >= 3 ? 0xf472b6 : 0xc084fc,
        transparent: true,
        opacity: 0.96,
      });
      const bolt = new THREE.Mesh(
        new THREE.CylinderGeometry(0.05, 0.025, 0.56 + (volleyCount >= 3 ? 0.2 : 0), 8),
        boltMat
      );
      bolt.rotation.x = Math.PI / 2;
      bolt.position.set(sx, 0.92, sz);
      bolt.lookAt(targetPos.x, 0.92, targetPos.z);
      bolt.rotateX(Math.PI / 2);

      const flashMat = new THREE.MeshBasicMaterial({
        color: 0xf5d0fe,
        transparent: true,
        opacity: 0.92,
      });
      const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 0), flashMat);
      flash.position.set(sx + nx * 0.45, 0.92, sz + nz * 0.45);
      grp.add(bolt, flash);

      this.pushVfx(
        0.34 + i * 0.06,
        (t) => {
          const p = Math.min(1, Math.max(0, (t - i * 0.08) / Math.max(0.4, 1 - i * 0.08)));
          bolt.position.set(
            THREE.MathUtils.lerp(sx, targetPos.x, p),
            0.92,
            THREE.MathUtils.lerp(sz, targetPos.z, p)
          );
          boltMat.opacity = p >= 0.95 ? (1 - p) * 20 : 0.96;
          flash.scale.setScalar(0.5 + (1 - Math.min(1, t * 2.6)) * 1.1);
          flashMat.opacity = Math.max(0, 1 - t * 2.8) * 0.92;
        },
        grp
      );
    }
  }

  private spawnVioletBarrageVfx(
    startPos: Vec3,
    endPos: Vec3,
    targetPos: Vec3,
    vfxVariant?: string
  ): void {
    const cycleStep =
      vfxVariant === 'VIOLET_PISTOL_BARRAGE_3'
        ? 3
        : vfxVariant === 'VIOLET_PISTOL_BARRAGE_2'
          ? 2
          : 1;

    const grp = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: cycleStep === 3 ? 0xf472b6 : 0xa855f7,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const evadeRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.8, 22), ringMat);
    evadeRing.rotation.x = -Math.PI / 2;
    evadeRing.position.set(startPos.x, 0.1, startPos.z);

    const impactMat = new THREE.MeshBasicMaterial({
      color: cycleStep === 3 ? 0xf9a8d4 : 0xc084fc,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const impactRing = new THREE.Mesh(
      new THREE.RingGeometry(0.35 + cycleStep * 0.12, 0.72 + cycleStep * 0.18, 24),
      impactMat
    );
    impactRing.rotation.x = -Math.PI / 2;
    impactRing.position.set(targetPos.x, 0.12, targetPos.z);
    grp.add(evadeRing, impactRing);

    this.pushVfx(
      0.62,
      (t) => {
        evadeRing.scale.setScalar(0.75 + t * 1.45);
        ringMat.opacity = (1 - t) * 0.88;
        const impT = Math.max(0, (t - 0.16) / 0.84);
        impactRing.scale.setScalar(0.65 + impT * (1.2 + cycleStep * 0.4));
        impactMat.opacity = (1 - impT) * 0.94;
      },
      grp
    );

    this.spawnVioletPistolShotVfx(endPos, targetPos, cycleStep);
  }

  private spawnVioletGrapplePursuitVfx(fromPos: Vec3, toPos: Vec3): void {
    const grp = new THREE.Group();
    const dx = toPos.x - fromPos.x;
    const dz = toPos.z - fromPos.z;
    const dist = Math.hypot(dx, dz);

    let cableMat: THREE.MeshBasicMaterial | null = null;
    if (dist > 0.2) {
      cableMat = new THREE.MeshBasicMaterial({
        color: 0xe2e8f0,
        transparent: true,
        opacity: 0.95,
      });
      const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, dist, 6), cableMat);
      cable.position.set((fromPos.x + toPos.x) * 0.5, 0.92, (fromPos.z + toPos.z) * 0.5);
      cable.lookAt(toPos.x, 0.92, toPos.z);
      cable.rotateX(Math.PI / 2);
      grp.add(cable);
    }

    const lsMat = new THREE.MeshBasicMaterial({
      color: 0xec4899,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const lsRing = new THREE.Mesh(new THREE.RingGeometry(0.45, 0.82, 24), lsMat);
    lsRing.rotation.x = -Math.PI / 2;
    lsRing.position.set(toPos.x, 0.12, toPos.z);
    grp.add(lsRing);

    this.pushVfx(
      0.66,
      (t) => {
        if (cableMat) cableMat.opacity = Math.max(0, 1 - t * 1.45) * 0.95;
        lsRing.scale.setScalar(0.75 + t * 1.7);
        lsMat.opacity = (1 - t) * 0.92;
      },
      grp
    );
  }

  private spawnWindyWindBladeVfx(casterPos: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({
      color: 0x6ee7b7,
      transparent: true,
      opacity: 0.94,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const crescent = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.045, 6, 18, Math.PI * 0.85), mat);
    crescent.rotation.x = Math.PI / 2;
    crescent.position.set(casterPos.x, 0.95, casterPos.z);
    crescent.lookAt(targetPos.x, 0.95, targetPos.z);
    grp.add(crescent);

    this.pushVfx(
      0.38,
      (t) => {
        crescent.position.set(
          THREE.MathUtils.lerp(casterPos.x, targetPos.x, t),
          0.95,
          THREE.MathUtils.lerp(casterPos.z, targetPos.z, t)
        );
        crescent.scale.setScalar(0.9 + t * 0.6);
        mat.opacity = (1 - Math.max(0, (t - 0.6) / 0.4)) * 0.94;
      },
      grp
    );
  }

  private spawnWindyGaleVfx(casterPos: Vec3, targetPos: Vec3, isPull: boolean): void {
    const grp = new THREE.Group();
    const ringMat = new THREE.MeshBasicMaterial({
      color: isPull ? 0x2dd4bf : 0x6ee7b7,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring1 = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.68, 24), ringMat);
    ring1.rotation.x = -Math.PI / 2;
    ring1.position.set(targetPos.x, 0.14, targetPos.z);

    const streamMat = new THREE.MeshBasicMaterial({
      color: 0xa7f3d0,
      transparent: true,
      opacity: 0.88,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.65, 0.055, 6, 24, Math.PI * 1.4), streamMat);
    swirl.rotation.x = Math.PI / 2;
    swirl.position.set(targetPos.x, 0.85, targetPos.z);

    const dist = Math.max(0.25, Math.hypot(targetPos.x - casterPos.x, targetPos.z - casterPos.z));
    const gustMat = new THREE.MeshBasicMaterial({
      color: isPull ? 0x5eead4 : 0x86efac,
      transparent: true,
      opacity: 0.72,
    });
    const gust = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.24, dist, 10, 1, true), gustMat);
    gust.position.set((casterPos.x + targetPos.x) * 0.5, 0.88, (casterPos.z + targetPos.z) * 0.5);
    gust.lookAt(targetPos.x, 0.88, targetPos.z);
    gust.rotateX(isPull ? -Math.PI / 2 : Math.PI / 2);

    grp.add(ring1, swirl, gust);

    this.pushVfx(
      0.7,
      (t) => {
        swirl.rotation.z += 0.28 * (isPull ? -1 : 1);
        const s = isPull ? 1.85 - t * 1.15 : 0.65 + t * 1.75;
        ring1.scale.setScalar(s);
        swirl.scale.setScalar(isPull ? 1.5 - t * 0.8 : 0.7 + t * 1.3);
        ringMat.opacity = (1 - t) * 0.92;
        streamMat.opacity = (1 - t) * 0.88;
        gustMat.opacity = (1 - t) * 0.72;
      },
      grp
    );
  }

  private spawnSakuraFistStrikeVfx(casterPos: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();
    const hitX = (casterPos.x + targetPos.x * 2) / 3;
    const hitZ = (casterPos.z + targetPos.z * 2) / 3;
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.28, 0.56, 18), ringMat);
    ring.position.set(hitX, 1.05, hitZ);
    ring.lookAt(casterPos.x, 1.05, casterPos.z);

    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xfde047,
      transparent: true,
      opacity: 0.92,
    });
    const flash = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), flashMat);
    flash.position.set(hitX, 1.05, hitZ);

    const petals: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number }> = [];
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xfda4af, transparent: true, opacity: 0.9, side: THREE.DoubleSide });
    for (let i = 0; i < 6; i++) {
      const p = new THREE.Mesh(new THREE.CircleGeometry(0.08, 6), petalMat);
      p.scale.set(1.2, 0.7, 1);
      p.position.set(hitX, 1.05, hitZ);
      const a = (i / 6) * Math.PI * 2;
      petals.push({ mesh: p, vx: Math.cos(a) * 2.1, vy: 0.9 + (i % 2) * 0.7, vz: Math.sin(a) * 2.1 });
      grp.add(p);
    }

    grp.add(ring, flash);
    this.pushVfx(
      0.42,
      (t) => {
        ring.scale.setScalar(0.7 + t * 1.9);
        ringMat.opacity = (1 - t) * 0.9;
        flash.scale.setScalar(1.1 - t * 0.8);
        flashMat.opacity = (1 - t) * 0.92;
        petalMat.opacity = (1 - t) * 0.9;
        for (const pt of petals) {
          pt.mesh.position.x += pt.vx * 0.016;
          pt.mesh.position.y += pt.vy * 0.016;
          pt.mesh.position.z += pt.vz * 0.016;
          pt.mesh.rotation.z += 0.22;
        }
      },
      grp
    );
  }

  private spawnSakuraSkill1Vfx(center: Vec3, targetPos: Vec3): void {
    const grp = new THREE.Group();
    const ang = Math.atan2(targetPos.x - center.x, targetPos.z - center.z);

    // 1. Rapid rose-gold flurry fists
    const fistMat = new THREE.MeshBasicMaterial({ color: 0xfda4af, transparent: true, opacity: 0.92 });
    const fists: Array<{ mesh: THREE.Mesh; offsetX: number; offsetY: number; delay: number }> = [];
    for (let i = 0; i < 4; i++) {
      const f = new THREE.Mesh(new THREE.OctahedronGeometry(0.16, 1), fistMat);
      f.position.set(center.x, 1.05, center.z);
      grp.add(f);
      fists.push({
        mesh: f,
        offsetX: (i % 2 === 0 ? 1 : -1) * 0.38,
        offsetY: 0.92 + (i - 1.5) * 0.16,
        delay: i * 0.075,
      });
    }

    // 2. Fiery golden-rose high crescent kick arc
    const kickMat = new THREE.MeshBasicMaterial({
      color: 0xfb7185,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const kickArc = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.62, 24, 1, -0.35, Math.PI * 1.2), kickMat);
    kickArc.position.set(center.x, 1.15, center.z);
    kickArc.rotation.set(0.35, ang, -0.35);
    grp.add(kickArc);

    // 3. Ground crack + flame-sakura shockwave + sakura petal burst + stun stars
    const crackMat = new THREE.MeshBasicMaterial({
      map: this.groundCrackTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const crack = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.4), crackMat);
    crack.rotation.x = -Math.PI / 2;
    crack.position.set(center.x, 0.068, center.z);
    grp.add(crack);

    const flameMat = new THREE.MeshBasicMaterial({
      map: this.assets.flameAuraTex,
      color: 0xfda4af,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const flameRing = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 3.9), flameMat);
    flameRing.rotation.x = -Math.PI / 2;
    flameRing.position.set(center.x, 0.08, center.z);
    grp.add(flameRing);

    const petals: Array<{ mesh: THREE.Mesh; vx: number; vy: number; vz: number }> = [];
    const petalMat = new THREE.MeshBasicMaterial({ color: 0xfbcfe8, transparent: true, opacity: 0, side: THREE.DoubleSide });
    for (let i = 0; i < 12; i++) {
      const p = new THREE.Mesh(new THREE.CircleGeometry(0.11, 6), petalMat);
      p.scale.set(1.25, 0.65, 1);
      p.position.set(center.x, 0.65, center.z);
      const a = (i / 12) * Math.PI * 2;
      petals.push({ mesh: p, vx: Math.cos(a) * 2.8, vy: 1.5 + (i % 3) * 0.55, vz: Math.sin(a) * 2.8 });
      grp.add(p);
    }

    const stunCrown = new THREE.Group();
    stunCrown.position.set(targetPos.x, 2.25, targetPos.z);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0 });
    for (let i = 0; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.OctahedronGeometry(0.12, 0), starMat);
      const a = (i / 4) * Math.PI * 2;
      s.position.set(Math.cos(a) * 0.52, 0, Math.sin(a) * 0.52);
      stunCrown.add(s);
    }
    grp.add(stunCrown);

    this.pushVfx(
      0.95,
      (t) => {
        for (const f of fists) {
          const lt = THREE.MathUtils.clamp((t - f.delay) / 0.22, 0, 1);
          f.mesh.visible = t >= f.delay && t <= f.delay + 0.24;
          f.mesh.position.set(
            center.x + Math.sin(ang) * (0.6 + lt * 1.1) + Math.cos(ang) * f.offsetX,
            f.offsetY,
            center.z + Math.cos(ang) * (0.6 + lt * 1.1) - Math.sin(ang) * f.offsetX
          );
          f.mesh.scale.setScalar(0.8 + lt * 1.2);
        }
        fistMat.opacity = Math.max(0, 1 - t * 2.1);

        if (t > 0.22 && t < 0.65) {
          const kt = (t - 0.22) / 0.43;
          kickMat.opacity = Math.sin(kt * Math.PI) * 0.95;
          kickArc.rotation.z = -0.35 + kt * 1.45;
          kickArc.scale.setScalar(0.85 + kt * 0.55);
        } else {
          kickMat.opacity = 0;
        }

        if (t > 0.45) {
          const gt = (t - 0.45) / 0.5;
          crackMat.opacity = (1 - gt) * 0.95;
          flameMat.opacity = (1 - gt) * 0.85;
          flameRing.scale.setScalar(0.8 + gt * 1.25);
          petalMat.opacity = (1 - gt) * 0.9;
          for (const pt of petals) {
            pt.mesh.position.x += pt.vx * 0.018;
            pt.mesh.position.y += pt.vy * 0.018;
            pt.mesh.position.z += pt.vz * 0.018;
            pt.mesh.rotation.z += 0.24;
          }
          starMat.opacity = Math.sin(gt * Math.PI) * 0.95;
          stunCrown.rotation.y += 0.22;
        }
      },
      grp
    );
  }
}



