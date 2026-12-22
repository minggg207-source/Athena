import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Download, Play, RotateCcw } from 'lucide-react';
import { CHARACTER_DATABASE } from '../../game/characterDatabase';
import {
  ALL_CHIBI_ANIMATION_STATES,
  CHIBI_ANIM_LABELS_VI,
  type ChibiAnimStateName,
} from '../../game/chibiAnimations';
import {
  buildStylizedChibiHero,
  exportChibiHeroToGlb,
  hasStylizedChibiUpgrade,
} from '../../game/chibiHeroBuilder';
import { detectSoftwareWebGL } from '../../game/threeScene';

type CameraPresetId = 'front' | 'threeQuarter' | 'side' | 'back';

const CAMERA_PRESETS: Array<{
  id: CameraPresetId;
  label: string;
  pos: [number, number, number];
  target: [number, number, number];
}> = [
  { id: 'front', label: 'Chính diện', pos: [0, 1.08, 3.85], target: [0, 0.9, 0] },
  { id: 'threeQuarter', label: 'Góc 3/4', pos: [2.52, 1.32, 3.05], target: [0, 0.9, 0] },
  { id: 'side', label: 'Cạnh bên', pos: [3.85, 1.08, 0.06], target: [0, 0.9, 0] },
  { id: 'back', label: 'Phía sau', pos: [0, 1.12, -3.85], target: [0, 0.9, 0] },
];

function createSoftShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(2, 6, 23, 0.58)');
  g.addColorStop(0.6, 'rgba(2, 6, 23, 0.24)');
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface Hero3DStageProps {
  heroId: string;
  className?: string;
}

