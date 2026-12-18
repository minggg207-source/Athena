import * as THREE from 'three';
import type { CombatHero } from './types';

export interface HeroVisualRigRefs {
  templateId: string;
  root: THREE.Group;
  bodyPivot: THREE.Group;
  head: THREE.Mesh;
  armL: THREE.Group;
  armR: THREE.Group;
  legL: THREE.Mesh;
  legR: THREE.Mesh;
  wingL?: THREE.Group;
  wingR?: THREE.Group;

  // Ayumi
  ayumiBroom?: THREE.Group;

  // Babara
  babaraBook?: THREE.Group;

  // Captain
  captainFoldedPack?: THREE.Group;
  captainHandCannon?: THREE.Group;
  captainFrontShield?: THREE.Mesh;

  // Minh Ý
  minhyParasolArmPivot?: THREE.Group;

  // Raiven
  raivenMarchShield?: THREE.Mesh;

  // Omega
  omegaArmShield?: THREE.Mesh;
  omegaDefenseShieldL?: THREE.Mesh;
  omegaDefenseShieldR?: THREE.Mesh;
}

export interface SharedHeroAssetBank {
  sharedTextures: Set<THREE.Texture>;
  pawTex: THREE.CanvasTexture;
  noteTex: THREE.CanvasTexture;
  clefTex: THREE.CanvasTexture;
  butterflyWingTex: THREE.CanvasTexture;
  rosePetalTex: THREE.CanvasTexture;
  sakuraFlowerTex: THREE.CanvasTexture;
  yinYangTex: THREE.CanvasTexture;
  hexShieldTex: THREE.CanvasTexture;
  radarArcTex: THREE.CanvasTexture;
  ofudaTex: THREE.CanvasTexture;
  bookRTex: THREE.CanvasTexture;
  bookTTex: THREE.CanvasTexture;
  reticleTex: THREE.CanvasTexture;
  heartTex: THREE.CanvasTexture;
  flameAuraTex: THREE.CanvasTexture;
  medCrossTex: THREE.CanvasTexture;
  medReticleTex: THREE.CanvasTexture;
  dispose: () => void;
}

function makeCanvas(size: number, height = size): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = height;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, size, height);
  return [c, ctx];
}

function toTex(c: HTMLCanvasElement, set: Set<THREE.Texture>): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  set.add(tex);
  return tex;
}

