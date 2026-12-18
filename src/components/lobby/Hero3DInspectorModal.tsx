import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Box, ChevronLeft, ChevronRight, Download, Play, RotateCcw, X } from 'lucide-react';
import { CHARACTER_DATABASE, HERO_LIST } from '../../game/characterDatabase';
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
  { id: 'front', label: 'Chính diện', pos: [0, 1.06, 3.68], target: [0, 0.88, 0] },
  { id: 'threeQuarter', label: 'Góc 3/4', pos: [2.48, 1.32, 2.92], target: [0, 0.88, 0] },
  { id: 'side', label: 'Cạnh bên', pos: [3.68, 1.06, 0.06], target: [0, 0.88, 0] },
  { id: 'back', label: 'Phía sau', pos: [0, 1.12, -3.68], target: [0, 0.88, 0] },
];

function createSoftShadowTex(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(2, 6, 23, 0.55)');
  g.addColorStop(0.6, 'rgba(2, 6, 23, 0.22)');
  g.addColorStop(1, 'rgba(2, 6, 23, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface Hero3DInspectorModalProps {
  heroId: string;
  onSelectHero?: (heroId: string) => void;
  onClose: () => void;
}

export const Hero3DInspectorModal: React.FC<Hero3DInspectorModalProps> = ({
  heroId,
  onSelectHero,
  onClose,
}) => {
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
    scene: THREE.Scene;
    renderer: THREE.WebGLRenderer;
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    pedRimMat: THREE.MeshStandardMaterial;
    swapHero: (nextHeroId: string, primaryHex: number, upgraded: boolean) => void;
  } | null>(null);

  const hero = CHARACTER_DATABASE[heroId] ?? CHARACTER_DATABASE.char_alan;
  const accent = `#${hero.palette.primaryHex.toString(16).padStart(6, '0')}`;
  const isUpgraded = hasStylizedChibiUpgrade(hero.id);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [onClose]);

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
    const width = Math.max(320, container.clientWidth || 720);
    const height = Math.max(280, container.clientHeight || 520);
    renderer.setSize(width, height, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.98;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.innerHTML = '';
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0f172a);
    scene.fog = new THREE.FogExp2(0x0f172a, 0.045);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.78;

    const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);
    const initialPreset = CAMERA_PRESETS.find((p) => p.id === 'threeQuarter')!;
    camera.position.set(...initialPreset.pos);

    const controls = new OrbitControls(camera, canvas);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.09;
    controls.minDistance = 1.8;
    controls.maxDistance = 6.5;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.04;
    controls.target.set(...initialPreset.target);
    controls.update();

    // Studio warm/cool 3-point lighting
    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x334155, 0.85);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff4d6, 1.72);
    keyLight.position.set(2.8, 4.6, 3.6);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(2048, 2048);
    keyLight.shadow.radius = 2.4;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 14;
    keyLight.shadow.camera.left = -2.4;
    keyLight.shadow.camera.right = 2.4;
    keyLight.shadow.camera.top = 2.8;
    keyLight.shadow.camera.bottom = -1.2;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.25);
    rimLight.position.set(-3.2, 2.4, -3.4);
    scene.add(rimLight);

    // Sculpted Studio Stone Pedestal grounded so top surface sits at y = 0.00
    const pedestalGrp = new THREE.Group();
    const pedBaseGeo = new THREE.CylinderGeometry(1.18, 1.28, 0.16, 36);
    const pedBaseMat = new THREE.MeshStandardMaterial({
      color: 0x1e293b,
      roughness: 0.55,
      metalness: 0.35,
    });
    const pedBase = new THREE.Mesh(pedBaseGeo, pedBaseMat);
    pedBase.position.y = -0.08;
    pedBase.receiveShadow = true;
    pedestalGrp.add(pedBase);

    const pedRimGeo = new THREE.TorusGeometry(1.18, 0.024, 10, 48);
    const pedRimMat = new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.45,
      roughness: 0.3,
      metalness: 0.75,
    });
    const pedRim = new THREE.Mesh(pedRimGeo, pedRimMat);
    pedRim.rotation.x = Math.PI / 2;
    pedRim.position.y = 0.002;
    pedestalGrp.add(pedRim);

    const shadowTex = createSoftShadowTex();
    const shadowMat = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
    });
    const shadowGeo = new THREE.CircleGeometry(0.62, 28);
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
        activeChibi.materials.setRimLight(0xbae6fd, 0.52);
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
    sceneCtxRef.current = { scene, renderer, camera, controls, pedRimMat, swapHero };

    const handleResize = () => {
      if (disposed || !container) return;
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(280, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
      renderer.render(scene, camera);
    };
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
    setExportStatus('Đang đóng gói mô hình & 8 Animation (.GLB)...');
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
      setExportStatus(`Đã xuất ${hero.id}-stylized-chibi.glb (${kb} KB · 8 AnimationClip).`);
    } catch {
      setExportStatus('Không thể xuất tệp .GLB lúc này.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`Kiểm tra mô hình 3D ${hero.name}`}
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="flex w-full max-w-[1040px] flex-col gap-3 rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/50 bg-slate-950 text-amber-300">
              <Box className="h-4.5 w-4.5" />
            </div>
            <div>
              <h3 className="font-display text-lg font-extrabold" style={{ color: accent }}>
                Mô hình 3D Stylized Chibi · {hero.name}
              </h3>
              <p className="text-xs text-slate-300">
                Xoay chuột để quan sát 360° · Kiểm tra tạo hình đa góc nhìn &amp; 8 Animation chiến đấu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {onSelectHero && (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  aria-label="Tướng trước"
                  onClick={() => {
                    const idx = HERO_LIST.findIndex((h) => h.id === hero.id);
                    const prev = HERO_LIST[(idx - 1 + HERO_LIST.length) % HERO_LIST.length];
                    setExportStatus(null);
                    setActiveAnim('Idle');
                    onSelectHero(prev.id);
                  }}
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-600 bg-slate-800 p-1.5 text-slate-200 hover:border-amber-400"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  aria-label="Tướng tiếp theo"
                  onClick={() => {
                    const idx = HERO_LIST.findIndex((h) => h.id === hero.id);
                    const next = HERO_LIST[(idx + 1) % HERO_LIST.length];
                    setExportStatus(null);
                    setActiveAnim('Idle');
                    onSelectHero(next.id);
                  }}
                  className="inline-flex cursor-pointer items-center justify-center rounded-lg border border-slate-600 bg-slate-800 p-1.5 text-slate-200 hover:border-amber-400"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              </div>
            )}
            {isUpgraded && (
              <button
                type="button"
                onClick={handleExportGlb}
                disabled={isExporting}
                className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-amber-400/70 bg-amber-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-amber-300 disabled:opacity-60"
              >
                <Download className="h-3.5 w-3.5" />
                {isExporting ? 'Đang xuất...' : 'Xuất .GLB'}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng trình xem 3D"
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400"
            >
              <X className="h-4 w-4" />
              Đóng
            </button>
          </div>
        </div>

        {/* Viewport + Sidebar Controls */}
        <div className="grid grid-cols-1 gap-3 lg:grid-cols-[minmax(0,1fr)_270px]">
          <div className="relative overflow-hidden rounded-xl border border-slate-700 bg-slate-950">
            {isUpgraded ? (
              <div
                ref={mountRef}
                data-testid="hero-3d-canvas"
                className="h-[390px] w-full sm:h-[470px]"
              />
            ) : (
              <div className="flex h-[390px] items-center justify-center p-6 text-center text-sm text-slate-300 sm:h-[470px]">
                Mô hình Stylized 3D Chibi của {hero.name} đang được nâng cấp.
              </div>
            )}

            {/* Quick Camera Angle Overlay (non-blur opaque pills) */}
            {isUpgraded && (
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5">
                {CAMERA_PRESETS.map((preset) => {
                  const selected = activeCamera === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => handleSelectCamera(preset.id)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                        selected
                          ? 'border-amber-400 bg-amber-400 text-slate-950'
                          : 'border-slate-600 bg-slate-900/95 text-slate-200 hover:border-sky-400'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* 8 Animation Controls */}
          <div className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/90 p-3">
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
                  Trạng thái Animation (8)
                </span>
                <button
                  type="button"
                  onClick={() => handleSelectAnim(activeAnim)}
                  title="Phát lại từ đầu"
                  aria-label="Phát lại Animation"
                  className="inline-flex cursor-pointer items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-semibold text-slate-300 hover:border-sky-400"
                >
                  <RotateCcw className="h-3 w-3" />
                  Lại
                </button>
              </div>
              <div className="grid grid-cols-2 gap-1.5 lg:grid-cols-1">
                {ALL_CHIBI_ANIMATION_STATES.map((state) => {
                  const isActive = activeAnim === state;
                  return (
                    <button
                      key={state}
                      type="button"
                      onClick={() => handleSelectAnim(state)}
                      className={`flex cursor-pointer items-center justify-between rounded-lg border px-2.5 py-2 text-left text-xs font-bold transition-colors ${
                        isActive
                          ? 'border-sky-400 bg-sky-500/20 text-white'
                          : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                      }`}
                    >
                      <span>{CHIBI_ANIM_LABELS_VI[state]}</span>
                      <Play
                        className={`h-3 w-3 ${isActive ? 'fill-sky-400 text-sky-400' : 'text-slate-500'}`}
                      />
                    </button>
                  );
                })}
              </div>
            </div>

            {exportStatus && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-950/60 px-2.5 py-2 text-[11px] font-semibold text-emerald-200">
                {exportStatus}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
