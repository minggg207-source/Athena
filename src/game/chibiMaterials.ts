import * as THREE from 'three';

export interface ChibiMaterialSet {
  skin: THREE.MeshStandardMaterial;
  hair: THREE.MeshStandardMaterial;
  hairHighlight: THREE.MeshStandardMaterial;
  outfitPrimary: THREE.MeshStandardMaterial;
  outfitSecondary: THREE.MeshStandardMaterial;
  whiteFabric: THREE.MeshStandardMaterial;
  accentColor: THREE.MeshStandardMaterial;
  leather: THREE.MeshStandardMaterial;
  trimGold: THREE.MeshStandardMaterial;
  steel: THREE.MeshStandardMaterial;
  emissiveAccent: THREE.MeshStandardMaterial;
  eyeGloss: THREE.MeshStandardMaterial;
  face: THREE.MeshStandardMaterial;
  dispose: () => void;
}

export interface ChibiFaceStyle {
  skinCss: string;
  eyeCss: string;
  hairCss: string;
  lash: boolean;
  cat: boolean;
  expression?: 'confident' | 'gentle' | 'fierce' | 'cheerful' | 'cool' | 'serene';
  hasGlasses?: boolean;
  blushStrength?: number;
}

/**
 * Generates a crisp 512x512 anime chibi face CanvasTexture.
 * Safely returns null in headless Node environments where `document` does not exist.
 */
