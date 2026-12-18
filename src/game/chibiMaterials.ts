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
  setHitFlash: (amount: number) => void;
  setRimLight: (colorHex: number, strength: number) => void;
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

interface MicroMapBank {
  weaveRoughness: THREE.DataTexture;
  leatherRoughness: THREE.DataTexture;
  hairBump: THREE.DataTexture;
  metalRoughness: THREE.DataTexture;
}

let cachedMicroMaps: MicroMapBank | null = null;

function getMicroMaps(): MicroMapBank | null {
  if (typeof document === 'undefined') return null;
  if (cachedMicroMaps) return cachedMicroMaps;

  const makeDataTex = (
    size: number,
    fillFn: (x: number, y: number) => number,
    repeatX: number,
    repeatY: number
  ): THREE.DataTexture => {
    const data = new Uint8Array(size * size * 4);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const v = THREE.MathUtils.clamp(Math.round(fillFn(x, y)), 0, 255);
        const idx = (y * size + x) * 4;
        data[idx] = v;
        data[idx + 1] = v;
        data[idx + 2] = v;
        data[idx + 3] = 255;
      }
    }
    const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
    tex.colorSpace = THREE.NoColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.needsUpdate = true;
    return tex;
  };

  // Subtle woven linen grain (keeps cloth rich and non-plastic)
  const weaveRoughness = makeDataTex(
    64,
    (x, y) => {
      const warp = Math.sin((x / 64) * Math.PI * 16);
      const weft = Math.sin((y / 64) * Math.PI * 16);
      return 234 + (warp * weft) * 18;
    },
    4,
    4
  );

  // Supple fine leather pebble texture
  const leatherRoughness = makeDataTex(
    64,
    (x, y) => {
      const a = Math.sin(x * 0.65 + Math.cos(y * 0.45) * 1.6);
      const b = Math.cos(y * 0.7 + Math.sin(x * 0.5) * 1.4);
      return 218 + (a + b) * 16;
    },
    3,
    3
  );

  // Silky vertical hair strand micro-grooves
  const hairBump = makeDataTex(
    64,
    (x, y) => {
      const strand = Math.sin((x / 64) * Math.PI * 22);
      const sub = Math.sin((x / 64) * Math.PI * 44 + (y / 64) * 2.0);
      return 145 + strand * 48 + sub * 18;
    },
    3,
    2
  );

  // Fine brushed metal grain
  const metalRoughness = makeDataTex(
    64,
    (x, y) => {
      const brush = Math.sin(y * 1.45 + Math.sin(x * 0.25) * 0.8);
      return 222 + brush * 24;
    },
    2,
    2
  );

  cachedMicroMaps = {
    weaveRoughness,
    leatherRoughness,
    hairBump,
    metalRoughness,
  };
  return cachedMicroMaps;
}

/**
 * Generates a crisp 512x512 stylized anime chibi face CanvasTexture
 * optimized for both close-up Lobby inspection and isometric battlefield readability.
 */