export function createSharedHeroAssetBank(): SharedHeroAssetBank {
  const sharedTextures = new Set<THREE.Texture>();

  // 1. Cat Pawprint (Ayumi)
  const pawTex = (() => {
    const [c, ctx] = makeCanvas(128);
    const glow = ctx.createRadialGradient(64, 68, 8, 64, 68, 56);
    glow.addColorStop(0, 'rgba(216, 180, 254, 0.72)');
    glow.addColorStop(0.65, 'rgba(168, 85, 247, 0.25)');
    glow.addColorStop(1, 'rgba(168, 85, 247, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(64, 68, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#f3e8ff';
    ctx.strokeStyle = '#c084fc';
    ctx.lineWidth = 3;
    // Main pad
    ctx.beginPath();
    ctx.ellipse(64, 80, 22, 17, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // 4 toe beans
    const toes: Array<[number, number, number]> = [
      [34, 52, -0.35],
      [53, 38, -0.12],
      [75, 38, 0.12],
      [94, 52, 0.35],
    ];
    for (const [tx, ty, rot] of toes) {
      ctx.beginPath();
      ctx.ellipse(tx, ty, 9, 12, rot, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
    return toTex(c, sharedTextures);
  })();

  // 2. Golden Musical Eighth Note (Babara)
  const noteTex = (() => {
    const [c, ctx] = makeCanvas(128);
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 56);
    g.addColorStop(0, 'rgba(254, 249, 195, 0.85)');
    g.addColorStop(0.6, 'rgba(250, 204, 21, 0.28)');
    g.addColorStop(1, 'rgba(250, 204, 21, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#fef08a';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(48, 86, 17, 12, -0.35, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillRect(60, 26, 8, 60);
    ctx.beginPath();
    ctx.moveTo(68, 26);
    ctx.quadraticCurveTo(96, 36, 86, 62);
    ctx.quadraticCurveTo(78, 46, 68, 42);
    ctx.closePath();
    ctx.fill();
    return toTex(c, sharedTextures);
  })();

  // 3. Golden Treble Clef Halo (Babara)
  const clefTex = (() => {
    const [c, ctx] = makeCanvas(128);
    const g = ctx.createRadialGradient(64, 64, 10, 64, 64, 60);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.82)');
    g.addColorStop(0.65, 'rgba(245, 158, 11, 0.26)');
    g.addColorStop(1, 'rgba(245, 158, 11, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 60, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#fef9c3';
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(66, 106);
    ctx.bezierCurveTo(46, 106, 46, 88, 62, 84);
    ctx.lineTo(66, 20);
    ctx.bezierCurveTo(86, 22, 86, 48, 60, 56);
    ctx.bezierCurveTo(38, 62, 42, 92, 68, 92);
    ctx.bezierCurveTo(88, 92, 88, 66, 64, 66);
    ctx.stroke();
    return toTex(c, sharedTextures);
  })();

  // 4. Cyan Butterfly Wing (Butterfly)
  const butterflyWingTex = (() => {
    const [c, ctx] = makeCanvas(128);
    ctx.fillStyle = 'rgba(56, 189, 248, 0.85)';
    ctx.strokeStyle = '#e0f2fe';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(10, 64);
    ctx.bezierCurveTo(30, 12, 114, 12, 112, 54);
    ctx.bezierCurveTo(108, 72, 68, 70, 52, 68);
    ctx.bezierCurveTo(96, 74, 106, 114, 62, 114);
    ctx.bezierCurveTo(34, 114, 18, 86, 10, 64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(74, 42, 8, 0, Math.PI * 2);
    ctx.arc(62, 92, 5, 0, Math.PI * 2);
    ctx.fill();
    return toTex(c, sharedTextures);
  })();

  // 5. Rose Petal (Caroline)
  const rosePetalTex = (() => {
    const [c, ctx] = makeCanvas(128);
    const grad = ctx.createRadialGradient(64, 60, 8, 64, 64, 54);
    grad.addColorStop(0, '#fda4af');
    grad.addColorStop(0.55, '#f43f5e');
    grad.addColorStop(1, '#be123c');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(64, 18);
    ctx.bezierCurveTo(108, 22, 114, 88, 64, 110);
    ctx.bezierCurveTo(14, 88, 20, 22, 64, 18);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#fecdd3';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    return toTex(c, sharedTextures);
  })();

  // 6. 5-Petal Sakura Flower (Minh Ý)
  const sakuraFlowerTex = (() => {
    const [c, ctx] = makeCanvas(128);
    const g = ctx.createRadialGradient(64, 64, 6, 64, 64, 58);
    g.addColorStop(0, 'rgba(255, 228, 230, 0.95)');
    g.addColorStop(0.6, 'rgba(244, 114, 182, 0.45)');
    g.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 58, 0, Math.PI * 2);
    ctx.fill();

    for (let i = 0; i < 5; i++) {
      ctx.save();
      ctx.translate(64, 64);
      ctx.rotate((i * Math.PI * 2) / 5);
      ctx.fillStyle = '#fbcfe8';
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.bezierCurveTo(-18, -22, -16, -48, -4, -50);
      ctx.lineTo(0, -43);
      ctx.lineTo(4, -50);
      ctx.bezierCurveTo(16, -48, 18, -22, 0, -6);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.fillStyle = '#f43f5e';
    ctx.beginPath();
    ctx.arc(64, 64, 8, 0, Math.PI * 2);
    ctx.fill();
    return toTex(c, sharedTextures);
  })();

  // 7. Yin-Yang Emblem & Parasol Canopy (Minh Ý)
  const yinYangTex = (() => {
    const [c, ctx] = makeCanvas(256);
    const cx = 128;
    const cy = 128;
    const r = 104;

    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.fill();

    // Dark side (crimson-plum Yin half)
    ctx.fillStyle = '#881337';
    ctx.beginPath();
    ctx.arc(cx, cy, r, -Math.PI / 2, Math.PI / 2);
    ctx.arc(cx, cy + r / 2, r / 2, Math.PI / 2, -Math.PI / 2, true);
    ctx.arc(cx, cy - r / 2, r / 2, Math.PI / 2, -Math.PI / 2, false);
    ctx.closePath();
    ctx.fill();

    // Opposite small dots
    ctx.fillStyle = '#ffe4e6';
    ctx.beginPath();
    ctx.arc(cx, cy - r / 2, 16, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#881337';
    ctx.beginPath();
    ctx.arc(cx, cy + r / 2, 16, 0, Math.PI * 2);
    ctx.fill();

    // Golden outer trim + subtle umbrella ribs
    ctx.strokeStyle = '#fda4af';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = 'rgba(253, 224, 71, 0.42)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      ctx.stroke();
    }
    return toTex(c, sharedTextures);
  })();

  // 8. Hexagonal Tech Force Shield (Captain)
  const hexShieldTex = (() => {
    const [c, ctx] = makeCanvas(256);
    const g = ctx.createRadialGradient(128, 128, 22, 128, 128, 122);
    g.addColorStop(0, 'rgba(34, 211, 238, 0.16)');
    g.addColorStop(0.7, 'rgba(6, 182, 212, 0.42)');
    g.addColorStop(1, 'rgba(6, 182, 212, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    const drawHex = (hx: number, hy: number, rad: number) => {
      ctx.beginPath();
      for (let i = 0; i <= 6; i++) {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
        const px = hx + Math.cos(a) * rad;
        const py = hy + Math.sin(a) * rad;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    };
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.85)';
    ctx.lineWidth = 3;
    for (let row = -2; row <= 2; row++) {
      for (let col = -2; col <= 2; col++) {
        const hx = 128 + col * 36 + (Math.abs(row) % 2) * 18;
        const hy = 128 + row * 31;
        if (Math.hypot(hx - 128, hy - 128) < 92) {
          drawHex(hx, hy, 20);
        }
      }
    }
    ctx.strokeStyle = '#67e8f9';
    ctx.lineWidth = 5;
    drawHex(128, 128, 114);
    return toTex(c, sharedTextures);
  })();

  // 9. Holographic Tactical Radar Arc (Koichi)
  const radarArcTex = (() => {
    const [c, ctx] = makeCanvas(256);
    const cx = 64;
    const cy = 128;
    const g = ctx.createRadialGradient(cx, cy, 12, cx, cy, 165);
    g.addColorStop(0, 'rgba(96, 165, 250, 0.65)');
    g.addColorStop(0.65, 'rgba(59, 130, 246, 0.28)');
    g.addColorStop(1, 'rgba(59, 130, 246, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.arc(cx, cy, 165, -0.78, 0.78);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#93c5fd';
    ctx.lineWidth = 4;
    for (const r of [62, 108, 154]) {
      ctx.beginPath();
      ctx.arc(cx, cy, r, -0.74, 0.74);
      ctx.stroke();
    }
    // Crosshair lines inside arc
    ctx.strokeStyle = 'rgba(191, 219, 254, 0.75)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + 160, cy);
    ctx.stroke();
    return toTex(c, sharedTextures);
  })();

  // 10. Golden Ofuda Talisman (Minh Ý)
  const ofudaTex = (() => {
    const [c, ctx] = makeCanvas(64, 128);
    ctx.fillStyle = '#fef3c7';
    ctx.strokeStyle = '#f59e0b';
    ctx.lineWidth = 4;
    ctx.fillRect(6, 6, 52, 116);
    ctx.strokeRect(6, 6, 52, 116);
    ctx.strokeStyle = '#e11d48';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(32, 20);
    ctx.lineTo(32, 106);
    ctx.moveTo(18, 38);
    ctx.lineTo(46, 38);
    ctx.moveTo(20, 62);
    ctx.lineTo(44, 62);
    ctx.moveTo(22, 84);
    ctx.lineTo(42, 84);
    ctx.stroke();
    return toTex(c, sharedTextures);
  })();

  // 11 & 12. Open Spellbooks ('R' for Ayumi, 'T' for Babara)
  const createSpellbookPage = (letter: 'R' | 'T', coverColor: string, pageGlow: string) => {
    const [c, ctx] = makeCanvas(128);
    ctx.fillStyle = coverColor;
    ctx.fillRect(6, 10, 116, 108);
    // Pages
    ctx.fillStyle = '#fffbeb';
    ctx.fillRect(14, 16, 46, 96);
    ctx.fillRect(68, 16, 46, 96);
    // Spine shadow
    ctx.fillStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.fillRect(60, 14, 8, 100);
    // Letter emblem on right page + rune circle on left page
    ctx.strokeStyle = pageGlow;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(37, 64, 14, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = pageGlow;
    ctx.font = 'bold 42px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(letter, 91, 66);
    return toTex(c, sharedTextures);
  };
  const bookRTex = createSpellbookPage('R', '#312e81', '#a855f7');
  const bookTTex = createSpellbookPage('T', '#b45309', '#f59e0b');

  // 13. Sniper Crosshair Reticle (Koichi)
  const reticleTex = (() => {
    const [c, ctx] = makeCanvas(256);
    const cx = 128;
    const cy = 128;
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy, 92, 0, Math.PI * 2);
    ctx.stroke();

    ctx.strokeStyle = '#bae6fd';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 52, 0, Math.PI * 2);
    ctx.stroke();

    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.beginPath();
      ctx.moveTo(cx + dx * 28, cy + dy * 28);
      ctx.lineTo(cx + dx * 116, cy + dy * 116);
      ctx.stroke();
    }
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(cx, cy, 7, 0, Math.PI * 2);
    ctx.fill();
    return toTex(c, sharedTextures);
  })();

  // 14. Charm Heart (Minh Ý CHARM_WEAKEN)
  const heartTex = (() => {
    const [c, ctx] = makeCanvas(64);
    ctx.fillStyle = '#fb7185';
    ctx.strokeStyle = '#ffe4e6';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(32, 54);
    ctx.bezierCurveTo(6, 36, 8, 12, 24, 12);
    ctx.bezierCurveTo(30, 12, 32, 18, 32, 20);
    ctx.bezierCurveTo(32, 18, 34, 12, 40, 12);
    ctx.bezierCurveTo(56, 12, 58, 36, 32, 54);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return toTex(c, sharedTextures);
  })();

  // 15. Golden Chi Flame Aura (Akachi)
  const flameAuraTex = (() => {
    const [c, ctx] = makeCanvas(256);
    const g = ctx.createRadialGradient(128, 128, 32, 128, 128, 122);
    g.addColorStop(0, 'rgba(254, 240, 138, 0.08)');
    g.addColorStop(0.58, 'rgba(245, 158, 11, 0.65)');
    g.addColorStop(0.84, 'rgba(234, 88, 12, 0.35)');
    g.addColorStop(1, 'rgba(234, 88, 12, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 122, 0, Math.PI * 2);
    ctx.fill();

    // Flame spikes around ring
    ctx.strokeStyle = '#fef08a';
    ctx.lineWidth = 4;
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 76, 128 + Math.sin(a) * 76);
      ctx.lineTo(128 + Math.cos(a + 0.14) * 112, 128 + Math.sin(a + 0.14) * 112);
      ctx.stroke();
    }
    return toTex(c, sharedTextures);
  })();

  // 16. Mint Medical Cross (Olivia)
  const medCrossTex = (() => {
    const [c, ctx] = makeCanvas(128);
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 56);
    g.addColorStop(0, 'rgba(110, 231, 183, 0.85)');
    g.addColorStop(0.55, 'rgba(52, 211, 153, 0.3)');
    g.addColorStop(1, 'rgba(52, 211, 153, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(64, 64, 56, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#a7f3d0';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(50, 22);
    ctx.lineTo(78, 22);
    ctx.lineTo(78, 50);
    ctx.lineTo(106, 50);
    ctx.lineTo(106, 78);
    ctx.lineTo(78, 78);
    ctx.lineTo(78, 106);
    ctx.lineTo(50, 106);
    ctx.lineTo(50, 78);
    ctx.lineTo(22, 78);
    ctx.lineTo(22, 50);
    ctx.lineTo(50, 50);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    return toTex(c, sharedTextures);
  })();

  // 17. Mint Medical Target Reticle (Olivia)
  const medReticleTex = (() => {
    const [c, ctx] = makeCanvas(128);
    ctx.strokeStyle = '#6ee7b7';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(64, 64, 42, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = '#d1fae5';
    ctx.lineWidth = 3;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      ctx.beginPath();
      ctx.moveTo(64 + dx * 20, 64 + dy * 20);
      ctx.lineTo(64 + dx * 54, 64 + dy * 54);
      ctx.stroke();
    }
    return toTex(c, sharedTextures);
  })();

  return {
    sharedTextures,
    pawTex,
    noteTex,
    clefTex,
    butterflyWingTex,
    rosePetalTex,
    sakuraFlowerTex,
    yinYangTex,
    hexShieldTex,
    radarArcTex,
    ofudaTex,
    bookRTex,
    bookTTex,
    reticleTex,
    heartTex,
    flameAuraTex,
    medCrossTex,
    medReticleTex,
    dispose: () => {
      for (const tex of sharedTextures) {
        tex.dispose();
      }
      sharedTextures.clear();
    },
  };
}

function createOpenBookGroup(pageTex: THREE.Texture, accentHex: number): THREE.Group {
  const grp = new THREE.Group();
  const spine = new THREE.Mesh(
    new THREE.BoxGeometry(0.06, 0.42, 0.06),
    new THREE.MeshBasicMaterial({ color: accentHex })
  );
  const cover = new THREE.Mesh(
    new THREE.PlaneGeometry(0.56, 0.44),
    new THREE.MeshBasicMaterial({ map: pageTex, side: THREE.DoubleSide })
  );
  cover.position.z = 0.032;
  grp.add(spine, cover);
  return grp;
}

function createBombTrapGroup(scale = 1): THREE.Group {
  const trap = new THREE.Group();
  trap.scale.setScalar(scale);
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.28, 0.08, 12),
    new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.5, metalness: 0.4 })
  );
  base.position.y = 0.04;
  const core = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.24, 10),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
  );
  core.position.y = 0.18;
  const cap = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.16, 0.07, 10),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.5 })
  );
  cap.position.y = 0.32;
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.32, 0.44, 18),
    new THREE.MeshBasicMaterial({ color: 0x60a5fa, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.03;
  trap.add(base, core, cap, ring);
  return trap;
}

function createAmmoShellGroup(scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const casing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.048, 0.048, 0.22, 8),
    new THREE.MeshBasicMaterial({ color: 0xf59e0b })
  );
  const tip = new THREE.Mesh(
    new THREE.ConeGeometry(0.048, 0.13, 8),
    new THREE.MeshBasicMaterial({ color: 0xfef08a })
  );
  tip.position.y = 0.17;
  g.add(casing, tip);
  return g;
}