export function createChibiFaceTexture(style: ChibiFaceStyle): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. Base skin + warm top-forehead hair shadow & soft cheek warmth
  ctx.fillStyle = style.skinCss;
  ctx.fillRect(0, 0, size, size);

  const foreheadShadow = ctx.createLinearGradient(0, 0, 0, 175);
  foreheadShadow.addColorStop(0, 'rgba(60, 28, 16, 0.16)');
  foreheadShadow.addColorStop(1, 'rgba(60, 28, 16, 0)');
  ctx.fillStyle = foreheadShadow;
  ctx.fillRect(0, 0, size, 175);

  if (style.cat) {
    // Stylized adorable black cat face (Ayumi)
    const muzzleGrad = ctx.createRadialGradient(256, 336, 12, 256, 336, 118);
    muzzleGrad.addColorStop(0, 'rgba(71, 85, 105, 0.48)');
    muzzleGrad.addColorStop(1, 'rgba(31, 41, 55, 0)');
    ctx.fillStyle = muzzleGrad;
    ctx.beginPath();
    ctx.ellipse(256, 338, 118, 86, 0, 0, Math.PI * 2);
    ctx.fill();

    // Rosy subtle cheeks
    ctx.fillStyle = 'rgba(244, 114, 182, 0.24)';
    ctx.beginPath();
    ctx.ellipse(122, 312, 42, 22, 0, 0, Math.PI * 2);
    ctx.ellipse(390, 312, 42, 22, 0, 0, Math.PI * 2);
    ctx.fill();

    // Large golden cat eyes
    const drawCatEye = (cx: number, sign: -1 | 1) => {
      // Eye socket outline
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(cx, 248, 56, 52, sign * 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Golden luminous iris
      const irisG = ctx.createRadialGradient(cx, 242, 8, cx, 252, 50);
      irisG.addColorStop(0, '#fef08a');
      irisG.addColorStop(0.55, '#facc15');
      irisG.addColorStop(1, '#b45309');
      ctx.fillStyle = irisG;
      ctx.beginPath();
      ctx.ellipse(cx, 250, 48, 44, sign * 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Cat slit pupil
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(cx, 250, 14, 34, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 16, 232, 11, 0, Math.PI * 2);
      ctx.arc(cx + 15, 268, 5, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCatEye(162, -1);
    drawCatEye(350, 1);

    // Cute pink triangular nose
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(242, 304);
    ctx.quadraticCurveTo(256, 298, 270, 304);
    ctx.quadraticCurveTo(256, 324, 242, 304);
    ctx.fill();

    // Classic 'w' cat smile
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(238, 332, 18, 0.1 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(274, 332, 18, 0.08 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Whiskers
    ctx.strokeStyle = 'rgba(203, 213, 225, 0.72)';
    ctx.lineWidth = 3.5;
    for (const dir of [-1, 1]) {
      for (let w = -1; w <= 1; w++) {
        ctx.beginPath();
        ctx.moveTo(256 + dir * 92, 306 + w * 18);
        ctx.quadraticCurveTo(256 + dir * 155, 298 + w * 24, 256 + dir * 204, 308 + w * 32);
        ctx.stroke();
      }
    }
  } else {
    // 2. Soft Chibi Blush + Under-eye Glow
    const blushAlpha = style.blushStrength ?? (style.lash ? 0.34 : 0.18);
    const drawBlush = (cx: number) => {
      const bg = ctx.createRadialGradient(cx, 316, 6, cx, 316, 48);
      bg.addColorStop(0, `rgba(244, 114, 182, ${blushAlpha})`);
      bg.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(cx, 316, 48, 24, 0, 0, Math.PI * 2);
      ctx.fill();

      if (style.lash) {
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.42)';
        ctx.lineWidth = 3;
        ctx.lineCap = 'round';
        for (const ox of [-14, 0, 14]) {
          ctx.beginPath();
          ctx.moveTo(cx + ox - 4, 320);
          ctx.lineTo(cx + ox + 4, 310);
          ctx.stroke();
        }
      }
    };
    drawBlush(128);
    drawBlush(384);

    // 3. Detailed Expressive Anime Chibi Eyes
    const drawAnimeEye = (cx: number, side: -1 | 1) => {
      const cy = 226;
      const rx = 52;
      const ry = style.lash ? 58 : 48;

      // Soft upper eyelid shadow
      ctx.fillStyle = 'rgba(15, 23, 42, 0.2)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2, rx + 5, ry + 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp sclera
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Subtle upper sclera shadow
      const scleraShadow = ctx.createLinearGradient(0, cy - ry, 0, cy + 12);
      scleraShadow.addColorStop(0, 'rgba(148, 163, 184, 0.38)');
      scleraShadow.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = scleraShadow;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layered iris gradient
      const irisRx = style.lash ? 38 : 35;
      const irisRy = style.lash ? 46 : 40;
      const irisGrad = ctx.createLinearGradient(0, cy - irisRy, 0, cy + irisRy);
      irisGrad.addColorStop(0, '#0f172a');
      irisGrad.addColorStop(0.42, style.eyeCss);
      irisGrad.addColorStop(1, '#fde047');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, irisRx, irisRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Deep pupil
      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, irisRx * 0.44, irisRy * 0.46, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lower luminous crescent inside iris
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.58)';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, irisRx * 0.65, 0.2 * Math.PI, 0.8 * Math.PI);
      ctx.stroke();

      // Multi-catchlight anime gloss
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx - 14, cy - 16, 12, 10, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 13, cy + 16, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 15, cy - 14, 3.2, 0, Math.PI * 2);
      ctx.fill();

      // Thick sculpted upper lash line & wing
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = style.lash ? 13 : 11;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, rx + 2, ry, 0, Math.PI * 1.06, Math.PI * 1.94);
      ctx.stroke();

      // Eyelash outer flick
      if (style.lash) {
        ctx.lineWidth = 6.5;
        ctx.beginPath();
        ctx.moveTo(cx + side * (rx - 4), cy - 16);
        ctx.quadraticCurveTo(cx + side * (rx + 12), cy - 26, cx + side * (rx + 16), cy - 34);
        ctx.stroke();
      }

      // Thin lower lid contour
      ctx.strokeStyle = 'rgba(68, 34, 24, 0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, rx * 0.72, ry * 0.94, 0, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
    };
    drawAnimeEye(172, -1);
    drawAnimeEye(340, 1);

    // 4. Expressive Eyebrows
    ctx.strokeStyle = style.hairCss;
    ctx.lineWidth = style.lash ? 7 : 9;
    ctx.lineCap = 'round';
    const browSlope =
      style.expression === 'fierce' || style.expression === 'confident'
        ? 14
        : style.expression === 'gentle' || style.expression === 'serene'
          ? -6
          : 4;
    for (const side of [-1, 1] as const) {
      const bx = side === -1 ? 172 : 340;
      ctx.beginPath();
      ctx.moveTo(bx - side * 44, 152 - browSlope * 0.5);
      ctx.quadraticCurveTo(bx, 138 - browSlope * 0.2, bx + side * 40, 152 + browSlope);
      ctx.stroke();
    }

    // 5. Cute anime nose shadow dot + bridge hint
    ctx.fillStyle = 'rgba(148, 76, 52, 0.48)';
    ctx.beginPath();
    ctx.ellipse(256, 286, 4.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();

    // 6. Expressive Mouth
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    if (style.expression === 'cheerful') {
      // Bright open anime smile
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(230, 326);
      ctx.quadraticCurveTo(256, 330, 282, 326);
      ctx.quadraticCurveTo(256, 360, 230, 326);
      ctx.fill();
      ctx.stroke();
    } else if (style.expression === 'confident' || style.expression === 'fierce') {
      // Heroic slight smirk
      ctx.beginPath();
      ctx.moveTo(234, 332);
      ctx.quadraticCurveTo(258, 342, 282, 324);
      ctx.stroke();
    } else if (style.expression === 'cool') {
      ctx.beginPath();
      ctx.moveTo(238, 332);
      ctx.quadraticCurveTo(256, 334, 274, 330);
      ctx.stroke();
    } else {
      // Gentle warm smile
      ctx.beginPath();
      ctx.arc(256, 320, 22, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
    }

    // 7. Optional rectangular tech glasses overlay (Captain)
    if (style.hasGlasses) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      for (const gx of [172, 340]) {
        ctx.beginPath();
        ctx.roundRect(gx - 58, 178, 116, 90, 14);
        ctx.fill();
        ctx.stroke();
      }
      // Nose bridge
      ctx.beginPath();
      ctx.moveTo(230, 214);
      ctx.lineTo(282, 214);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}

function shiftHex(hex: number, factor: number): number {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return c.getHex();
}

export function createChibiMaterialSet(opts: {
  skinCss: string;
  hairHex: number;
  outfitPrimaryHex: number;
  outfitSecondaryHex: number;
  whiteFabricHex?: number;
  accentColorHex?: number;
  leatherHex?: number;
  trimGoldHex?: number;
  emissiveHex: number;
  faceStyle: ChibiFaceStyle;
}): ChibiMaterialSet {
  const faceTex = createChibiFaceTexture(opts.faceStyle);

  const skin = new THREE.MeshStandardMaterial({
    color: opts.skinCss,
    roughness: 0.74,
    metalness: 0.0,
  });

  const hair = new THREE.MeshStandardMaterial({
    color: opts.hairHex,
    roughness: 0.56,
    metalness: 0.04,
  });

  const hairHighlight = new THREE.MeshStandardMaterial({
    color: shiftHex(opts.hairHex, 1.38),
    roughness: 0.46,
    metalness: 0.08,
  });

  const outfitPrimary = new THREE.MeshStandardMaterial({
    color: opts.outfitPrimaryHex,
    roughness: 0.78,
    metalness: 0.08,
  });

  const outfitSecondary = new THREE.MeshStandardMaterial({
    color: opts.outfitSecondaryHex,
    roughness: 0.72,
    metalness: 0.1,
  });

  const whiteFabric = new THREE.MeshStandardMaterial({
    color: opts.whiteFabricHex ?? 0xf8fafc,
    roughness: 0.74,
    metalness: 0.04,
  });

  const accentColor = new THREE.MeshStandardMaterial({
    color: opts.accentColorHex ?? opts.outfitSecondaryHex,
    roughness: 0.62,
    metalness: 0.12,
  });

  const leather = new THREE.MeshStandardMaterial({
    color: opts.leatherHex ?? 0x3f2417,
    roughness: 0.52,
    metalness: 0.12,
  });

  const trimGold = new THREE.MeshStandardMaterial({
    color: opts.trimGoldHex ?? 0xfbbf24,
    roughness: 0.24,
    metalness: 0.86,
  });

  const steel = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.22,
    metalness: 0.88,
  });

  const emissiveAccent = new THREE.MeshStandardMaterial({
    color: opts.emissiveHex,
    emissive: opts.emissiveHex,
    emissiveIntensity: 0.95,
    roughness: 0.2,
    metalness: 0.25,
  });

  const eyeGloss = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.12,
    metalness: 0.1,
  });

  const face = new THREE.MeshStandardMaterial({
    ...(faceTex ? { map: faceTex } : {}),
    color: faceTex ? 0xffffff : opts.skinCss,
    roughness: 0.74,
    metalness: 0.0,
  });

  const allMats: THREE.Material[] = [
    skin,
    hair,
    hairHighlight,
    outfitPrimary,
    outfitSecondary,
    whiteFabric,
    accentColor,
    leather,
    trimGold,
    steel,
    emissiveAccent,
    eyeGloss,
    face,
  ];

  return {
    skin,
    hair,
    hairHighlight,
    outfitPrimary,
    outfitSecondary,
    whiteFabric,
    accentColor,
    leather,
    trimGold,
    steel,
    emissiveAccent,
    eyeGloss,
    face,
    dispose: () => {
      faceTex?.dispose();
      for (const m of allMats) m.dispose();
    },
  };
}