export const Hero3DStage: React.FC<Hero3DStageProps> = ({ heroId, className }) => {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [activeAnim, setActiveAnim] = useState<ChibiAnimStateName>('Idle');
  const [activeCamera, setActiveCamera] = useState<CameraPresetId>('threeQuarter');
  const [exportStatus, setExportStatus] = useState<string | null>(null);
  const [isExporting, setIsExporting] = useState(false);

  const controlsRef = useRef<{
    setAnim: (state: ChibiAnimStateName, restart?: boolean) => void;
    setPreset: (preset: CameraPresetId) => void;
  } | null>(null);

  const sceneCtxRef = useRef<{
    swapHero: (nextHeroId: string, primaryHex: number, upgraded: boolean) => void;
  } | null>(null);

  const hero = CHARACTER_DATABASE[heroId] ?? CHARACTER_DATABASE.char_alan;
  const isUpgraded = hasStylizedChibiUpgrade(hero.id);

  useEffect(() => {
    setActiveAnim('Idle');
    setExportStatus(null);
  }, [hero.id]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let disposed = false;
    let rafId = 0;
    let timerId = 0;

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    let swHint = false;
    if (probeGl) {
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const rName = String(
        dbg
          ? probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)
          : probeGl.getParameter(probeGl.RENDERER)
      );
      swHint = /swiftshader|llvmpipe|software|mesa/i.test(rName);
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    }

    const renderer = new THREE.WebGLRenderer({
      antialias: !swHint,
      alpha: false,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    const isSoftwareGl = swHint || detectSoftwareWebGL(renderer);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    const width = Math.max(300, container.clientWidth || 640);
    const height = Math.max(300, container.clientHeight || 480);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.02;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1222);
    scene.fog = new THREE.FogExp2(0x0b1222, 0.04);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.82;

    const camera = new THREE.PerspectiveCamera(35, width / height, 0.1, 60);
    const initialPreset = CAMERA_PRESETS.find((p) => p.id === 'threeQuarter')!;
    camera.position.set(...initialPreset.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.09;
    controls.minDistance = 1.75;
    controls.maxDistance = 6.8;
    controls.minPolarAngle = 0.2;
    controls.maxPolarAngle = Math.PI / 2 - 0.03;
    controls.target.set(...initialPreset.target);
    controls.update();

    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.92);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4d6, 1.78);
    keyLight.position.set(2.8, 4.8, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.radius = 2.2;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.3);
    rimLight.position.set(-3.2, 2.5, -3.5);
    scene.add(rimLight);

    const pedestalGrp = new THREE.Group();
    const pedBaseGeo = new THREE.CylinderGeometry(1.22, 1.34, 0.16, 40);
    const pedBaseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.52,
      metalness: 0.38,
    });
    const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
    pedBase.position.y = -0.08;
    pedBase.receiveShadow = true;
    pedestalGrp.add(pedBase);

    const pedRimGeo = new THREE.TorusGeometry(1.22, 0.026, 10, 48);
    const pedRimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.48,
      roughness: 0.28,
      metalness: 0.78,
    });
    const pedRim = new THREE.Mesh(pedRimGeo, pedRimMat);
    pedRim.rotation.x = Math.PI / 2;
    pedRim.position.y = 0.003;
    pedestalGrp.add(pedRim);

    const shadowTex = createSoftShadowTex();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowGeo = new THREE.CircleGeometry(0.66, 28);
    const shadowDisc = new THREE.Mesh(shadowGeo, shadowMat);
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.015;
    pedestalGrp.add(shadowDisc);
    scene.add(pedestalGrp);

    let activeChibi: ReturnType<typeof buildStylizedChibiHero> | null = null;
    let mixer: THREE.AnimationMixer | null = null;
    let actions = {} as Record<ChibiAnimStateName, THREE.AnimationAction>;
    let currentState: ChibiAnimStateName = 'Idle';

    const swapHero = (nextHeroId: string, primaryHex: number, upgraded: boolean) => {
      if (mixer) {
        mixer.stopAllAction();
        mixer = null;
      }
      if (activeChibi) {
        scene.remove(activeChibi.bodyRoot);
        activeChibi.dispose();
        activeChibi = null;
      }
      pedRimMat.color.setHex(primaryHex);
      pedRimMat.emissive.setHex(primaryHex);
      actions = {} as Record<ChibiAnimStateName, THREE.AnimationAction>;
      currentState = 'Idle';

      if (upgraded) {
        activeChibi = buildStylizedChibiHero(nextHeroId);
        activeChibi.bodyRoot.traverse((obj) => {
          if ((obj as THREE.Mesh).isMesh) {
            const m = obj as THREE.Mesh;
            const mat = Array.isArray(m.material) ? m.material[0] : m.material;
            if (!mat?.transparent) {
              m.castShadow = true;
              m.receiveShadow = true;
            }
          }
        });
        activeChibi.materials.setRimLight(0xbae6fd, 0.56);
        scene.add(activeChibi.bodyRoot);

        mixer = new THREE.AnimationMixer(activeChibi.bodyRoot);
        for (const state of ALL_CHIBI_ANIMATION_STATES) {
          const action = mixer.clipAction(activeChibi.clips[state]);
          if (state === 'Defeat') {
            action.setLoop(THREE.LoopOnce, 1);
            action.clampWhenFinished = true;
          } else {
            action.setLoop(THREE.LoopRepeat, Infinity);
          }
          actions[state] = action;
        }
        actions.Idle.play();
        mixer.update(0.016);
      }
      renderer.render(scene, camera);
    };

    const setAnim = (nextState: ChibiAnimStateName, restart = false) => {
      const next = actions[nextState];
      if (!next || !mixer) return;
      if (currentState === nextState && !restart) return;
      for (const state of ALL_CHIBI_ANIMATION_STATES) {
        if (state !== nextState && actions[state]) {
          actions[state].stop();
        }
      }
      next.enabled = true;
      next.setEffectiveTimeScale(1);
      next.setEffectiveWeight(1);
      next.reset();
      next.play();
      currentState = nextState;
      mixer.update(0.016);
      renderer.render(scene, camera);
    };

    const setPreset = (presetId: CameraPresetId) => {
      const found = CAMERA_PRESETS.find((p) => p.id === presetId);
      if (!found) return;
      camera.position.set(...found.pos);
      controls.target.set(...found.target);
      controls.update();
      renderer.render(scene, camera);
    };

    controlsRef.current = { setAnim, setPreset };
    sceneCtxRef.current = { swapHero };

    const handleResize = () => {
      if (disposed || !container) return;
      const w = Math.max(300, container.clientWidth);
      const h = Math.max(300, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(handleResize) : null;
    ro?.observe(container);
    window.addEventListener('resize', handleResize);

    let lastTime = performance.now();
    const scheduleNext = (fn: () => void) => {
      if (disposed) return;
      if (isSoftwareGl) {
        const gl = renderer.getContext() as WebGL2RenderingContext;
        if (typeof gl.fenceSync === 'function' && typeof gl.getSyncParameter === 'function') {
          const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
          gl.flush();
          const poll = () => {
            if (disposed) {
              if (sync) gl.deleteSync(sync);
              return;
            }
            const status = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
            if (status === gl.UNSIGNALED) {
              timerId = window.setTimeout(poll, 5);
            } else {
              if (sync) gl.deleteSync(sync);
              timerId = window.setTimeout(fn, 45);
            }
          };
          timerId = window.setTimeout(poll, 5);
        } else {
          timerId = window.setTimeout(fn, 45);
        }
      } else {
        rafId = window.requestAnimationFrame(fn);
      }
    };

    const tick = () => {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min(0.25, Math.max(0.008, (now - lastTime) / 1000));
      lastTime = now;
      if (mixer) mixer.update(dt);
      controls.update();
      renderer.render(scene, camera);
      scheduleNext(tick);
    };
    scheduleNext(tick);

    return () => {
      disposed = true;
      ro?.disconnect();
      controlsRef.current = null;
      sceneCtxRef.current = null;
      window.removeEventListener('resize', handleResize);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (timerId) window.clearTimeout(timerId);
      if (mixer) mixer.stopAllAction();
      activeChibi?.dispose();
      pedBaseGeo.dispose();
      pedBaseMat.dispose();
      pedRimGeo.dispose();
      pedRimMat.dispose();
      shadowGeo.dispose();
      shadowMat.dispose();
      shadowTex.dispose();
      envTarget.dispose();
      pmrem.dispose();
      controls.dispose();
      renderer.dispose();
      container.innerHTML = '';
    };
  }, []);

  useEffect(() => {
    sceneCtxRef.current?.swapHero(hero.id, hero.palette.primaryHex, isUpgraded);
  }, [hero.id, hero.palette.primaryHex, isUpgraded]);

  const handleSelectAnim = (state: ChibiAnimStateName) => {
    const isRestart = activeAnim === state;
    setActiveAnim(state);
    controlsRef.current?.setAnim(state, isRestart);
  };

  const handleSelectCamera = (presetId: CameraPresetId) => {
    setActiveCamera(presetId);
    controlsRef.current?.setPreset(presetId);
  };

  const handleExportGlb = async () => {
    if (!isUpgraded || isExporting) return;
    setIsExporting(true);
    setExportStatus('Đang đóng gói mô hình .GLB...');
    try {
      const buffer = await exportChibiHeroToGlb(hero.id);
      const blob = new Blob([buffer], { type: 'model/gltf-binary' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${hero.id}-stylized-chibi.glb`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      const kb = Math.max(1, Math.round(buffer.byteLength / 1024));
      setExportStatus(`Đã xuất ${hero.id}-stylized-chibi.glb (${kb} KB).`);
    } catch {
      setExportStatus('Không thể xuất tệp .GLB lúc này.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div className={`flex flex-col gap-2.5 ${className ?? ''}`}>
      <div className="relative overflow-hidden rounded-2xl border border-slate-700/85 bg-slate-950 shadow-2xl">
        {isUpgraded ? (
          <div
            ref={mountRef}
            data-testid="hero-inline-3d-canvas"
            className="h-[380px] w-full sm:h-[440px] lg:h-[500px]"
          />
        ) : (
          <div className="flex h-[380px] items-center justify-center p-6 text-center text-sm text-slate-300 sm:h-[440px] lg:h-[500px]">
            Mô hình 3D của {hero.name} đang được nâng cấp.
          </div>
        )}

        {/* Top-left subtle hint */}
        {isUpgraded && (
          <div className="pointer-events-none absolute top-3 left-3 rounded-lg border border-slate-700/80 bg-slate-950/88 px-2.5 py-1 text-[11px] font-semibold text-slate-300">
            Kéo để xoay 360° · Cuộn để phóng to
          </div>
        )}

        {/* Top-right Export GLB */}
        {isUpgraded && (
          <button
            type="button"
            onClick={handleExportGlb}
            disabled={isExporting}
            className="absolute top-3 right-3 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/70 bg-slate-950/92 px-2.5 py-1.5 text-[11px] font-bold text-amber-200 hover:bg-amber-400 hover:text-slate-950 transition-colors disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {isExporting ? 'Đang xuất...' : 'Xuất .GLB'}
          </button>
        )}

        {/* Bottom Camera Presets */}
        {isUpgraded && (
          <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
            {CAMERA_PRESETS.map((preset) => {
              const selected = activeCamera === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => handleSelectCamera(preset.id)}
                  className={`cursor-pointer rounded-lg border px-2.5 py-1 text-[11px] font-bold transition-colors ${
                    selected
                      ? 'border-amber-400 bg-amber-400 text-slate-950'
                      : 'border-slate-600 bg-slate-900/92 text-slate-200 hover:border-sky-400'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* 8 Animation Controls Strip */}
      {isUpgraded && (
        <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-2.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              Động tác chiến đấu ({ALL_CHIBI_ANIMATION_STATES.length})
            </span>
            <button
              type="button"
              onClick={() => handleSelectAnim(activeAnim)}
              className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-slate-300 hover:border-sky-400"
            >
              <RotateCcw className="h-3 w-3" />
              Phát lại
            </button>
          </div>
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
            {ALL_CHIBI_ANIMATION_STATES.map((state) => {
              const isActive = activeAnim === state;
              return (
                <button
                  key={state}
                  type="button"
                  onClick={() => handleSelectAnim(state)}
                  className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-1.5 text-left text-[11px] font-bold transition-colors ${
                    isActive
                      ? 'border-sky-400 bg-sky-500/20 text-white'
                      : 'border-slate-800 bg-slate-900/90 text-slate-300 hover:border-slate-600'
                  }`}
                >
                  <span className="truncate">{CHIBI_ANIM_LABELS_VI[state]}</span>
                  <Play
                    className={`ml-1 h-3 w-3 shrink-0 ${
                      isActive ? 'fill-sky-400 text-sky-400' : 'text-slate-500'
                    }`}
                  />
                </button>
              );
            })}
          </div>
          {exportStatus && (
            <div className="mt-2 rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200">
              {exportStatus}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