export function createChibiFaceTexture(style: ChibiFaceStyle): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;

  const size = 512;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d');
  if (!ctx) return null;

  // 1. Base skin + warm forehead hair-cast shadow & gentle chin glow
  ctx.fillStyle = style.skinCss;
  ctx.fillRect(0, 0, size, size);

  const foreheadShadow = ctx.createLinearGradient(0, 0, 0, 185);
  foreheadShadow.addColorStop(0, 'rgba(65, 28, 18, 0.22)');
  foreheadShadow.addColorStop(0.65, 'rgba(65, 28, 18, 0.08)');
  foreheadShadow.addColorStop(1, 'rgba(65, 28, 18, 0)');
  ctx.fillStyle = foreheadShadow;
  ctx.fillRect(0, 0, size, 185);

  if (style.cat) {
    // Stylized adorable black cat face (Ayumi)
    const muzzleGrad = ctx.createRadialGradient(256, 336, 12, 256, 336, 124);
    muzzleGrad.addColorStop(0, 'rgba(90, 104, 128, 0.56)');
    muzzleGrad.addColorStop(1, 'rgba(31, 41, 55, 0)');
    ctx.fillStyle = muzzleGrad;
    ctx.beginPath();
    ctx.ellipse(256, 338, 124, 90, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(244, 114, 182, 0.28)';
    ctx.beginPath();
    ctx.ellipse(120, 314, 44, 24, 0, 0, Math.PI * 2);
    ctx.ellipse(392, 314, 44, 24, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawCatEye = (cx: number, sign: -1 | 1) => {
      // Bold outline for isometric contrast
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.ellipse(cx, 244, 60, 56, sign * 0.12, 0, Math.PI * 2);
      ctx.fill();

      const irisG = ctx.createRadialGradient(cx, 238, 6, cx, 250, 54);
      irisG.addColorStop(0, '#fef9c3');
      irisG.addColorStop(0.5, '#facc15');
      irisG.addColorStop(1, '#b45309');
      ctx.fillStyle = irisG;
      ctx.beginPath();
      ctx.ellipse(cx, 246, 52, 48, sign * 0.12, 0, Math.PI * 2);
      ctx.fill();

      // Inner amber glow ring
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, 248, 38, 35, sign * 0.12, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();

      // Cat slit pupil
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.ellipse(cx, 246, 15, 36, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp specular catchlights
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 17, 226, 12.5, 0, Math.PI * 2);
      ctx.arc(cx + 16, 266, 6, 0, Math.PI * 2);
      ctx.fill();
    };
    drawCatEye(162, -1);
    drawCatEye(350, 1);

    // Cute pink nose with tiny highlight
    ctx.fillStyle = '#fb7185';
    ctx.beginPath();
    ctx.moveTo(240, 304);
    ctx.quadraticCurveTo(256, 296, 272, 304);
    ctx.quadraticCurveTo(256, 326, 240, 304);
    ctx.fill();

    // Classic 'w' cat smile
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(238, 334, 18, 0.1 * Math.PI, 0.92 * Math.PI);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(274, 334, 18, 0.08 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Whiskers
    ctx.strokeStyle = 'rgba(226, 232, 240, 0.8)';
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
    // 2. Soft Cel-Shaded Chibi Cheek Blush + Warm Highlight
    const blushAlpha = style.blushStrength ?? (style.lash ? 0.36 : 0.2);
    const drawBlush = (cx: number) => {
      const bg = ctx.createRadialGradient(cx, 316, 6, cx, 316, 52);
      bg.addColorStop(0, `rgba(244, 114, 182, ${blushAlpha})`);
      bg.addColorStop(1, 'rgba(244, 114, 182, 0)');
      ctx.fillStyle = bg;
      ctx.beginPath();
      ctx.ellipse(cx, 316, 52, 25, 0, 0, Math.PI * 2);
      ctx.fill();

      if (style.lash) {
        ctx.strokeStyle = 'rgba(244, 114, 182, 0.45)';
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
    drawBlush(126);
    drawBlush(386);

    // 3. Detailed Expressive Anime Chibi Eyes (slightly enlarged & crisper for isometric view)
    const drawAnimeEye = (cx: number, side: -1 | 1) => {
      const cy = 224;
      const rx = 55;
      const ry = style.lash ? 61 : 51;

      // Soft upper eyelid ambient shadow
      ctx.fillStyle = 'rgba(24, 16, 20, 0.22)';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 2, rx + 5, ry + 5, 0, 0, Math.PI * 2);
      ctx.fill();

      // Crisp sclera
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Upper sclera cel-shadow
      const scleraShadow = ctx.createLinearGradient(0, cy - ry, 0, cy + 16);
      scleraShadow.addColorStop(0, 'rgba(148, 163, 184, 0.45)');
      scleraShadow.addColorStop(1, 'rgba(148, 163, 184, 0)');
      ctx.fillStyle = scleraShadow;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();

      // Layered iris gradient (deep dark top -> vibrant eye color -> warm luminous bounce)
      const irisRx = style.lash ? 40 : 37;
      const irisRy = style.lash ? 48 : 42;
      const irisGrad = ctx.createLinearGradient(0, cy - irisRy, 0, cy + irisRy);
      irisGrad.addColorStop(0, '#090d16');
      irisGrad.addColorStop(0.24, '#1e293b');
      irisGrad.addColorStop(0.5, style.eyeCss);
      irisGrad.addColorStop(0.84, style.eyeCss);
      irisGrad.addColorStop(1, '#fef08a');
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, irisRx, irisRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Fine iris rim shadow for jewel-like depth
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, irisRx, irisRy, 0, 0, Math.PI * 2);
      ctx.stroke();

      // Deep pupil
      ctx.fillStyle = '#090d16';
      ctx.beginPath();
      ctx.ellipse(cx, cy + 1, irisRx * 0.43, irisRy * 0.45, 0, 0, Math.PI * 2);
      ctx.fill();

      // Lower luminous crescent inside iris
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.72)';
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.arc(cx, cy + 4, irisRx * 0.65, 0.18 * Math.PI, 0.82 * Math.PI);
      ctx.stroke();

      // Multi-catchlight anime gloss
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx - 15, cy - 17, 13.5, 11, -0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 14, cy + 17, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(cx + 16, cy - 15, 3.6, 0, Math.PI * 2);
      ctx.fill();

      // Thick sculpted upper lash line & outer wing
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = style.lash ? 14 : 12;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.ellipse(cx, cy - 1, rx + 2, ry, 0, Math.PI * 1.05, Math.PI * 1.95);
      ctx.stroke();

      if (style.lash) {
        ctx.lineWidth = 7;
        ctx.beginPath();
        ctx.moveTo(cx + side * (rx - 4), cy - 16);
        ctx.quadraticCurveTo(cx + side * (rx + 13), cy - 26, cx + side * (rx + 18), cy - 35);
        ctx.stroke();
      }

      // Thin warm lower lid contour
      ctx.strokeStyle = 'rgba(68, 34, 24, 0.48)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 2, rx * 0.72, ry * 0.94, 0, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
    };
    drawAnimeEye(170, -1);
    drawAnimeEye(342, 1);

    // 4. Expressive Eyebrows
    ctx.strokeStyle = style.hairCss;
    ctx.lineWidth = style.lash ? 7.5 : 9.5;
    ctx.lineCap = 'round';
    const browSlope =
      style.expression === 'fierce' || style.expression === 'confident'
        ? 14
        : style.expression === 'gentle' || style.expression === 'serene'
          ? -6
          : 4;
    for (const side of [-1, 1] as const) {
      const bx = side === -1 ? 170 : 342;
      ctx.beginPath();
      ctx.moveTo(bx - side * 46, 150 - browSlope * 0.5);
      ctx.quadraticCurveTo(bx, 136 - browSlope * 0.2, bx + side * 42, 150 + browSlope);
      ctx.stroke();
    }

    // 5. Subtle anime nose shadow + tiny warm nose-tip highlight
    ctx.fillStyle = 'rgba(148, 76, 52, 0.48)';
    ctx.beginPath();
    ctx.ellipse(256, 286, 4.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(254, 280, 2.6, 0, Math.PI * 2);
    ctx.fill();

    // 6. Expressive Mouth
    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 5.2;
    ctx.lineCap = 'round';
    if (style.expression === 'cheerful') {
      ctx.fillStyle = '#fb7185';
      ctx.beginPath();
      ctx.moveTo(228, 326);
      ctx.quadraticCurveTo(256, 330, 284, 326);
      ctx.quadraticCurveTo(256, 362, 228, 326);
      ctx.fill();
      ctx.stroke();
      // Tiny tongue tint
      ctx.fillStyle = '#fda4af';
      ctx.beginPath();
      ctx.ellipse(256, 344, 12, 5, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (style.expression === 'confident' || style.expression === 'fierce') {
      ctx.beginPath();
      ctx.moveTo(232, 332);
      ctx.quadraticCurveTo(258, 343, 284, 324);
      ctx.stroke();
    } else if (style.expression === 'cool') {
      ctx.beginPath();
      ctx.moveTo(236, 332);
      ctx.quadraticCurveTo(256, 335, 276, 330);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.arc(256, 320, 22, 0.22 * Math.PI, 0.78 * Math.PI);
      ctx.stroke();
    }

    // 7. Rectangular tactical glasses with diagonal lens sheen (Captain)
    if (style.hasGlasses) {
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 8;
      ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
      for (const gx of [170, 342]) {
        ctx.beginPath();
        ctx.roundRect(gx - 60, 174, 120, 94, 14);
        ctx.fill();
        ctx.stroke();

        // Subtle diagonal glass highlight streak
        ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(gx - 38, 190);
        ctx.lineTo(gx - 10, 252);
        ctx.stroke();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 8;
      }
      ctx.beginPath();
      ctx.moveTo(230, 212);
      ctx.lineTo(282, 212);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.generateMipmaps = true;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  return tex;
}

function shiftHex(hex: number, factor: number): number {
  const c = new THREE.Color(hex);
  c.multiplyScalar(factor);
  return c.getHex();
}

function mixHex(hexA: number, hexB: number, t: number): number {
  const c = new THREE.Color(hexA);
  c.lerp(new THREE.Color(hexB), t);
  return c.getHex();
}

function applyStylizedRimShader(
  mat: THREE.MeshStandardMaterial,
  shared: {
    rimColor: { value: THREE.Color };
    hitFlash: { value: number };
    strengthEntries: Array<{ uniform: { value: number }; scale: number }>;
  },
  rimScale: number,
  baseRimStrength: number
): void {
  const rimStrengthUniform = { value: baseRimStrength * rimScale };
  shared.strengthEntries.push({ uniform: rimStrengthUniform, scale: rimScale });

  mat.customProgramCacheKey = () => 'chibi_stylized_rim_v1';
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uChibiRimColor = shared.rimColor;
    shader.uniforms.uChibiRimStrength = rimStrengthUniform;
    shader.uniforms.uChibiHitFlash = shared.hitFlash;

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec3 uChibiRimColor;
        uniform float uChibiRimStrength;
        uniform float uChibiHitFlash;`
      )
      .replace(
        '#include <opaque_fragment>',
        `vec3 chibiViewDir = normalize( vViewPosition );
        float chibiRim = pow( 1.0 - clamp( dot( normal, chibiViewDir ), 0.0, 1.0 ), 2.8 );
        float chibiTopMask = smoothstep( -0.32, 0.82, normal.y );
        outgoingLight += uChibiRimColor * ( chibiRim * chibiTopMask * uChibiRimStrength );
        outgoingLight = mix( outgoingLight, vec3( 1.15, 1.02, 0.96 ), clamp( uChibiHitFlash, 0.0, 1.0 ) * 0.72 );
        #include <opaque_fragment>`
      );
  };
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
  const micro = getMicroMaps();

  const baseRimStrength = 0.52;
  const rimShared = {
    rimColor: { value: new THREE.Color(0xcbeafe) },
    hitFlash: { value: 0 },
    strengthEntries: [] as Array<{ uniform: { value: number }; scale: number }>,
  };

  // Soft matte skin with subtle warm subsurface sheen (zero plastic gloss)
  const skin = new THREE.MeshPhysicalMaterial({
    color: opts.skinCss,
    roughness: 0.72,
    metalness: 0.0,
    sheen: 0.28,
    sheenRoughness: 0.78,
    sheenColor: new THREE.Color(0xffb4a2),
  });
  applyStylizedRimShader(skin, rimShared, 0.78, baseRimStrength);

  // Silky stylized anime hair with directional sheen & subtle strand micro-grooves
  const hairSheenColor = new THREE.Color(mixHex(opts.hairHex, 0xffffff, 0.48));
  const hair = new THREE.MeshPhysicalMaterial({
    color: opts.hairHex,
    roughness: 0.42,
    metalness: 0.02,
    sheen: 0.76,
    sheenRoughness: 0.32,
    sheenColor: hairSheenColor,
    clearcoat: 0.2,
    clearcoatRoughness: 0.44,
    ...(micro ? { bumpMap: micro.hairBump, bumpScale: 0.008 } : {}),
  });
  applyStylizedRimShader(hair, rimShared, 1.08, baseRimStrength);

  const hairHighlight = new THREE.MeshPhysicalMaterial({
    color: shiftHex(opts.hairHex, 1.32),
    roughness: 0.36,
    metalness: 0.04,
    sheen: 0.84,
    sheenRoughness: 0.25,
    sheenColor: new THREE.Color(mixHex(opts.hairHex, 0xffffff, 0.64)),
    clearcoat: 0.24,
    clearcoatRoughness: 0.38,
    ...(micro ? { bumpMap: micro.hairBump, bumpScale: 0.006 } : {}),
  });
  applyStylizedRimShader(hairHighlight, rimShared, 1.15, baseRimStrength);

  // Woven matte cloth materials (tactile sheen, zero plastic specular)
  const outfitPrimary = new THREE.MeshPhysicalMaterial({
    color: opts.outfitPrimaryHex,
    roughness: 0.8,
    metalness: 0.04,
    sheen: 0.58,
    sheenRoughness: 0.68,
    sheenColor: new THREE.Color(mixHex(opts.outfitPrimaryHex, 0xe2e8f0, 0.38)),
    ...(micro ? { roughnessMap: micro.weaveRoughness } : {}),
  });
  applyStylizedRimShader(outfitPrimary, rimShared, 1.1, baseRimStrength);

  const outfitSecondary = new THREE.MeshPhysicalMaterial({
    color: opts.outfitSecondaryHex,
    roughness: 0.74,
    metalness: 0.06,
    sheen: 0.6,
    sheenRoughness: 0.62,
    sheenColor: new THREE.Color(mixHex(opts.outfitSecondaryHex, 0xffffff, 0.4)),
    ...(micro ? { roughnessMap: micro.weaveRoughness } : {}),
  });
  applyStylizedRimShader(outfitSecondary, rimShared, 1.05, baseRimStrength);

  const whiteFabric = new THREE.MeshPhysicalMaterial({
    color: opts.whiteFabricHex ?? 0xf8fafc,
    roughness: 0.76,
    metalness: 0.02,
    sheen: 0.48,
    sheenRoughness: 0.64,
    sheenColor: new THREE.Color(0xffffff),
    ...(micro ? { roughnessMap: micro.weaveRoughness } : {}),
  });
  applyStylizedRimShader(whiteFabric, rimShared, 0.68, baseRimStrength);

  const accentColor = new THREE.MeshPhysicalMaterial({
    color: opts.accentColorHex ?? opts.outfitSecondaryHex,
    roughness: 0.62,
    metalness: 0.1,
    sheen: 0.52,
    sheenRoughness: 0.52,
    sheenColor: new THREE.Color(mixHex(opts.accentColorHex ?? opts.outfitSecondaryHex, 0xffffff, 0.48)),
  });
  applyStylizedRimShader(accentColor, rimShared, 0.96, baseRimStrength);

  // Supple semi-matte leather
  const leather = new THREE.MeshPhysicalMaterial({
    color: opts.leatherHex ?? 0x3f2417,
    roughness: 0.5,
    metalness: 0.12,
    sheen: 0.18,
    sheenRoughness: 0.48,
    sheenColor: new THREE.Color(0x94a3b8),
    ...(micro ? { roughnessMap: micro.leatherRoughness } : {}),
  });
  applyStylizedRimShader(leather, rimShared, 1.05, baseRimStrength);

  // Brushed anisotropic gold & steel metals
  const trimGold = new THREE.MeshPhysicalMaterial({
    color: opts.trimGoldHex ?? 0xfbbf24,
    roughness: 0.22,
    metalness: 0.9,
    anisotropy: 0.68,
    clearcoat: 0.14,
    clearcoatRoughness: 0.25,
    ...(micro ? { roughnessMap: micro.metalRoughness } : {}),
  });
  applyStylizedRimShader(trimGold, rimShared, 0.62, baseRimStrength);

  const steel = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.2,
    metalness: 0.92,
    anisotropy: 0.72,
    clearcoat: 0.12,
    clearcoatRoughness: 0.22,
    ...(micro ? { roughnessMap: micro.metalRoughness } : {}),
  });
  applyStylizedRimShader(steel, rimShared, 0.68, baseRimStrength);

  const emissiveAccent = new THREE.MeshStandardMaterial({
    color: opts.emissiveHex,
    emissive: opts.emissiveHex,
    emissiveIntensity: 0.9,
    roughness: 0.22,
    metalness: 0.22,
  });

  const eyeGloss = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.14,
    metalness: 0.08,
  });

  const face = new THREE.MeshPhysicalMaterial({
    ...(faceTex ? { map: faceTex } : {}),
    color: faceTex ? 0xffffff : opts.skinCss,
    roughness: 0.78,
    metalness: 0.0,
    sheen: 0.18,
    sheenRoughness: 0.85,
    sheenColor: new THREE.Color(0xfca5a5),
  });
  applyStylizedRimShader(face, rimShared, 0.6, baseRimStrength);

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
    setHitFlash: (amount: number) => {
      rimShared.hitFlash.value = THREE.MathUtils.clamp(amount, 0, 1);
    },
    setRimLight: (colorHex: number, strength: number) => {
      rimShared.rimColor.value.setHex(colorHex);
      for (const entry of rimShared.strengthEntries) {
        entry.uniform.value = strength * entry.scale;
      }
    },
    dispose: () => {
      faceTex?.dispose();
      for (const m of allMats) m.dispose();
    },
  };
}