function createPlusSignGroup(colorHex: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.scale.setScalar(scale);
  const mat = new THREE.MeshBasicMaterial({ color: colorHex, transparent: true, opacity: 0.92, side: THREE.DoubleSide });
  g.add(
    new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.03), mat),
    new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.18, 0.03), mat)
  );
  return g;
}

function createLaserCannonMesh(accentMat: THREE.Material, darkMat: THREE.Material): THREE.Group {
  const grp = new THREE.Group();
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.26, 0.98), darkMat);
  const rail = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.72), accentMat);
  rail.position.z = 0.1;
  const muzzle = new THREE.Mesh(
    new THREE.CylinderGeometry(0.13, 0.15, 0.18, 8),
    new THREE.MeshBasicMaterial({ color: 0x67e8f9 })
  );
  muzzle.rotation.x = Math.PI / 2;
  muzzle.position.z = 0.56;
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.48, 8), new THREE.MeshBasicMaterial({ color: 0x22d3ee }));
  tank.rotation.x = Math.PI / 2;
  tank.position.set(0, 0.16, 0.02);
  grp.add(body, rail, muzzle, tank);
  return grp;
}

export function attachDetailedHeroWeaponAndExtras(params: {
  hero: CombatHero;
  rig: HeroVisualRigRefs;
  assets: SharedHeroAssetBank;
  accentMat: THREE.Material;
  metalMat: THREE.Material;
  darkMat: THREE.Material;
  hasCustomGltf: boolean;
}): void {
  const { hero, rig, assets, accentMat, metalMat, darkMat, hasCustomGltf } = params;
  const { root, bodyPivot, armL, armR } = rig;
  const tid = hero.templateId;

  // 1. Procedural weapons (skipped if a custom GLB already brings its own geometry)
  if (!hasCustomGltf) {
    switch (tid) {
      case 'char_akachi': {
        const wrapMat = new THREE.MeshBasicMaterial({ color: 0xfef3c7 });
        const wristMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });
        for (const arm of [armL, armR]) {
          const wrap = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.09, 0.24, 8), wrapMat);
          wrap.position.y = -0.3;
          const fist = new THREE.Mesh(new THREE.SphereGeometry(0.135, 8, 8), wrapMat);
          fist.position.y = -0.42;
          const band = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.06, 8), wristMat);
          band.position.y = -0.18;
          arm.add(wrap, fist, band);
        }
        break;
      }
      case 'char_ayumi': {
        // Horizontal flying broom placed cleanly underneath Ayumi's bodyPivot!
        const broom = new THREE.Group();
        const stick = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.036, 1.85, 8),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.8 })
        );
        stick.rotation.x = Math.PI / 2;
        const tie = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.08, 8), accentMat);
        tie.rotation.x = Math.PI / 2;
        tie.position.z = -0.62;
        const bristles = new THREE.Mesh(
          new THREE.ConeGeometry(0.22, 0.56, 10),
          new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.9 })
        );
        bristles.rotation.x = -Math.PI / 2;
        bristles.position.z = -0.92;
        const starTip = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.08, 0),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        starTip.position.z = 0.94;
        broom.add(stick, tie, bristles, starTip);
        broom.position.set(0.02, 0.36, -0.02);
        broom.rotation.set(-0.14, 0.44, 0.08);
        bodyPivot.add(broom);
        rig.ayumiBroom = broom;
        break;
      }
      case 'char_babara': {
        const book = createOpenBookGroup(assets.bookTTex, 0xf59e0b);
        book.position.set(0.04, -0.24, 0.38);
        book.rotation.set(0.45, 0.32, 0.14);
        armL.add(book);
        rig.babaraBook = book;
        break;
      }
      case 'char_butterfly': {
        const sword = new THREE.Group();
        const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.24, 6), darkMat);
        const guard = new THREE.Mesh(
          new THREE.BoxGeometry(0.26, 0.055, 0.08),
          new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
        );
        guard.position.y = 0.13;
        const bladeShape = new THREE.Shape();
        bladeShape.moveTo(-0.045, 0.14);
        bladeShape.lineTo(-0.052, 0.86);
        bladeShape.lineTo(0, 1.06);
        bladeShape.lineTo(0.052, 0.86);
        bladeShape.lineTo(0.045, 0.14);
        bladeShape.closePath();
        const blade = new THREE.Mesh(
          new THREE.ExtrudeGeometry(bladeShape, { depth: 0.024, bevelEnabled: false }),
          new THREE.MeshBasicMaterial({ color: 0x7dd3fc })
        );
        blade.position.z = -0.012;
        blade.rotation.y = Math.PI / 2;
        const coreEdge = new THREE.Mesh(
          new THREE.BoxGeometry(0.018, 0.82, 0.04),
          new THREE.MeshBasicMaterial({ color: 0xffffff })
        );
        coreEdge.position.set(0, 0.56, 0);
        sword.add(grip, guard, blade, coreEdge);
        sword.position.set(0, -0.34, 0.2);
        sword.rotation.x = Math.PI / 2.35;
        armR.add(sword);
        break;
      }
      case 'char_captain': {
        const pack = new THREE.Group();
        const packMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.88, 8), darkMat);
        const glowStrip = new THREE.Mesh(
          new THREE.BoxGeometry(0.08, 0.72, 0.08),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        glowStrip.position.z = -0.14;
        pack.add(packMesh, glowStrip);
        pack.position.set(-0.14, 1.02, -0.28);
        pack.rotation.z = -0.32;
        bodyPivot.add(pack);
        rig.captainFoldedPack = pack;

        const cannon = createLaserCannonMesh(accentMat, darkMat);
        cannon.position.set(-0.16, -0.22, 0.42);
        cannon.visible = false;
        armR.add(cannon);
        rig.captainHandCannon = cannon;
        break;
      }
      case 'char_caroline': {
        const shotgun = new THREE.Group();
        const stock = new THREE.Mesh(
          new THREE.BoxGeometry(0.09, 0.14, 0.34),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
        );
        stock.position.z = -0.2;
        const barrelA = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.68, 8), darkMat);
        barrelA.rotation.x = Math.PI / 2;
        barrelA.position.set(0, 0.04, 0.24);
        const barrelB = barrelA.clone();
        barrelB.position.y = -0.02;
        const roseCharm = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.05, 0),
          new THREE.MeshBasicMaterial({ color: 0xf472b6 })
        );
        roseCharm.position.set(0.05, 0.04, 0.02);
        shotgun.add(stock, barrelA, barrelB, roseCharm);
        shotgun.position.set(0, -0.26, 0.28);
        armR.add(shotgun);
        break;
      }
      case 'char_koichi': {
        const sniper = new THREE.Group();
        const body = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.72), darkMat);
        const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.028, 0.85, 8), metalMat);
        barrel.rotation.x = Math.PI / 2;
        barrel.position.z = 0.68;
        const scope = new THREE.Mesh(
          new THREE.CylinderGeometry(0.042, 0.042, 0.28, 8),
          new THREE.MeshBasicMaterial({ color: 0x3b82f6 })
        );
        scope.rotation.x = Math.PI / 2;
        scope.position.set(0, 0.11, 0.12);
        const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.29, 0.1, 10), darkMat);
        capBrim.position.set(0, 1.69, 0.04);
        bodyPivot.add(capBrim);
        sniper.add(body, barrel, scope);
        sniper.position.set(-0.08, -0.22, 0.36);
        armR.add(sniper);
        break;
      }
      case 'char_minhy': {
        const parasolPivot = new THREE.Group();
        const pole = new THREE.Mesh(
          new THREE.CylinderGeometry(0.03, 0.03, 1.28, 6),
          new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.7 })
        );
        pole.position.y = 0.25;
        const canopy = new THREE.Mesh(
          new THREE.ConeGeometry(0.68, 0.24, 16),
          new THREE.MeshBasicMaterial({ map: assets.yinYangTex, side: THREE.DoubleSide })
        );
        canopy.position.y = 0.9;
        const finial = new THREE.Mesh(
          new THREE.SphereGeometry(0.055, 8, 8),
          new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
        );
        finial.position.y = 1.05;
        parasolPivot.add(pole, canopy, finial);
        parasolPivot.position.set(0.04, -0.1, 0.06);
        parasolPivot.rotation.set(-0.35, 0, -0.35);
        armR.add(parasolPivot);
        rig.minhyParasolArmPivot = parasolPivot;
        break;
      }
    }
  }

  // 2. Physical Combat Transformation Shields (body-attached only, zero orbiting props)
  if (tid === 'char_captain') {
    const frontShield = new THREE.Mesh(
      new THREE.PlaneGeometry(1.28, 1.32),
      new THREE.MeshBasicMaterial({
        map: assets.hexShieldTex,
        transparent: true,
        opacity: 0.56,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    frontShield.position.set(0, 0.92, 0.95);
    frontShield.visible = false;
    bodyPivot.add(frontShield);
    rig.captainFrontShield = frontShield;
  } else if (tid === 'char_raiven') {
    const marchShield = new THREE.Mesh(
      new THREE.SphereGeometry(0.95, 22, 16, -Math.PI * 0.42, Math.PI * 0.84, Math.PI * 0.2, Math.PI * 0.62),
      new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.3,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    marchShield.position.set(0, 0.95, 0.12);
    marchShield.visible = false;
    bodyPivot.add(marchShield);
    rig.raivenMarchShield = marchShield;
  } else if (tid === 'char_omega') {
    const hexBarrierMat = new THREE.MeshBasicMaterial({
      map: assets.hexShieldTex,
      color: 0x7dd3fc,
      transparent: true,
      opacity: 0.86,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    // Forearm holographic hexagonal shield (attached directly to forearm)
    const armShield = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 0.88), hexBarrierMat);
    armShield.position.set(0.46, 0.88, 0.42);
    armShield.rotation.y = -0.38;
    bodyPivot.add(armShield);
    rig.omegaArmShield = armShield;

    // Dual large fortified turret hex shields (Defense Mode)
    const defMat = new THREE.MeshBasicMaterial({
      map: assets.hexShieldTex,
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.9,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const shieldL = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.1), defMat);
    shieldL.position.set(-0.56, 0.72, 0.58);
    shieldL.rotation.y = 0.28;
    shieldL.visible = false;
    const shieldR = new THREE.Mesh(new THREE.PlaneGeometry(0.95, 1.1), defMat);
    shieldR.position.set(0.56, 0.72, 0.58);
    shieldR.rotation.y = -0.28;
    shieldR.visible = false;
    bodyPivot.add(shieldL, shieldR);
    rig.omegaDefenseShieldL = shieldL;
    rig.omegaDefenseShieldR = shieldR;
  }
}

export function hideAllHeroSignatureExtras(rig: HeroVisualRigRefs): void {
  if (rig.captainFrontShield) rig.captainFrontShield.visible = false;
  if (rig.raivenMarchShield) rig.raivenMarchShield.visible = false;
  if (rig.omegaArmShield) rig.omegaArmShield.visible = false;
  if (rig.omegaDefenseShieldL) rig.omegaDefenseShieldL.visible = false;
  if (rig.omegaDefenseShieldR) rig.omegaDefenseShieldR.visible = false;
}

export function updateHeroSignatureVisuals(params: {
  rig: HeroVisualRigRefs;
  hero: CombatHero;
  animTime: number;
  dtSec: number;
  phaseOffset: number;
  cameraPos: THREE.Vector3;
  isLobby: boolean;
  isMoving: boolean;
  isAction: boolean;
}): void {
  const { rig, hero, animTime, phaseOffset, isLobby, isMoving, isAction } = params;
  const t = animTime + phaseOffset;

  // 1. Ayumi Flying Broom Pitch (body pose)
  if (rig.ayumiBroom) {
    rig.ayumiBroom.rotation.x = isMoving ? 0.26 : Math.sin(t * 2.4) * 0.06;
    rig.ayumiBroom.rotation.z = Math.sin(t * 1.8) * 0.04;
  }

  // 2. Captain Folded/Active Cannon + Front Shield when shielded
  if (rig.captainFoldedPack && rig.captainHandCannon) {
    const useHandCannon = isAction && hero.state === 'Casting';
    rig.captainFoldedPack.visible = !useHandCannon;
    rig.captainHandCannon.visible = useHandCannon;
  }
  if (rig.captainFrontShield) {
    const hasShield = !isLobby && hero.statuses.some((s) => s.type === 'SHIELD');
    rig.captainFrontShield.visible = hasShield;
  }

  // 3. Minh Ý Parasol Guard Pose on Evasion
  if (rig.minhyParasolArmPivot) {
    const isBlocking = !isLobby && hero.statuses.some((s) => s.type === 'EVASION_BUFF');
    rig.minhyParasolArmPivot.rotation.set(
      isBlocking ? Math.PI / 2.2 : -0.35,
      0,
      isBlocking ? 0.1 : -0.35
    );
  }

  // 4. Raiven March Front Barrier (combat-only)
  const isMarching =
    !isLobby &&
    hero.statuses.some((s) => s.type === 'MARCHING' || (hero.templateId === 'char_raiven' && s.type === 'CC_IMMUNE'));
  if (rig.raivenMarchShield) {
    rig.raivenMarchShield.visible = isMarching;
  }

  // 5. Omega Adaptive Forearm / Defense Turret Shields (attached cleanly to body)
  const isOmegaDefense = !isLobby && hero.templateId === 'char_omega' && hero.omegaMode === 'DEFENSE';
  if (rig.omegaArmShield) {
    rig.omegaArmShield.visible = !isOmegaDefense;
  }
  if (rig.omegaDefenseShieldL && rig.omegaDefenseShieldR) {
    rig.omegaDefenseShieldL.visible = isOmegaDefense;
    rig.omegaDefenseShieldR.visible = isOmegaDefense;
  }
}
