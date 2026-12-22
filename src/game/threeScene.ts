import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { GLTFLoader, type GLTF } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { CHARACTER_DATABASE } from './characterDatabase';
import {
  BOARD_COLS,
  BOARD_ROWS,
  gridToWorld,
  MAP_01_OUTSKIRTS,
  type MapDefinition,
  ROW_LABELS,
  TILE_SIZE,
} from './mapDatabase';
import {
  attachDetailedHeroWeaponAndExtras,
  createSharedHeroAssetBank,
  hideAllHeroSignatureExtras,
  updateHeroSignatureVisuals,
  type HeroVisualRigRefs,
  type SharedHeroAssetBank,
} from './heroRigVisuals';
import { type ChibiAnimStateName } from './chibiAnimations';
import { buildStylizedChibiHero, hasStylizedChibiUpgrade } from './chibiHeroBuilder';
import type { ChibiMaterialSet } from './chibiMaterials';
import { SkillVfxManager } from './skillVfx';
import type {
  BoardTrap,
  CombatEvent,
  CombatHero,
  GridCoord,
  LightPathTile,
  LobbyBackgroundId,
  MapTimeOfDay,
  Projectile,
  StarfallZone,
  TacticalActionMode,
  TacticalPhase,
  Vec3,
} from './types';

export interface ProjectedPoint {
  x: number;
  y: number;
  visible: boolean;
}

export interface ArenaHitResult {
  heroId?: string;
  gridCell?: GridCoord;
  point?: Vec3;
}

interface HeroMoveTrack {
  waypoints: Vec3[];
  elapsed: number;
  duration: number;
}

interface HeroVisualRig extends HeroVisualRigRefs {
  hitProxy: THREE.Mesh;
  teamRing: THREE.Mesh;
  activeRing: THREE.Mesh;
  lockRing: THREE.Mesh;
  shieldDome: THREE.Mesh;
  shieldMat: THREE.MeshBasicMaterial;
  shadowDisc: THREE.Mesh;
  hitFlashTimer: number;
  actionAnimTimer: number;
  actionAnimDuration: number;
  actionSlot: 'BASIC' | 'SKILL_1' | 'PASSIVE' | null;
  trailTimer: number;
  moveTrack: HeroMoveTrack | null;
  mixer: THREE.AnimationMixer | null;
  idleAction: THREE.AnimationAction | null;
  moveAction: THREE.AnimationAction | null;
  attackAction: THREE.AnimationAction | null;
  chibiActions?: Record<ChibiAnimStateName, THREE.AnimationAction>;
  chibiMaterials?: ChibiMaterialSet;
  chibiDispose?: () => void;
  activeClipName: string;
}

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  color: THREE.Color;
}

interface VfxRing {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
  startScale: number;
  endScale: number;
}

interface VfxBeam {
  mesh: THREE.Mesh;
  mat: THREE.MeshBasicMaterial;
  life: number;
  maxLife: number;
}

interface CinematicShot {
  active: boolean;
  elapsed: number;
  duration: number;
  savedCamPos: THREE.Vector3;
  savedTarget: THREE.Vector3;
  shotCamPos: THREE.Vector3;
  shotTarget: THREE.Vector3;
}

const MAX_PARTICLES = 160;
const MAX_RINGS = 28;
const MAX_BEAMS = 12;

export function detectSoftwareWebGL(renderer: THREE.WebGLRenderer): boolean {
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const name = String(
      dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)
    );
    return /swiftshader|llvmpipe|software|mesa/i.test(name);
  } catch {
    return false;
  }
}

export class EclipseRenderer {
  public readonly container: HTMLElement;
  public readonly renderer: THREE.WebGLRenderer;
  public readonly scene: THREE.Scene;
  public readonly camera: THREE.PerspectiveCamera;
  public readonly controls: OrbitControls;
  public readonly isSoftwareGl: boolean;

  private readonly pmremGenerator: THREE.PMREMGenerator;
  private readonly envRenderTarget: THREE.WebGLRenderTarget;
  private readonly toonMatCache = new Map<number, THREE.MeshToonMaterial>();
  private readonly toonGradientMap: THREE.DataTexture;
  private readonly shadowTexture: THREE.CanvasTexture;
  private readonly heroRigs = new Map<string, HeroVisualRig>();
  private readonly heroHitMeshes: THREE.Mesh[] = [];
  private readonly gltfTemplates = new Map<string, GLTF>();
  private readonly gltfLoader = new GLTFLoader();

  private readonly arenaGroup = new THREE.Group();
  private readonly arenaStaticGroup = new THREE.Group();
  private readonly arenaAtmosphereGroup = new THREE.Group();
  private currentMap: MapDefinition = MAP_01_OUTSKIRTS;
  private arenaTimeOfDay: MapTimeOfDay = 'DAY';
  private arenaAtmosphereBuilt = false;
  private arenaSkyMat: THREE.MeshBasicMaterial | null = null;
  private sunGroup: THREE.Group | null = null;
  private moonGroup: THREE.Group | null = null;
  private starFieldMesh: THREE.Points | null = null;
  private cloudClusters: Array<{ grp: THREE.Group; speed: number; baseY: number; phase: number }> = [];
  private cloudShadowMesh: THREE.Mesh | null = null;
  private cloudShadowTex: THREE.CanvasTexture | null = null;
  private windRibbons: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; speed: number; baseY: number; baseZ: number; phase: number }> = [];
  private fireflyMesh: THREE.Points | null = null;
  private fireflyBasePos: Float32Array | null = null;
  private stoneFloorTex: THREE.CanvasTexture | null = null;
  private chessTileTex: THREE.CanvasTexture | null = null;
  private teamRingTexA: THREE.CanvasTexture | null = null;
  private teamRingTexB: THREE.CanvasTexture | null = null;
  private activeRingTex: THREE.CanvasTexture | null = null;
  private lockRingTex: THREE.CanvasTexture | null = null;
  private readonly heroAssets: SharedHeroAssetBank;
  private skillVfx!: SkillVfxManager;

  private readonly lobbyWorldGroup = new THREE.Group();
  private readonly lobbyHeroSlot = new THREE.Group();
  private lobbyWorldBuilt = false;
  private lobbyActiveTheme: LobbyBackgroundId | null = null;
  private lobbyHeroRig: HeroVisualRig | null = null;
  private lobbyHeroDummy: CombatHero | null = null;
  private lobbyHeroTemplateId: string | null = null;
  private lobbySnowMesh: THREE.Points | null = null;
  private lobbyCrystalMeshes: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
  private lobbySkyMat: THREE.MeshBasicMaterial | null = null;
  private lobbyGroundMat: THREE.MeshStandardMaterial | null = null;
  private hemiLight!: THREE.HemisphereLight;
  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;

  private arenaFloorMesh!: THREE.Mesh;
  private readonly tileHitMeshes: THREE.Mesh[] = [];
  private readonly tileHighlightOverlays: Array<Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }>> = [];
  private readonly raycaster = new THREE.Raycaster();
  private readonly pointerNdc = new THREE.Vector2();

  // Tactical 3D Chessboard Overlays
  private readonly hoverPathLine: THREE.Line;
  private readonly destMarkerMesh: THREE.Mesh;

  private readonly projectilePool: Array<{ mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial }> = [];
  private readonly obstacleMeshes = new Map<string, THREE.Group>();
  private readonly trapMeshes = new Map<string, THREE.Group>();
  private readonly lightPathMeshes = new Map<string, THREE.Group>();
  private readonly starfallMeshes = new Map<string, THREE.Group>();
  private readonly runeCrystals: Array<{ mesh: THREE.Mesh; baseY: number }> = [];
  private readonly windSwayNodes: Array<{ obj: THREE.Object3D; baseRotZ: number; baseRotX: number; phase: number; amp: number }> = [];
  private readonly lanternFlames: Array<{ mat: THREE.MeshBasicMaterial; mesh: THREE.Mesh }> = [];
  private readonly vfxRings: VfxRing[] = [];
  private readonly vfxBeams: VfxBeam[] = [];

  private readonly particleMesh: THREE.InstancedMesh;
  private readonly particles: ParticleSlot[] = [];
  private particleCursor = 0;

  private readonly scratchVec = new THREE.Vector3();
  private readonly scratchObj = new THREE.Object3D();
  private readonly focusLerpTarget = new THREE.Vector3();
  private focusTransitionTimer = 0;

  private readonly cinematic: CinematicShot = {
    active: false,
    elapsed: 0,
    duration: 1.2,
    savedCamPos: new THREE.Vector3(),
    savedTarget: new THREE.Vector3(),
    shotCamPos: new THREE.Vector3(),
    shotTarget: new THREE.Vector3(),
  };

  private trauma = 0;
  private animTime = 0;
  private hitStopTimer = 0;
  private disposed = false;
  private rafId = 0;
  private timerId = 0;

  private readonly onResizeBound: () => void;
  private readonly onContextLostBound: (e: Event) => void;
  private readonly onContextRestoredBound: () => void;

  constructor(container: HTMLElement, map: MapDefinition = MAP_01_OUTSKIRTS) {
    this.container = container;

    const probeCanvas = document.createElement('canvas');
    const probeGl = probeCanvas.getContext('webgl2') || probeCanvas.getContext('webgl');
    let swHint = false;
    if (probeGl) {
      const dbg = probeGl.getExtension('WEBGL_debug_renderer_info');
      const rName = String(
        dbg ? probeGl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : probeGl.getParameter(probeGl.RENDERER)
      );
      swHint = /swiftshader|llvmpipe|software|mesa/i.test(rName);
      probeGl.getExtension('WEBGL_lose_context')?.loseContext();
    }

    this.renderer = new THREE.WebGLRenderer({
      antialias: !swHint,
      powerPreference: 'high-performance',
      alpha: true,
      preserveDrawingBuffer: true,
    });

    this.isSoftwareGl = swHint || detectSoftwareWebGL(this.renderer);
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    const width = Math.max(1, container.clientWidth || window.innerWidth);
    const height = Math.max(1, container.clientHeight || window.innerHeight);
    this.renderer.setSize(width, height, false);
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const canvas = this.renderer.domElement;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    canvas.style.display = 'block';
    container.appendChild(canvas);

    this.currentMap = map;
    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0x7cc4fa);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xbfe3ff, 0.0042);

    const aspect = width / height;
    const isPortrait = aspect < 1;
    this.camera = new THREE.PerspectiveCamera(isPortrait ? 68 : 42, aspect, 0.5, 320);
    if (isPortrait) {
      this.camera.position.set(0, 52.0, 52.0);
    } else {
      this.camera.position.set(0, 25.5, 32.5);
    }

    // Free Camera (Orbit, Zoom, Pan)
    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.enableRotate = true;
    this.controls.enableZoom = true;
    this.controls.enablePan = true;
    this.controls.screenSpacePanning = false;
    this.controls.minDistance = 8;
    this.controls.maxDistance = 90;
    this.controls.minPolarAngle = 0.22;
    this.controls.maxPolarAngle = Math.PI / 2 - 0.14;
    this.controls.target.set(0, 0.2, 0);
    this.controls.update();

    this.pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = this.pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    this.scene.environmentIntensity = 0.82;

    this.toonGradientMap = this.createToonGradient();
    this.shadowTexture = this.createContactShadowTexture();

    this.arenaGroup.add(this.arenaStaticGroup);
    this.arenaGroup.add(this.arenaAtmosphereGroup);
    this.scene.add(this.arenaGroup);
    this.lobbyWorldGroup.visible = false;
    this.scene.add(this.lobbyWorldGroup);
    this.lobbyHeroSlot.visible = false;
    this.scene.add(this.lobbyHeroSlot);

    this.heroAssets = createSharedHeroAssetBank();
    this.setupLighting();
    this.ensureArenaAtmosphereBuilt();
    this.buildArenaEnvironment(map);
    this.applyArenaAtmosphere();
    this.skillVfx = new SkillVfxManager(this.arenaGroup, this.heroAssets);

    // Tactical BFS Path Line & Tile Destination Ring
    this.hoverPathLine = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(
        Array.from({ length: 16 }, () => new THREE.Vector3())
      ),
      new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.96 })
    );
    this.hoverPathLine.visible = false;
    this.hoverPathLine.frustumCulled = false;
    this.arenaGroup.add(this.hoverPathLine);

    this.destMarkerMesh = new THREE.Mesh(
      new THREE.RingGeometry(0.45, 0.68, 28),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide, transparent: true, opacity: 0.9, depthWrite: false })
    );
    this.destMarkerMesh.rotation.x = -Math.PI / 2;
    this.destMarkerMesh.visible = false;
    this.arenaGroup.add(this.destMarkerMesh);

    // Pooled VFX Rings
    const ringGeo = new THREE.RingGeometry(0.75, 1.0, 32);
    for (let i = 0; i < MAX_RINGS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI / 2;
      mesh.visible = false;
      this.arenaGroup.add(mesh);
      this.vfxRings.push({ mesh, mat, life: 0, maxLife: 0.45, startScale: 0.4, endScale: 2.5 });
    }

    // Pooled VFX Beams
    const beamGeo = new THREE.CylinderGeometry(0.22, 0.22, 1, 12);
    beamGeo.translate(0, 0.5, 0);
    beamGeo.rotateX(Math.PI / 2);
    for (let i = 0; i < MAX_BEAMS; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0x38bdf8,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(beamGeo, mat);
      mesh.visible = false;
      this.arenaGroup.add(mesh);
      this.vfxBeams.push({ mesh, mat, life: 0, maxLife: 0.35 });
    }

    // Pooled InstancedMesh Particles
    const partGeo = new THREE.OctahedronGeometry(0.15, 0);
    const partMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.92 });
    this.particleMesh = new THREE.InstancedMesh(partGeo, partMat, MAX_PARTICLES);
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.particleMesh.frustumCulled = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -100,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 0.5,
        scale: 0,
        color: new THREE.Color(0xffffff),
      });
      this.scratchObj.position.set(0, -100, 0);
      this.scratchObj.scale.setScalar(0.0001);
      this.scratchObj.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.scratchObj.matrix);
      this.particleMesh.setColorAt(i, new THREE.Color(0xffffff));
    }
    this.arenaGroup.add(this.particleMesh);

    // Unused legacy projectile slots preserved cleanly
    const projGeo = new THREE.SphereGeometry(0.28, 12, 10);
    for (let i = 0; i < 12; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      const mesh = new THREE.Mesh(projGeo, mat);
      mesh.visible = false;
      this.arenaGroup.add(mesh);
      this.projectilePool.push({ mesh, mat });
    }

    this.onResizeBound = () => this.resize();
    this.onContextLostBound = (e: Event) => e.preventDefault();
    this.onContextRestoredBound = () => this.resize();
    window.addEventListener('resize', this.onResizeBound);
    canvas.addEventListener('webglcontextlost', this.onContextLostBound);
    canvas.addEventListener('webglcontextrestored', this.onContextRestoredBound);
  }

  public startLoop(tickFn: (dtSec: number) => void): void {
    let lastTime = performance.now();
    const stepFrame = () => {
      if (this.disposed) return;
      const now = performance.now();
      const dt = Math.min(0.16, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;
      tickFn(dt);
      this.scheduleNext(stepFrame);
    };
    this.scheduleNext(stepFrame);
  }

  private scheduleNext(fn: () => void): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      const gl = this.renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function' && typeof gl.getSyncParameter === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (this.disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            this.timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            this.timerId = window.setTimeout(fn, 80);
          }
        };
        this.timerId = window.setTimeout(poll, 5);
      } else {
        this.timerId = window.setTimeout(fn, 80);
      }
    } else {
      this.rafId = window.requestAnimationFrame(fn);
    }
  }

  public resize(): void {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const aspect = width / height;
    const wasPortrait = this.camera.aspect < 1;
    const isPortrait = aspect < 1;
    this.camera.aspect = aspect;
    this.camera.fov = isPortrait ? 68 : 42;
    this.camera.updateProjectionMatrix();
    if (wasPortrait !== isPortrait) {
      this.resetBoardCamera();
    }
    this.renderer.setSize(width, height, false);
    this.renderer.render(this.scene, this.camera);
  }

  public async registerCustomGlbBuffer(templateId: string, buffer: ArrayBuffer): Promise<void> {
    const parseCopy = buffer.slice(0);
    const gltf = await new Promise<GLTF>((resolve, reject) => {
      this.gltfLoader.parse(parseCopy, '', resolve, reject);
    });
    this.gltfTemplates.set(templateId, gltf);
    if (this.lobbyHeroTemplateId === templateId) {
      this.lobbyHeroTemplateId = null;
    }
  }

  public async registerCustomGlb(templateId: string, file: File): Promise<void> {
    const buffer = await file.arrayBuffer();
    await this.registerCustomGlbBuffer(templateId, buffer);
  }

  public clearCustomGlb(templateId: string): void {
    this.gltfTemplates.delete(templateId);
    if (this.lobbyHeroTemplateId === templateId) {
      this.lobbyHeroTemplateId = null;
    }
  }

  public setArenaMap(map: MapDefinition): void {
    if (this.currentMap.id === map.id && this.tileHitMeshes.length > 0) {
      return;
    }
    this.currentMap = map;
    this.buildArenaEnvironment(map);
    this.applyArenaAtmosphere();
  }

  public setArenaTimeOfDay(timeOfDay: MapTimeOfDay): void {
    this.arenaTimeOfDay = timeOfDay;
    if (this.arenaGroup.visible) {
      this.applyArenaAtmosphere();
    }
  }

  public resetBoardCamera(): void {
    if (this.cinematic.active) return;
    const width = Math.max(1, this.container.clientWidth || window.innerWidth);
    const height = Math.max(1, this.container.clientHeight || window.innerHeight);
    const isPortrait = width / height < 1;
    this.focusTransitionTimer = 0;
    this.controls.target.set(0, 0.4, -0.6);
    if (isPortrait) {
      this.camera.position.set(0, 52.0, 52.0);
    } else {
      this.camera.position.set(0, 24.5, 32.8);
    }
    this.controls.update();
  }

  public focusOnHero(hero: CombatHero | null): void {
    if (!hero || this.cinematic.active) return;
    this.focusLerpTarget.set(hero.x * 0.45, 0.4, hero.z * 0.45);
    this.focusTransitionTimer = 0.45;
  }

  public panFreeCamera(dx: number, dz: number, dtSec: number): void {
    if (this.cinematic.active) return;
    this.camera.getWorldDirection(this.scratchVec);
    this.scratchVec.y = 0;
    if (this.scratchVec.lengthSq() < 0.001) this.scratchVec.set(0, 0, -1);
    this.scratchVec.normalize();

    const rightX = -this.scratchVec.z;
    const rightZ = this.scratchVec.x;
    const speed = 18 * dtSec;
    const moveX = (rightX * dx - this.scratchVec.x * dz) * speed;
    const moveZ = (rightZ * dx - this.scratchVec.z * dz) * speed;

    this.controls.target.x = THREE.MathUtils.clamp(this.controls.target.x + moveX, -24, 24);
    this.controls.target.z = THREE.MathUtils.clamp(this.controls.target.z + moveZ, -15, 15);
    this.camera.position.x += moveX;
    this.camera.position.z += moveZ;
  }

  public raycastArena(clientX: number, clientY: number): ArenaHitResult {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return {};
    this.pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointerNdc, this.camera);

    const heroHits = this.raycaster.intersectObjects(this.heroHitMeshes, false);
    if (heroHits.length > 0) {
      const heroId = heroHits[0].object.userData.heroId as string | undefined;
      if (heroId) {
        const p = heroHits[0].point;
        const tileHits = this.raycaster.intersectObjects(this.tileHitMeshes, false);
        const gridCell =
          tileHits.length > 0
            ? {
                row: tileHits[0].object.userData.gridRow as number,
                col: tileHits[0].object.userData.gridCol as number,
              }
            : undefined;
        return { heroId, gridCell, point: { x: p.x, y: 0, z: p.z } };
      }
    }

    const tileHits = this.raycaster.intersectObjects(this.tileHitMeshes, false);
    if (tileHits.length > 0) {
      const row = tileHits[0].object.userData.gridRow as number;
      const col = tileHits[0].object.userData.gridCol as number;
      const p = tileHits[0].point;
      return { gridCell: { row, col }, point: { x: p.x, y: 0, z: p.z } };
    }

    const groundHits = this.raycaster.intersectObject(this.arenaFloorMesh, false);
    if (groundHits.length > 0) {
      const p = groundHits[0].point;
      return { point: { x: p.x, y: p.y, z: p.z } };
    }
    return {};
  }

  public syncMatchHeroes(heroes: readonly CombatHero[]): void {
    this.lobbyWorldGroup.visible = false;
    this.lobbyHeroSlot.visible = false;
    this.lobbyActiveTheme = null;
    this.arenaGroup.visible = true;
    this.applyArenaAtmosphere();
    this.controls.enabled = true;
    this.skillVfx.clear();

    for (const [, mesh] of this.obstacleMeshes) this.arenaGroup.remove(mesh);
    this.obstacleMeshes.clear();
    for (const [, mesh] of this.trapMeshes) this.arenaGroup.remove(mesh);
    this.trapMeshes.clear();
    for (const [, mesh] of this.lightPathMeshes) this.arenaGroup.remove(mesh);
    this.lightPathMeshes.clear();
    for (const [, mesh] of this.starfallMeshes) this.arenaGroup.remove(mesh);
    this.starfallMeshes.clear();

    for (const [, rig] of this.heroRigs) {
      this.arenaGroup.remove(rig.root);
      rig.chibiDispose?.();
    }
    this.heroRigs.clear();
    this.heroHitMeshes.length = 0;

    for (const hero of heroes) {
      const rig = this.createHeroRig(hero);
      rig.root.position.set(hero.x, 0, hero.z);
      this.arenaGroup.add(rig.root);
      this.heroRigs.set(hero.id, rig);
      this.heroHitMeshes.push(rig.hitProxy);
    }

    this.resetBoardCamera();
    this.renderer.render(this.scene, this.camera);
  }

  public handleCombatEvent(event: CombatEvent, heroes: readonly CombatHero[]): void {
    if (event.type === 'HERO_MOVE_ANIM') {
      const rig = this.heroRigs.get(event.heroId);
      if (rig) {
        const waypoints =
          event.path && event.path.length >= 2 ? event.path : [event.from, event.to];
        rig.moveTrack = {
          waypoints,
          elapsed: 0,
          duration: Math.max(0.25, event.durationSec),
        };
      }
    } else if (event.type === 'CINEMATIC_SKILL') {
      const rig = this.heroRigs.get(event.heroId);
      if (rig) {
        const dur = Math.max(0.55, event.durationSec * 0.85);
        rig.actionAnimTimer = dur;
        rig.actionAnimDuration = dur;
        rig.actionSlot = event.skillSlot;
        if (
          event.skillSlot === 'SKILL_1' &&
          event.secondaryPos &&
          Math.hypot(event.targetPos.x - event.secondaryPos.x, event.targetPos.z - event.secondaryPos.z) > 0.25 &&
          (event.templateId === 'char_alan' ||
            event.templateId === 'char_butterfly' ||
            event.templateId === 'char_caroline' ||
            event.templateId === 'char_nahida' ||
            (event.templateId === 'char_mico' && event.vfxVariant === 'MICO_FOX_POUNCE'))
        ) {
          rig.moveTrack = {
            waypoints: [event.secondaryPos, event.templateId === 'char_mico' ? event.casterPos : event.targetPos],
            elapsed: 0,
            duration: 0.24,
          };
        } else if (
          event.skillSlot === 'PASSIVE' &&
          (event.templateId === 'char_ayumi' ||
            event.templateId === 'char_upmax' ||
            (event.templateId === 'char_minhy' &&
              (event.vfxVariant === 'MINHY_RECAST' || event.vfxVariant === 'MINHY_CHARM'))) &&
          Math.hypot(event.targetPos.x - event.casterPos.x, event.targetPos.z - event.casterPos.z) > 0.25
        ) {
          rig.moveTrack = {
            waypoints: [event.casterPos, event.targetPos],
            elapsed: 0,
            duration: 0.26,
          };
        }
      }

      if (event.skillSlot === 'BASIC') {
        this.skillVfx.spawnBasicAttackVfx({
          templateId: event.templateId,
          casterPos: event.casterPos,
          targetPos: event.targetPos,
          colorHex: event.colorHex,
          vfxVariant: event.vfxVariant,
        });
        this.spawnParticles(event.targetPos.x, event.targetPos.y + 0.9, event.targetPos.z, event.colorHex, 8, 3.6);
        this.trauma = Math.min(0.1, this.trauma + 0.06);
      } else if (event.skillSlot === 'PASSIVE') {
        this.skillVfx.spawnActivePassiveCastVfx({
          templateId: event.templateId,
          casterPos: event.casterPos,
          targetPos: event.targetPos,
          secondaryPos: event.secondaryPos,
          vfxVariant: event.vfxVariant,
          colorHex: event.colorHex,
        });
        this.spawnParticles(event.targetPos.x, event.targetPos.y + 0.85, event.targetPos.z, event.colorHex, 14, 4.2);
        this.trauma = Math.min(0.16, this.trauma + 0.09);
      } else {
        this.skillVfx.spawnSkill1Vfx({
          templateId: event.templateId,
          casterPos: event.casterPos,
          targetPos: event.targetPos,
          secondaryPos: event.secondaryPos,
          vfxVariant: event.vfxVariant,
          colorHex: event.colorHex,
          radius: event.radius,
          range: event.range,
        });
        this.spawnParticles(event.targetPos.x, event.targetPos.y + 0.95, event.targetPos.z, event.colorHex, 18, 4.8);
        this.trauma = Math.min(0.2, this.trauma + 0.14);
      }
    } else if (event.type === 'PASSIVE_TRIGGERED') {
      this.skillVfx.spawnPassiveVfx({
        templateId: event.templateId,
        passiveKey: event.passiveKey,
        casterPos: event.casterPos,
        targetPos: event.targetPos,
        colorHex: event.colorHex,
      });
      this.spawnParticles(event.casterPos.x, event.casterPos.y + 0.95, event.casterPos.z, event.colorHex, 14, 4.2);
    } else if (event.type === 'DAMAGE_APPLIED') {
      const target = heroes.find((h) => h.id === event.targetId);
      if (!target) return;
      const rig = this.heroRigs.get(target.id);
      if (rig && !event.evaded) rig.hitFlashTimer = 0.28;
      const ty = target.y ?? 0;
      const color = event.evaded ? 0x94a3b8 : event.damageType === 'MAGIC' ? 0xc084fc : event.damageType === 'TRUE' ? 0xfef08a : 0xfb7185;
      this.spawnParticles(target.x, ty + 1.15, target.z, color, event.amount >= 2 ? 14 : 6, 3.8);
    } else if (event.type === 'HEAL_APPLIED') {
      const target = heroes.find((h) => h.id === event.targetId);
      if (target) {
        const ty = target.y ?? 0;
        this.spawnRing(target.x, target.z, 0x34d399, 0.3, 1.7, 0.55);
        this.spawnParticles(target.x, ty + 0.9, target.z, 0x34d399, 10, 2.8);
      }
    } else if (event.type === 'HERO_DEFEATED') {
      const victim = heroes.find((h) => h.id === event.heroId);
      if (victim) {
        const vy = victim.y ?? 0;
        const primaryHex = CHARACTER_DATABASE[victim.templateId]?.palette.primaryHex ?? 0xf43f5e;
        this.skillVfx.spawnKnockoutCrackVfx({ x: victim.x, y: vy, z: victim.z }, primaryHex);
        this.spawnRing(victim.x, victim.z, 0xfbbf24, 0.45, 3.3, 0.72);
        this.spawnRing(victim.x, victim.z, 0xf43f5e, 0.3, 2.6, 0.56);
        this.spawnParticles(victim.x, vy + 0.9, victim.z, 0xfbbf24, 18, 5.8);
        this.spawnParticles(victim.x, vy + 0.8, victim.z, 0xf43f5e, 24, 5.2);
        this.hitStopTimer = 0.14;
        this.trauma = Math.min(1, this.trauma + 0.52);
      }
    }
  }

  public updateBoardOverlays(params: {
    phase: TacticalPhase;
    activeHero: CombatHero | null;
    actionMode: TacticalActionMode;
    reachableTiles: GridCoord[];
    targetableTiles: GridCoord[];
    hoverCell: GridCoord | null;
    hoverPath: GridCoord[] | null;
    aoeTiles: GridCoord[];
    showForPlayer: boolean;
  }): void {
    const {
      phase,
      activeHero,
      actionMode,
      reachableTiles,
      targetableTiles,
      hoverCell,
      hoverPath,
      aoeTiles,
      showForPlayer,
    } = params;

    for (let r = 0; r < BOARD_ROWS; r++) {
      for (let c = 0; c < BOARD_COLS; c++) {
        const cell = this.tileHighlightOverlays[r]?.[c];
        if (cell) cell.mesh.visible = false;
      }
    }

    if (!showForPlayer || this.cinematic.active) {
      this.hoverPathLine.visible = false;
      this.destMarkerMesh.visible = false;
      return;
    }

    if (phase === 'DEPLOY') {
      for (let r = 0; r < BOARD_ROWS; r++) {
        for (let c = 0; c < 3; c++) {
          const cell = this.tileHighlightOverlays[r]?.[c];
          if (!cell) continue;
          cell.mesh.visible = true;
          cell.mat.color.setHex(
            hoverCell && hoverCell.row === r && hoverCell.col === c ? 0x7dd3fc : 0x38bdf8
          );
          cell.mat.opacity =
            hoverCell && hoverCell.row === r && hoverCell.col === c ? 0.52 : 0.22;
        }
      }
      this.hoverPathLine.visible = false;
      this.destMarkerMesh.visible = false;
      return;
    }

    if (!activeHero) {
      this.hoverPathLine.visible = false;
      this.destMarkerMesh.visible = false;
      return;
    }

    if (actionMode === 'MOVE' && !activeHero.hasMovedThisTurn) {
      for (const t of reachableTiles) {
        const cell = this.tileHighlightOverlays[t.row]?.[t.col];
        if (!cell) continue;
        cell.mesh.visible = true;
        const isHover = hoverCell && hoverCell.row === t.row && hoverCell.col === t.col;
        cell.mat.color.setHex(isHover ? 0xbae6fd : 0x38bdf8);
        cell.mat.opacity = isHover ? 0.68 : 0.36;
      }

      if (hoverPath && hoverPath.length >= 2) {
        const dest = hoverPath[hoverPath.length - 1];
        const dw = gridToWorld(dest.row, dest.col);
        this.destMarkerMesh.visible = true;
        this.destMarkerMesh.position.set(dw.x, 0.072, dw.z);
        this.updateTilePathLine(hoverPath);
        this.hoverPathLine.visible = true;
      } else {
        this.destMarkerMesh.visible = false;
        this.hoverPathLine.visible = false;
      }
      return;
    }

    const canShowTargetOverlay =
      actionMode === 'PASSIVE'
        ? !activeHero.hasUsedPassiveThisTurn && (activeHero.passiveIcdTurns ?? 0) <= 0
        : actionMode !== 'MOVE' && !activeHero.hasActedThisTurn;

    if (canShowTargetOverlay) {
      this.hoverPathLine.visible = false;
      this.destMarkerMesh.visible = false;
      for (const t of targetableTiles) {
        const cell = this.tileHighlightOverlays[t.row]?.[t.col];
        if (!cell) continue;
        cell.mesh.visible = true;
        cell.mat.color.setHex(actionMode === 'PASSIVE' ? 0xc084fc : 0xfacc15);
        cell.mat.opacity = 0.28;
      }
      for (const t of aoeTiles) {
        const cell = this.tileHighlightOverlays[t.row]?.[t.col];
        if (!cell) continue;
        cell.mesh.visible = true;
        cell.mat.color.setHex(0xfb7185);
        cell.mat.opacity = 0.56;
      }
      return;
    }

    this.hoverPathLine.visible = false;
    this.destMarkerMesh.visible = false;
  }

  public update(
    dtSec: number,
    heroes: readonly CombatHero[],
    activeHeroId: string | null,
    selectedTargetId: string | null,
    obstacles: ReadonlyArray<{ id: string; x: number; z: number }>,
    traps: ReadonlyArray<BoardTrap> = [],
    lightPathTiles: ReadonlyArray<LightPathTile> = [],
    starfallZones: ReadonlyArray<StarfallZone> = []
  ): void {
    // Brief hit-stop slow-motion pulse on mobile-style knockout finisher
    let effectiveDt = dtSec;
    if (this.hitStopTimer > 0) {
      this.hitStopTimer = Math.max(0, this.hitStopTimer - dtSec);
      effectiveDt = dtSec * 0.24;
    }

    this.lobbyWorldGroup.visible = false;
    this.lobbyHeroSlot.visible = false;
    this.arenaGroup.visible = true;
    this.animTime += effectiveDt;
    this.updateArenaAtmosphere(effectiveDt);
    this.skillVfx.update(effectiveDt);

    // 1. Update Hero Rigs & Smooth Tile-Path Movement + Expressive Kinematics
    for (let heroIdx = 0; heroIdx < heroes.length; heroIdx++) {
      const hero = heroes[heroIdx];
      const rig = this.heroRigs.get(hero.id);
      if (!rig) continue;

      let renderX = hero.x;
      let renderZ = hero.z;
      let isMovingVisually = false;

      if (rig.moveTrack) {
        rig.moveTrack.elapsed += effectiveDt;
        const pts = rig.moveTrack.waypoints;
        const t = Math.min(1, rig.moveTrack.elapsed / rig.moveTrack.duration);
        if (pts.length >= 2) {
          const scaled = t * (pts.length - 1);
          const segIdx = Math.min(pts.length - 2, Math.floor(scaled));
          const rawT = scaled - segIdx;
          const localT = rawT * rawT * (3 - 2 * rawT);
          const a = pts[segIdx];
          const b = pts[segIdx + 1];
          renderX = THREE.MathUtils.lerp(a.x, b.x, localT);
          renderZ = THREE.MathUtils.lerp(a.z, b.z, localT);
        }
        isMovingVisually = t < 1;
        if (t >= 1) rig.moveTrack = null;
      }

      rig.root.position.set(renderX, 0, renderZ);

      const allEnemiesDefeated = !heroes.some(
        (other) => other.teamId !== hero.teamId && other.state !== 'Defeated'
      );

      if (hero.state === 'Defeated') {
        if (rig.chibiActions && rig.mixer) {
          rig.mixer.update(dtSec);
          if (rig.activeClipName !== 'Defeat') {
            this.switchChibiAction(rig, 'Defeat');
          }
          rig.bodyPivot.position.set(0, 0, 0);
          rig.bodyPivot.rotation.set(0, rig.bodyPivot.rotation.y, 0);
        } else {
          rig.bodyPivot.position.y = THREE.MathUtils.lerp(rig.bodyPivot.position.y, 0.18, 0.16);
          rig.bodyPivot.position.x = THREE.MathUtils.lerp(rig.bodyPivot.position.x, 0, 0.2);
          rig.bodyPivot.position.z = THREE.MathUtils.lerp(rig.bodyPivot.position.z, 0, 0.2);
          rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -Math.PI / 2, 0.16);
        }
        rig.teamRing.visible = false;
        rig.activeRing.visible = false;
        rig.lockRing.visible = false;
        rig.shieldDome.visible = false;
        rig.shadowDisc.visible = false;
        hideAllHeroSignatureExtras(rig);
        continue;
      }

      rig.teamRing.visible = true;
      rig.shadowDisc.visible = true;
      rig.activeRing.visible = hero.id === activeHeroId;
      if (rig.activeRing.visible) {
        rig.activeRing.rotation.z += dtSec * 1.45;
        const pulse = 1 + Math.sin(this.animTime * 4) * 0.045;
        rig.activeRing.scale.setScalar(pulse);
      }

      rig.lockRing.visible = selectedTargetId === hero.id;
      if (rig.lockRing.visible) {
        rig.lockRing.rotation.z -= dtSec * 2.1;
        const lockPulse = 1 + Math.sin(this.animTime * 6) * 0.04;
        rig.lockRing.scale.setScalar(lockPulse);
      }

      const targetYaw = Math.atan2(hero.facingX, hero.facingZ);
      let diffYaw = targetYaw - rig.bodyPivot.rotation.y;
      while (diffYaw > Math.PI) diffYaw -= Math.PI * 2;
      while (diffYaw < -Math.PI) diffYaw += Math.PI * 2;
      rig.bodyPivot.rotation.y += diffYaw * (1 - Math.exp(-16 * dtSec));
      rig.teamRing.rotation.y = rig.bodyPivot.rotation.y;

      if (rig.actionAnimTimer > 0) {
        rig.actionAnimTimer = Math.max(0, rig.actionAnimTimer - dtSec);
        if (rig.actionAnimTimer <= 0) rig.actionSlot = null;
      }
      const isActionAnim = rig.actionAnimTimer > 0;
      const isHitRecoil = rig.hitFlashTimer > 0;
      if (rig.chibiMaterials) {
        const flashVal = isHitRecoil ? Math.sin(Math.min(1, rig.hitFlashTimer / 0.28) * Math.PI) : 0;
        rig.chibiMaterials.setHitFlash(flashVal);
      }
      const phaseOffset = heroIdx * 1.15;
      const isAngela = rig.templateId === 'char_angela';
      const isAlan = rig.templateId === 'char_alan';
      const isCaster =
        isAngela ||
        rig.templateId === 'char_ayumi' ||
        rig.templateId === 'char_babara' ||
        rig.templateId === 'char_minhy' ||
        (rig.templateId === 'char_mico' && hero.micoForm !== 'FOX') ||
        rig.templateId === 'char_fishal' ||
        rig.templateId === 'char_payna' ||
        rig.templateId === 'char_anna' ||
        (rig.templateId === 'char_dolia' && hero.doliaForm === 'MERMAID') ||
        rig.templateId === 'char_lunala' ||
        rig.templateId === 'char_teannas' ||
        rig.templateId === 'char_musa' ||
        rig.templateId === 'char_captain' ||
        rig.templateId === 'char_koichi' ||
        rig.templateId === 'char_olivia';

      if (rig.chibiActions && rig.mixer) {
        rig.mixer.update(dtSec);
        let desiredState: ChibiAnimStateName = 'Idle';
        if (isHitRecoil) {
          rig.hitFlashTimer = Math.max(0, rig.hitFlashTimer - dtSec);
          desiredState = 'HitReaction';
        } else if (isMovingVisually) {
          desiredState = 'Walk';
          rig.trailTimer -= dtSec;
          if (rig.trailTimer <= 0) {
            rig.trailTimer = isAngela || isAlan || rig.templateId === 'char_butterfly' ? 0.1 : 0.14;
            const trailColor =
              CHARACTER_DATABASE[rig.templateId]?.palette.primaryHex ?? 0x38bdf8;
            this.spawnParticles(renderX, 0.18, renderZ, trailColor, 2, 1.35);
          }
        } else if (isActionAnim) {
          const dur = Math.max(0.35, rig.actionAnimDuration || 0.65);
          const progress = 1 - rig.actionAnimTimer / dur;
          desiredState =
            rig.actionSlot === 'SKILL_1' || rig.actionSlot === 'PASSIVE'
              ? progress < 0.25
                ? 'SkillCast'
                : 'SkillAnim'
              : 'BasicAttack';
        } else if (allEnemiesDefeated) {
          desiredState = 'Victory';
        }

        if (rig.activeClipName !== desiredState) {
          this.switchChibiAction(rig, desiredState);
        }

        // Keep root pivot clean so AnimationClips control grounded pelvis/limb motion without skating
        const arc = isActionAnim
          ? Math.sin((1 - rig.actionAnimTimer / Math.max(0.35, rig.actionAnimDuration || 0.65)) * Math.PI)
          : 0;
        const lungeDist = isActionAnim ? (isCaster ? 0.1 : 0.36) * arc : 0;
        rig.bodyPivot.position.set(hero.facingX * lungeDist, 0, hero.facingZ * lungeDist);
        rig.bodyPivot.rotation.x = 0;
        rig.bodyPivot.rotation.z = hero.state === 'Stunned' ? Math.sin(this.animTime * 20 + phaseOffset) * 0.16 : 0;
        rig.bodyPivot.scale.setScalar(1);
      } else {
        if (rig.mixer) {
          rig.mixer.update(dtSec);
          const desired = isActionAnim ? 'ATTACK' : isMovingVisually ? 'MOVE' : 'IDLE';
          if (rig.activeClipName !== desired) {
            rig.activeClipName = desired;
            const nextAction =
              desired === 'ATTACK'
                ? rig.attackAction ?? rig.moveAction ?? rig.idleAction
                : desired === 'MOVE'
                  ? rig.moveAction ?? rig.idleAction
                  : rig.idleAction;
            if (nextAction) {
              rig.idleAction?.stop();
              rig.moveAction?.stop();
              rig.attackAction?.stop();
              nextAction.reset().play();
            }
          }
        }

        // Expressive full-body kinematics (drives legacy rigs AND static .glb models without embedded clips)
        if (isHitRecoil) {
          rig.hitFlashTimer = Math.max(0, rig.hitFlashTimer - dtSec);
          const recoilProgress = rig.hitFlashTimer / 0.28;
          rig.bodyPivot.rotation.x = THREE.MathUtils.lerp(rig.bodyPivot.rotation.x, -0.36 * recoilProgress, 0.45);
          rig.bodyPivot.rotation.z = Math.sin(this.animTime * 36) * 0.16 * recoilProgress;
          rig.bodyPivot.position.y = (isAngela ? 0.22 : 0.05) + 0.1 * recoilProgress;
          rig.bodyPivot.scale.setScalar(1 + 0.09 * recoilProgress);
        } else if (isMovingVisually) {
          const stride = Math.sin(this.animTime * 14 + phaseOffset);
          if (!rig.mixer) {
            rig.legL.rotation.x = isAngela ? -0.25 + stride * 0.15 : stride * 0.68;
            rig.legR.rotation.x = isAngela ? -0.35 - stride * 0.15 : -stride * 0.68;
            if (isAlan) {
              rig.armL.rotation.set(0.75 - stride * 0.18, 0.18, -0.32);
              rig.armR.rotation.set(0.85 + stride * 0.18, -0.18, 0.32);
            } else {
              rig.armL.rotation.set(isAngela ? 0.45 : -stride * 0.72, 0, -0.06);
              rig.armR.rotation.set(isAngela ? 0.35 : stride * 0.72, 0, 0.06);
            }
          }
          rig.bodyPivot.rotation.x = isAngela ? 0.3 : isAlan ? 0.34 : 0.2;
          rig.bodyPivot.rotation.z = Math.sin(this.animTime * 7 + phaseOffset) * 0.06;
          rig.bodyPivot.position.y = isAngela
            ? 0.28 + Math.sin(this.animTime * 8) * 0.08
            : Math.abs(stride) * 0.18;
          rig.bodyPivot.position.x = 0;
          rig.bodyPivot.position.z = 0;
          rig.bodyPivot.scale.setScalar(1);

          rig.trailTimer -= dtSec;
          if (rig.trailTimer <= 0) {
            rig.trailTimer = isAngela || isAlan || rig.templateId === 'char_butterfly' ? 0.08 : 0.12;
            const trailColor =
              CHARACTER_DATABASE[rig.templateId]?.palette.primaryHex ?? 0x38bdf8;
            this.spawnParticles(renderX, 0.45, renderZ, trailColor, 3, 2.0);
          }
        } else if (isActionAnim) {
          const dur = Math.max(0.35, rig.actionAnimDuration || 0.65);
          const progress = 1 - rig.actionAnimTimer / dur;
          const arc = Math.sin(progress * Math.PI);
          if (!rig.mixer) {
            if (rig.templateId === 'char_akachi' && rig.actionSlot === 'SKILL_1') {
              if (progress < 0.35) {
                const j = Math.sin(progress * 42);
                rig.armL.rotation.set(-1.35 - j * 0.4, 0, -0.1);
                rig.armR.rotation.set(-1.35 + j * 0.4, 0, 0.1);
                rig.legL.rotation.x = 0.25;
                rig.legR.rotation.x = -0.25;
              } else if (progress < 0.68) {
                rig.legR.rotation.x = -1.25 * Math.sin(((progress - 0.35) / 0.33) * Math.PI);
                rig.legL.rotation.x = 0.22;
                rig.armR.rotation.set(-0.7, 0, 0.3);
              } else {
                rig.legL.rotation.x = 0.38;
                rig.legR.rotation.x = -0.35;
                rig.armR.rotation.set(-1.65, 0, 0.08);
                rig.armL.rotation.set(0.3, 0, -0.2);
              }
            } else if (isCaster) {
              rig.armL.rotation.set(-1.35 * arc, 0, -0.12);
              rig.armR.rotation.set(-1.55 * arc, 0, 0.12);
              rig.legL.rotation.x = 0.18 * arc;
              rig.legR.rotation.x = -0.18 * arc;
            } else if (isAlan) {
              const slash = Math.sin(progress * Math.PI * 2.5);
              rig.armR.rotation.set(-1.55 + slash * 0.95, -0.35, 0.48 * arc);
              rig.armL.rotation.set(-1.35 - slash * 0.85, 0.35, -0.48 * arc);
              rig.legL.rotation.x = 0.42;
              rig.legR.rotation.x = -0.38;
            } else {
              const slash = Math.sin(progress * Math.PI * 2.5);
              rig.armR.rotation.set(-1.45 + slash * 0.85, 0, 0.08);
              rig.armL.rotation.set(0.55 - slash * 0.4, 0, -0.08);
              rig.legL.rotation.x = 0.35;
              rig.legR.rotation.x = -0.35;
            }
          }
          const lungeDist = isCaster ? 0.12 * arc : 0.48 * arc;
          rig.bodyPivot.position.x = hero.facingX * lungeDist;
          rig.bodyPivot.position.z = hero.facingZ * lungeDist;
          rig.bodyPivot.position.y = (isAngela ? 0.32 : rig.templateId === 'char_ayumi' ? 0.28 : 0.06) + (rig.actionSlot === 'SKILL_1' ? 0.3 : 0.14) * arc;
          rig.bodyPivot.rotation.x = isCaster ? -0.14 * arc : 0.28 * arc;
          rig.bodyPivot.rotation.z = 0;
          rig.bodyPivot.scale.setScalar(1 + (rig.actionSlot === 'SKILL_1' ? 0.09 : 0.04) * arc);
        } else if (hero.state === 'Stunned') {
          rig.bodyPivot.rotation.z = Math.sin(this.animTime * 20 + phaseOffset) * 0.18;
          rig.bodyPivot.rotation.x = 0;
          rig.bodyPivot.position.set(0, 0, 0);
          rig.bodyPivot.scale.setScalar(1);
        } else {
          const breath = Math.sin(this.animTime * 2.8 + phaseOffset);
          const sway = Math.sin(this.animTime * 1.7 + phaseOffset);
          const bounce = Math.abs(Math.sin(this.animTime * 4.4 + phaseOffset));
          if (!rig.mixer) {
            this.applySignatureIdlePose(rig, breath, sway);
          }
          rig.bodyPivot.position.x = THREE.MathUtils.lerp(rig.bodyPivot.position.x, 0, 0.25);
          rig.bodyPivot.position.z = THREE.MathUtils.lerp(rig.bodyPivot.position.z, 0, 0.25);
          const isFloatHero =
            isAngela ||
            rig.templateId === 'char_ayumi' ||
            rig.templateId === 'char_babara' ||
            rig.templateId === 'char_minhy' ||
            rig.templateId === 'char_fishal' ||
            rig.templateId === 'char_anna' ||
            (rig.templateId === 'char_dolia' && hero.doliaForm === 'MERMAID') ||
            rig.templateId === 'char_lunala' ||
            rig.templateId === 'char_teannas' ||
            rig.templateId === 'char_tienquan' ||
            (rig.templateId === 'char_mico' && hero.micoForm !== 'FOX');
          const isOmegaTurret = rig.templateId === 'char_omega' && hero.omegaMode === 'DEFENSE';
          rig.bodyPivot.position.y = isFloatHero
            ? (rig.templateId === 'char_ayumi' ? 0.24 : 0.18) + breath * 0.07
            : isOmegaTurret
              ? -0.18 + Math.max(0, breath) * 0.02
              : isAlan || rig.templateId === 'char_akachi'
                ? bounce * 0.07
                : Math.max(0, breath) * 0.055;
          rig.bodyPivot.rotation.x = isAlan
            ? 0.08 + sway * 0.03
            : isOmegaTurret
              ? 0.16 + sway * 0.015
              : sway * 0.045;
          rig.bodyPivot.rotation.z = isOmegaTurret ? 0 : sway * 0.04;
          rig.bodyPivot.scale.setScalar(1);
        }
      }

      // Angela wing flap (attached directly to Angela's back)
      if (rig.wingL && rig.wingR) {
        const flapSpeed = isMovingVisually || isActionAnim ? 11.5 : 4.2;
        const flap = Math.sin(this.animTime * flapSpeed + phaseOffset);
        rig.wingL.rotation.y = 0.35 + flap * 0.32;
        rig.wingR.rotation.y = -0.35 - flap * 0.32;
      }

      // Mị Cơ live Dual-Form switch (Human <-> Spirit Fox), Vĩ Hồ Đan spin, Trận Pháp Anh Đào & 9-tail sway
      if (rig.templateId === 'char_mico') {
        const isFox = hero.micoForm === 'FOX';
        const humanPelvis = rig.bodyPivot.getObjectByName('chibi_pelvis');
        const foxForm = rig.bodyPivot.getObjectByName('mico_fox_form');
        const runeRing = rig.bodyPivot.getObjectByName('mico_rune_ring') as THREE.Mesh | undefined;
        const orbPivot = rig.bodyPivot.getObjectByName('mico_orb_pivot');
        const humanTails = rig.bodyPivot.getObjectByName('mico_human_tails');
        const foxTails = rig.bodyPivot.getObjectByName('mico_fox_tails');
        if (humanPelvis) humanPelvis.visible = !isFox;
        if (foxForm) {
          foxForm.visible = isFox;
          if (isFox) {
            foxForm.position.y = isMovingVisually
              ? Math.abs(Math.sin(this.animTime * 11 + phaseOffset)) * 0.14
              : Math.sin(this.animTime * 3.4 + phaseOffset) * 0.04;
          }
        }
        if (runeRing) {
          runeRing.rotation.z += dtSec * (isFox ? 1.85 : 0.72);
          const runeScale = isFox ? 1.08 + Math.sin(this.animTime * 5) * 0.06 : 1.0;
          runeRing.scale.setScalar(runeScale);
        }
        if (orbPivot && !isFox) {
          orbPivot.rotation.y += dtSec * 2.4;
          orbPivot.rotation.z = Math.sin(this.animTime * 2.6 + phaseOffset) * 0.18;
          orbPivot.position.y = -0.02 + Math.sin(this.animTime * 3.2 + phaseOffset) * 0.065;
        }
        if (humanTails && !isFox) {
          humanTails.children.forEach((tail, idx) => {
            tail.rotation.x = -0.52 - Math.abs((idx - 4) / 4) * 0.18 + Math.sin(this.animTime * 2.4 + idx * 0.45 + phaseOffset) * 0.09;
          });
        }
        if (foxTails && isFox) {
          foxTails.children.forEach((tail, idx) => {
            tail.rotation.x = -0.78 - Math.abs((idx - 4) / 4) * 0.22 + Math.sin(this.animTime * 3.8 + idx * 0.5 + phaseOffset) * 0.14;
          });
        }
      }

      // Fishal live companion Raven flap, floating Sách Ma Pháp Ký Tự I, orbiting keys & dark rune ring
      if (rig.templateId === 'char_fishal') {
        const raven = rig.bodyPivot.getObjectByName('fishal_raven_pivot');
        const rWingL = rig.bodyPivot.getObjectByName('fishal_raven_wingL');
        const rWingR = rig.bodyPivot.getObjectByName('fishal_raven_wingR');
        const grimoire = rig.bodyPivot.getObjectByName('fishal_grimoire_pivot');
        const keysPivot = rig.bodyPivot.getObjectByName('fishal_keys_pivot');
        const fRune = rig.bodyPivot.getObjectByName('fishal_rune_ring');
        const cWingL = rig.bodyPivot.getObjectByName('fishal_cloak_wingL');
        const cWingR = rig.bodyPivot.getObjectByName('fishal_cloak_wingR');
        if (raven) {
          raven.position.y = 0.74 + Math.sin(this.animTime * 3.8 + phaseOffset) * 0.085;
          raven.rotation.z = Math.sin(this.animTime * 2.2 + phaseOffset) * 0.08;
        }
        const ravenFlap = Math.sin(this.animTime * (isActionAnim ? 14 : 7.2) + phaseOffset) * 0.42;
        if (rWingL) rWingL.rotation.z = ravenFlap;
        if (rWingR) rWingR.rotation.z = -ravenFlap;
        if (grimoire) {
          grimoire.position.y = 0.04 + Math.sin(this.animTime * 3.1 + phaseOffset) * 0.055;
          grimoire.rotation.z = 0.12 + Math.sin(this.animTime * 2.1 + phaseOffset) * 0.08;
        }
        if (keysPivot) {
          keysPivot.rotation.y += dtSec * 1.15;
        }
        if (fRune) {
          fRune.rotation.z -= dtSec * 0.68;
        }
        const capeSway = Math.sin(this.animTime * 2.6 + phaseOffset) * 0.08;
        if (cWingL) cWingL.rotation.y = 0.1 + capeSway;
        if (cWingR) cWingR.rotation.y = -0.1 - capeSway;
      }

      // Taraa live lunar rune circle & Cuồng Chiến roaring emerald flame aura
      if (rig.templateId === 'char_taraa') {
        const tRune = rig.bodyPivot.getObjectByName('taraa_rune_ring');
        const berserkAura = rig.bodyPivot.getObjectByName('taraa_berserk_aura');
        const isBerserk = (hero.cuongChienStacks ?? 0) > 0 && (hero.cuongChienTurns ?? 0) > 0;
        if (tRune) {
          tRune.rotation.z += dtSec * (isBerserk ? 2.1 : 0.45);
          tRune.scale.setScalar(isBerserk ? 1.12 + Math.sin(this.animTime * 6) * 0.06 : 1.0);
        }
        if (berserkAura) {
          berserkAura.visible = isBerserk;
          if (isBerserk) {
            berserkAura.rotation.y += dtSec * 3.2;
            const pulse = 1.0 + Math.sin(this.animTime * 8 + phaseOffset) * 0.08;
            berserkAura.scale.set(pulse, 0.95 + Math.sin(this.animTime * 9) * 0.12, pulse);
          }
        }
      }

      // Payna live spirit owl companion, glowing staff gem & forest ground rune circle
      if (rig.templateId === 'char_payna') {
        const owl = rig.bodyPivot.getObjectByName('payna_owl_pivot');
        const oWingL = rig.bodyPivot.getObjectByName('payna_owl_wingL');
        const oWingR = rig.bodyPivot.getObjectByName('payna_owl_wingR');
        const staffGem = rig.bodyPivot.getObjectByName('payna_staff_gem');
        const pRune = rig.bodyPivot.getObjectByName('payna_rune_ring');
        if (owl) {
          const orbit = this.animTime * 1.15 + phaseOffset;
          owl.position.set(-0.62 + Math.cos(orbit) * 0.14, 1.85 + Math.sin(this.animTime * 2.8 + phaseOffset) * 0.16, 0.18 + Math.sin(orbit) * 0.12);
          owl.rotation.y = Math.sin(orbit * 0.5) * 0.35;
        }
        const owlFlap = Math.sin(this.animTime * 7.6 + phaseOffset) * 0.42;
        if (oWingL) oWingL.rotation.z = owlFlap;
        if (oWingR) oWingR.rotation.z = -owlFlap;
        if (staffGem) {
          staffGem.rotation.y += dtSec * 1.8;
        }
        if (pRune) {
          pRune.rotation.z += dtSec * 0.42;
        }
      }

      // Anna live fairy butterfly wings, orbiting golden lanterns & clockface rune ring
      if (rig.templateId === 'char_anna') {
        const wL = rig.bodyPivot.getObjectByName('chibi_wingL');
        const wR = rig.bodyPivot.getObjectByName('chibi_wingR');
        const lanterns = rig.bodyPivot.getObjectByName('anna_lanterns_pivot');
        const aRune = rig.bodyPivot.getObjectByName('anna_rune_ring');
        const flutter = Math.sin(this.animTime * 9.5 + phaseOffset) * 0.34;
        if (wL) wL.rotation.y = 0.18 + flutter;
        if (wR) wR.rotation.y = -0.18 - flutter;
        if (lanterns) {
          lanterns.rotation.y += dtSec * 0.85;
          lanterns.position.y = Math.sin(this.animTime * 2.2 + phaseOffset) * 0.1;
        }
        if (aRune) {
          aRune.rotation.z -= dtSec * 0.55;
        }
      }

      // Dolia live Dual-Form switch (Human legs/skirt/blade <-> Mermaid tail), lotus glow bob & water ring swirl
      if (rig.templateId === 'char_dolia') {
        const isMermaid = hero.doliaForm === 'MERMAID';
        const humanSkirt = rig.bodyPivot.getObjectByName('dolia_human_skirt');
        const mermaidTail = rig.bodyPivot.getObjectByName('dolia_mermaid_tail');
        const waterBlade = rig.bodyPivot.getObjectByName('dolia_water_blade');
        const legLObj = rig.bodyPivot.getObjectByName('chibi_legL');
        const legRObj = rig.bodyPivot.getObjectByName('chibi_legR');
        const lotus = rig.bodyPivot.getObjectByName('dolia_lotus_pivot');
        const waterRing = rig.bodyPivot.getObjectByName('dolia_water_ring');
        const dRune = rig.bodyPivot.getObjectByName('dolia_rune_ring');
        if (humanSkirt) humanSkirt.visible = !isMermaid;
        if (waterBlade) waterBlade.visible = !isMermaid;
        if (legLObj) legLObj.visible = !isMermaid;
        if (legRObj) legRObj.visible = !isMermaid;
        if (mermaidTail) {
          mermaidTail.visible = isMermaid;
          if (isMermaid) {
            mermaidTail.rotation.x = Math.sin(this.animTime * 3.8 + phaseOffset) * 0.14;
            mermaidTail.rotation.z = Math.sin(this.animTime * 2.4 + phaseOffset) * 0.08;
          }
        }
        if (lotus) {
          lotus.rotation.y += dtSec * 1.4;
          lotus.position.y = -0.14 + Math.sin(this.animTime * 3.0 + phaseOffset) * 0.04;
        }
        if (waterRing) {
          waterRing.rotation.y += dtSec * (isMermaid ? 1.85 : 0.95);
          waterRing.rotation.z = Math.sin(this.animTime * 2.1 + phaseOffset) * 0.08;
        }
        if (dRune) {
          dRune.rotation.z += dtSec * (isMermaid ? 1.4 : 0.5);
        }
      }

      // Azuzu swirling emerald leaf-wind aura, forest rune ring & buoyant boomerang spin
      if (rig.templateId === 'char_azuzu') {
        const windRing = rig.bodyPivot.getObjectByName('azuzu_wind_ring');
        const aRune = rig.bodyPivot.getObjectByName('azuzu_rune_ring');
        const boom = rig.bodyPivot.getObjectByName('azuzu_boomerang_pivot');
        if (windRing) {
          windRing.rotation.y += dtSec * 2.2;
          windRing.rotation.z = Math.sin(this.animTime * 2.8 + phaseOffset) * 0.1;
        }
        if (aRune) {
          aRune.rotation.z += dtSec * 0.9;
        }
        if (boom) {
          boom.rotation.z = -0.68 + Math.sin(this.animTime * 3.2 + phaseOffset) * 0.16;
        }
      }

      // Lunala orbiting hexagonal lunar mirror shields & moon rune ring
      if (rig.templateId === 'char_lunala') {
        const shields = rig.bodyPivot.getObjectByName('lunala_shields_pivot');
        const lRune = rig.bodyPivot.getObjectByName('lunala_rune_ring');
        if (shields) {
          shields.rotation.y += dtSec * 1.15;
          shields.position.y = 0.92 + Math.sin(this.animTime * 2.2 + phaseOffset) * 0.06;
        }
        if (lRune) {
          lRune.rotation.z -= dtSec * 0.55;
        }
      }

      // T'eannas orbiting emerald starlight aura & World-Tree rune ring
      if (rig.templateId === 'char_teannas') {
        const tAura = rig.bodyPivot.getObjectByName('teannas_aura_ring');
        const tRune = rig.bodyPivot.getObjectByName('teannas_rune_ring');
        if (tAura) {
          tAura.rotation.y += dtSec * 1.45;
          tAura.rotation.z = Math.sin(this.animTime * 1.7 + phaseOffset) * 0.22;
        }
        if (tRune) {
          tRune.rotation.z += dtSec * 0.45;
        }
      }

      // Tiên Quân 3 orbiting golden Kiếm Tiên Hộ Thể & Celestial Rune Ring
      if (rig.templateId === 'char_tienquan') {
        const gPivot = rig.bodyPivot.getObjectByName('tienquan_guardian_pivot');
        const cRune = rig.bodyPivot.getObjectByName('tienquan_rune_ring');
        if (gPivot) {
          const activeCount = hero.tienquanGuardianSwords ?? 0;
          gPivot.rotation.y += dtSec * (activeCount > 0 ? 2.4 : 0.85);
          gPivot.position.y = 1.08 + Math.sin(this.animTime * 2.4 + phaseOffset) * 0.08;
          for (let i = 0; i < 3; i++) {
            const sw = gPivot.getObjectByName(`tienquan_guardian_sword_${i}`);
            if (sw) {
              sw.visible = activeCount > 0 ? i < activeCount : true;
              sw.scale.setScalar(activeCount > 0 ? 0.72 : 0.42);
            }
          }
        }
        if (cRune) {
          cRune.rotation.z -= dtSec * 0.48;
        }
      }

      // Đại Trúc orbiting brass Trập Chầu cymbals, palm mantra ring & golden Lotus Mandala
      if (rig.templateId === 'char_daitruc') {
        const cymbalsPivot = rig.bodyPivot.getObjectByName('daitruc_cymbals_pivot');
        const palmRing = rig.bodyPivot.getObjectByName('daitruc_palm_ring');
        const lotusRune = rig.bodyPivot.getObjectByName('daitruc_rune_ring');
        if (cymbalsPivot) {
          cymbalsPivot.rotation.y += dtSec * 1.55;
          cymbalsPivot.position.y = 1.0 + Math.sin(this.animTime * 2.1 + phaseOffset) * 0.06;
        }
        if (palmRing) {
          palmRing.rotation.z -= dtSec * 1.1;
        }
        if (lotusRune) {
          lotusRune.rotation.z += dtSec * 0.36;
        }
      }

      // Live golden Ấn Phật Quang halo on enemies marked by Đại Trúc
      const sealStacks = hero.buddhaSealStacks ?? 0;
      let buddhaHalo = rig.root.getObjectByName('daitruc_buddha_seal_halo') as THREE.Mesh | undefined;
      if (sealStacks > 0) {
        if (!buddhaHalo) {
          buddhaHalo = new THREE.Mesh(
            new THREE.TorusGeometry(0.76, 0.048, 6, 20),
            new THREE.MeshBasicMaterial({
              color: 0xf59e0b,
              transparent: true,
              opacity: 0.85,
              depthWrite: false,
            })
          );
          buddhaHalo.name = 'daitruc_buddha_seal_halo';
          buddhaHalo.rotation.x = Math.PI / 2;
          buddhaHalo.position.y = 1.38;
          rig.root.add(buddhaHalo);
        }
        buddhaHalo.visible = true;
        buddhaHalo.rotation.z = this.animTime * (1.2 + sealStacks * 0.25);
        buddhaHalo.scale.setScalar(0.92 + sealStacks * 0.06 + Math.sin(this.animTime * 3.2) * 0.04);
      } else if (buddhaHalo) {
        buddhaHalo.visible = false;
      }

      // Đại Tiên orbiting ancient script seals (brighter as Chữ Cổ builds 0→3), floating inkstone & rune ring
      if (rig.templateId === 'char_daitien') {
        const scriptPivot = rig.bodyPivot.getObjectByName('daitien_scripts_pivot');
        const inkstone = rig.bodyPivot.getObjectByName('daitien_inkstone_pivot');
        const runeRing = rig.bodyPivot.getObjectByName('daitien_rune_ring');
        const stacks = hero.daitienScriptStacks ?? 0;
        if (scriptPivot) {
          scriptPivot.rotation.y += dtSec * (1.2 + stacks * 0.55);
          scriptPivot.position.y = 1.02 + Math.sin(this.animTime * 2.1 + phaseOffset) * 0.06;
          for (let i = 0; i < 3; i++) {
            const seal = scriptPivot.getObjectByName(`daitien_script_seal_${i}`);
            if (seal) {
              seal.scale.setScalar(i < stacks ? 1.28 : 0.78);
              seal.rotation.y -= dtSec * 1.8;
            }
          }
        }
        if (inkstone) {
          inkstone.position.y = 0.72 + Math.sin(this.animTime * 1.9 + phaseOffset) * 0.07;
          inkstone.rotation.y += dtSec * 0.5;
        }
        if (runeRing) {
          runeRing.rotation.z -= dtSec * 0.34;
        }
      }

      // Live jade-gold blessing halo on any hero carrying Nét Cọ Ban Phúc (×2 Skill)
      const doubleCast = (hero.daitienDoubleCastCharges ?? 0) > 0;
      let blessHalo = rig.root.getObjectByName('daitien_double_cast_halo') as THREE.Mesh | undefined;
      if (doubleCast) {
        if (!blessHalo) {
          blessHalo = new THREE.Mesh(
            new THREE.TorusGeometry(0.8, 0.05, 6, 22),
            new THREE.MeshBasicMaterial({
              color: 0x2dd4bf,
              transparent: true,
              opacity: 0.88,
              depthWrite: false,
            })
          );
          blessHalo.name = 'daitien_double_cast_halo';
          blessHalo.rotation.x = Math.PI / 2;
          blessHalo.position.y = 1.18;
          rig.root.add(blessHalo);
        }
        blessHalo.visible = true;
        blessHalo.rotation.z = -this.animTime * 1.6;
        blessHalo.scale.setScalar(0.95 + Math.sin(this.animTime * 3.5) * 0.06);
      } else if (blessHalo) {
        blessHalo.visible = false;
      }

      // Vương Lâm orbiting flying spirit swords (spin faster & glow brighter as Kiếm Khí builds 0→3) & hexagram rune ring
      if (rig.templateId === 'char_vuonglam') {
        const swordsPivot = rig.bodyPivot.getObjectByName('vuonglam_flying_swords_pivot');
        const runeRing = rig.bodyPivot.getObjectByName('vuonglam_rune_ring');
        const qi = hero.vuonglamSwordQi ?? 0;
        if (swordsPivot) {
          swordsPivot.rotation.y += dtSec * (1.45 + qi * 0.85);
          swordsPivot.position.y = 1.05 + Math.sin(this.animTime * 2.4 + phaseOffset) * 0.06;
          for (let i = 0; i < 3; i++) {
            const sword = swordsPivot.getObjectByName(`vuonglam_flying_sword_${i}`);
            if (sword) {
              sword.scale.setScalar(i < qi ? 1.24 : 0.86);
              sword.position.y = Math.sin(this.animTime * 3.1 + i * 2.1 + phaseOffset) * 0.08;
            }
          }
        }
        if (runeRing) {
          runeRing.rotation.z += dtSec * (0.36 + qi * 0.16);
        }
      }

      // Live crimson-gold anti-heal halo on enemies afflicted with Cấm hồi máu (HEAL_BLOCK)
      const isHealBlocked = hero.statuses.some((s) => s.type === 'HEAL_BLOCK');
      let healBlockHalo = rig.root.getObjectByName('vuonglam_heal_block_halo') as THREE.Mesh | undefined;
      if (isHealBlocked) {
        if (!healBlockHalo) {
          healBlockHalo = new THREE.Mesh(
            new THREE.TorusGeometry(0.76, 0.048, 6, 18),
            new THREE.MeshBasicMaterial({
              color: 0xf43f5e,
              transparent: true,
              opacity: 0.88,
              depthWrite: false,
            })
          );
          healBlockHalo.name = 'vuonglam_heal_block_halo';
          healBlockHalo.rotation.x = Math.PI / 2;
          healBlockHalo.position.y = 1.55;
          rig.root.add(healBlockHalo);
        }
        healBlockHalo.visible = true;
        healBlockHalo.rotation.z = this.animTime * 2.1;
        healBlockHalo.scale.setScalar(0.92 + Math.sin(this.animTime * 4.2) * 0.07);
      } else if (healBlockHalo) {
        healBlockHalo.visible = false;
      }

      // Tây Thi swirling water-ribbon aura, floating Hoa Lưu Ly lotus & celadon rune circle
      if (rig.templateId === 'char_taythi') {
        const auraPivot = rig.bodyPivot.getObjectByName('taythi_water_aura_pivot');
        const lotus = rig.bodyPivot.getObjectByName('taythi_glazed_lotus');
        const runeRing = rig.bodyPivot.getObjectByName('taythi_rune_ring');
        if (auraPivot) {
          auraPivot.rotation.y += dtSec * 1.15;
          auraPivot.position.y = 0.85 + Math.sin(this.animTime * 2.0 + phaseOffset) * 0.06;
        }
        if (lotus) {
          lotus.rotation.y += dtSec * 1.4;
          lotus.position.y = -0.14 + Math.sin(this.animTime * 2.8 + phaseOffset) * 0.03;
        }
        if (runeRing) {
          runeRing.rotation.z -= dtSec * 0.32;
        }
      }

      // Live aqua-gold blessing ring under any ally blessed by Tây Thi's Chúc Phúc Mỹ Nhân (+2 max HP)
      const isTayThiBlessed = heroes.some(
        (other) => other.teamId === hero.teamId && Boolean(other.taythiBlessedAllyIds?.includes(hero.id))
      );
      let taythiHalo = rig.root.getObjectByName('taythi_blessing_halo') as THREE.Mesh | undefined;
      if (isTayThiBlessed) {
        if (!taythiHalo) {
          taythiHalo = new THREE.Mesh(
            new THREE.TorusGeometry(0.78, 0.042, 6, 24),
            new THREE.MeshBasicMaterial({
              color: 0x5eead4,
              transparent: true,
              opacity: 0.78,
              depthWrite: false,
            })
          );
          taythiHalo.name = 'taythi_blessing_halo';
          taythiHalo.rotation.x = Math.PI / 2;
          taythiHalo.position.y = 0.22;
          rig.root.add(taythiHalo);
        }
        taythiHalo.visible = true;
        taythiHalo.rotation.z = -this.animTime * 1.25;
        taythiHalo.scale.setScalar(0.95 + Math.sin(this.animTime * 3.0) * 0.05);
      } else if (taythiHalo) {
        taythiHalo.visible = false;
      }

      // Live golden time-reversal ×2 mark halo on enemies affected by Can Thiệp Thời Gian
      const isTimeMarked = hero.statuses.some((s) => s.type === 'TIME_REVERSAL_MARK');
      let timeHalo = rig.root.getObjectByName('anna_time_mark_halo') as THREE.Mesh | undefined;
      if (isTimeMarked) {
        if (!timeHalo) {
          timeHalo = new THREE.Mesh(
            new THREE.TorusGeometry(0.84, 0.055, 6, 28),
            new THREE.MeshBasicMaterial({
              color: 0xfde047,
              transparent: true,
              opacity: 0.88,
              depthWrite: false,
            })
          );
          timeHalo.name = 'anna_time_mark_halo';
          timeHalo.rotation.x = Math.PI / 2;
          timeHalo.position.y = 1.05;
          rig.root.add(timeHalo);
        }
        timeHalo.visible = true;
        timeHalo.rotation.z -= dtSec * 2.4;
        timeHalo.position.y = 1.05 + Math.sin(this.animTime * 4.5 + phaseOffset) * 0.14;
      } else if (timeHalo) {
        timeHalo.visible = false;
      }

      // Live Quả Cầu Bóng Đêm cage sphere on any hero imprisoned by SHADOW_CAGE
      const isShadowCaged = hero.statuses.some((s) => s.type === 'SHADOW_CAGE');
      let cageDome = rig.root.getObjectByName('fishal_active_cage') as THREE.Group | undefined;
      if (isShadowCaged) {
        if (!cageDome) {
          cageDome = new THREE.Group();
          cageDome.name = 'fishal_active_cage';
          cageDome.position.y = 1.02;
          const cageSphere = new THREE.Mesh(
            new THREE.IcosahedronGeometry(1.12, 1),
            new THREE.MeshBasicMaterial({
              color: 0x7e22ce,
              transparent: true,
              opacity: 0.42,
              wireframe: true,
              depthWrite: false,
            })
          );
          const innerMist = new THREE.Mesh(
            new THREE.SphereGeometry(1.06, 16, 12),
            new THREE.MeshBasicMaterial({
              color: 0x3b0764,
              transparent: true,
              opacity: 0.28,
              depthWrite: false,
            })
          );
          const orbitRing1 = new THREE.Mesh(
            new THREE.TorusGeometry(1.12, 0.036, 6, 28),
            new THREE.MeshBasicMaterial({
              color: 0xd8b4fe,
              transparent: true,
              opacity: 0.85,
              depthWrite: false,
            })
          );
          orbitRing1.rotation.set(0.55, 0.2, 0.35);
          const orbitRing2 = new THREE.Mesh(
            new THREE.TorusGeometry(1.12, 0.03, 6, 28),
            new THREE.MeshBasicMaterial({
              color: 0xa855f7,
              transparent: true,
              opacity: 0.78,
              depthWrite: false,
            })
          );
          orbitRing2.rotation.set(-0.55, 0.4, -0.3);
          cageDome.add(cageSphere, innerMist, orbitRing1, orbitRing2);
          rig.root.add(cageDome);
        }
        cageDome.visible = true;
        cageDome.rotation.y += dtSec * 1.65;
        const pulse = 1.0 + Math.sin(this.animTime * 4.5 + phaseOffset) * 0.04;
        cageDome.scale.setScalar(pulse);
      } else if (cageDome) {
        cageDome.visible = false;
      }

      const shieldStatus = hero.statuses.find((s) => s.type === 'SHIELD');
      const ccImmune = hero.statuses.some((s) => s.type === 'CC_IMMUNE');
      rig.shieldDome.visible = Boolean(shieldStatus || ccImmune);
      if (rig.shieldDome.visible) {
        const isGoldenAegis =
          (ccImmune && hero.templateId !== 'char_raiven') ||
          Boolean(
            shieldStatus?.sourceId.includes('char_angela') ||
              shieldStatus?.sourceId.includes('char_akachi') ||
              shieldStatus?.sourceId.includes('char_nahida')
          );
        rig.shieldMat.color.setHex(isGoldenAegis ? 0xfde047 : 0x38bdf8);
        rig.shieldDome.rotation.y += dtSec * 1.1;
      }

      updateHeroSignatureVisuals({
        rig,
        hero,
        animTime: this.animTime,
        dtSec: effectiveDt,
        phaseOffset,
        cameraPos: this.camera.position,
        isLobby: false,
        isMoving: isMovingVisually,
        isAction: isActionAnim,
      });
    }

    // 2. Sync Minh Ý Dynamic Obstacles (Umbrellas)
    const activeIds = new Set(obstacles.map((o) => o.id));
    for (const [id, mesh] of this.obstacleMeshes) {
      if (!activeIds.has(id)) {
        this.arenaGroup.remove(mesh);
        this.obstacleMeshes.delete(id);
      }
    }
    for (const obs of obstacles) {
      let grp = this.obstacleMeshes.get(obs.id);
      if (!grp) {
        grp = this.createUmbrellaObstacleMesh();
        this.arenaGroup.add(grp);
        this.obstacleMeshes.set(obs.id, grp);
      }
      grp.position.set(obs.x, 0, obs.z);
      grp.rotation.y += dtSec * 1.4;
    }

    // 2b. Sync Koichi Tactical Bomb Traps
    const activeTrapIds = new Set(traps.map((t) => t.id));
    for (const [id, mesh] of this.trapMeshes) {
      if (!activeTrapIds.has(id)) {
        this.arenaGroup.remove(mesh);
        this.trapMeshes.delete(id);
      }
    }
    for (const trap of traps) {
      let grp = this.trapMeshes.get(trap.id);
      if (!grp) {
        grp = this.createTrapMesh();
        this.arenaGroup.add(grp);
        this.trapMeshes.set(trap.id, grp);
      }
      grp.position.set(trap.x, 0, trap.z);
      grp.rotation.y += dtSec * 2.2;
      const pulse = 0.85 + Math.sin(this.animTime * 6) * 0.14;
      grp.children[2]?.scale.setScalar(pulse);
    }

    // 2c. Sync Angela Permanent Con Đường Ánh Sáng Tiles
    const activeLightIds = new Set(lightPathTiles.map((l) => l.id));
    for (const [id, mesh] of this.lightPathMeshes) {
      if (!activeLightIds.has(id)) {
        this.arenaGroup.remove(mesh);
        this.lightPathMeshes.delete(id);
      }
    }
    for (const lp of lightPathTiles) {
      let grp = this.lightPathMeshes.get(lp.id);
      if (!grp) {
        grp = this.createLightPathTileMesh();
        this.arenaGroup.add(grp);
        this.lightPathMeshes.set(lp.id, grp);
      }
      grp.position.set(lp.x, 0.044, lp.z);
      const glowPulse = 0.92 + Math.sin(this.animTime * 3.5 + lp.col) * 0.08;
      grp.scale.setScalar(glowPulse);
    }

    // 2d. Sync Musa Persistent Khúc Hát Sao Trời AOE Zones
    const activeStarfallIds = new Set(starfallZones.map((s) => s.id));
    for (const [id, mesh] of this.starfallMeshes) {
      if (!activeStarfallIds.has(id)) {
        this.arenaGroup.remove(mesh);
        this.starfallMeshes.delete(id);
      }
    }
    for (const zone of starfallZones) {
      let grp = this.starfallMeshes.get(zone.id);
      if (!grp) {
        grp = this.createStarfallZoneMesh(zone.kind === 'OWL_STORM');
        this.arenaGroup.add(grp);
        this.starfallMeshes.set(zone.id, grp);
      }
      grp.position.set(zone.x, 0.046, zone.z);
      grp.rotation.y += dtSec * (zone.kind === 'OWL_STORM' ? 1.35 : 0.95);
      const pulse = 0.96 + Math.sin(this.animTime * 4.2) * 0.04;
      grp.scale.setScalar(pulse);
    }

    // 3. Rotate arena rune crystals gently
    for (let i = 0; i < this.runeCrystals.length; i++) {
      const c = this.runeCrystals[i];
      c.mesh.rotation.y += dtSec * 0.9;
      c.mesh.position.y = c.baseY + Math.sin(this.animTime * 2.1 + i) * 0.14;
    }

    // 4. Update VFX Rings & Beams
    for (const r of this.vfxRings) {
      if (r.life > 0) {
        r.life = Math.max(0, r.life - dtSec);
        const t = 1 - r.life / r.maxLife;
        r.mesh.scale.setScalar(THREE.MathUtils.lerp(r.startScale, r.endScale, t));
        r.mat.opacity = (1 - t) * 0.85;
        if (r.life <= 0) r.mesh.visible = false;
      }
    }
    for (const b of this.vfxBeams) {
      if (b.life > 0) {
        b.life = Math.max(0, b.life - dtSec);
        b.mat.opacity = (b.life / b.maxLife) * 0.85;
        if (b.life <= 0) b.mesh.visible = false;
      }
    }

    // 5. Update Pooled Instanced Particles
    let anyParticle = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const p = this.particles[i];
      if (!p.active) continue;
      anyParticle = true;
      p.life -= dtSec;
      if (p.life <= 0) {
        p.active = false;
        this.scratchObj.position.set(0, -100, 0);
        this.scratchObj.scale.setScalar(0.0001);
        this.scratchObj.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.scratchObj.matrix);
        continue;
      }
      p.vy -= 9.5 * dtSec;
      p.x += p.vx * dtSec;
      p.y = Math.max(0.08, p.y + p.vy * dtSec);
      p.z += p.vz * dtSec;
      const ratio = p.life / p.maxLife;
      this.scratchObj.position.set(p.x, p.y, p.z);
      this.scratchObj.rotation.set(this.animTime * 4 + i, this.animTime * 3, 0);
      this.scratchObj.scale.setScalar(p.scale * ratio);
      this.scratchObj.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.scratchObj.matrix);
    }
    if (anyParticle) this.particleMesh.instanceMatrix.needsUpdate = true;

    // 6. Camera System: Cinematic Skill Camera OR Free Orbit Camera + Focus
    this.trauma = Math.max(0, this.trauma - dtSec * 1.8);
    if (this.cinematic.active) {
      this.cinematic.elapsed += dtSec;
      const p = Math.min(1, this.cinematic.elapsed / this.cinematic.duration);
      if (p < 0.72) {
        const k = Math.min(1, dtSec * 7.5);
        this.camera.position.lerp(this.cinematic.shotCamPos, k);
        this.controls.target.lerp(this.cinematic.shotTarget, k);
      } else {
        const k = Math.min(1, dtSec * 6.5);
        this.camera.position.lerp(this.cinematic.savedCamPos, k);
        this.controls.target.lerp(this.cinematic.savedTarget, k);
      }
      this.camera.lookAt(this.controls.target);
      if (p >= 1) {
        this.cinematic.active = false;
        this.camera.position.copy(this.cinematic.savedCamPos);
        this.controls.target.copy(this.cinematic.savedTarget);
        this.controls.enabled = true;
      }
    } else {
      if (this.focusTransitionTimer > 0) {
        this.focusTransitionTimer = Math.max(0, this.focusTransitionTimer - dtSec);
        const k = Math.min(1, dtSec * 8);
        const prevX = this.controls.target.x;
        const prevY = this.controls.target.y;
        const prevZ = this.controls.target.z;
        this.controls.target.lerp(this.focusLerpTarget, k);
        this.camera.position.x += this.controls.target.x - prevX;
        this.camera.position.y += this.controls.target.y - prevY;
        this.camera.position.z += this.controls.target.z - prevZ;
      }
      this.controls.update();
    }

    // Subtle decaying trauma shake
    const shake = this.trauma * this.trauma * 0.35;
    if (shake > 0.002) {
      this.camera.position.x += Math.sin(this.animTime * 47) * shake;
      this.camera.position.y += Math.cos(this.animTime * 53) * shake * 0.5;
    }

    this.renderer.render(this.scene, this.camera);
  }

  public renderLobbyScene(
    dtSec: number,
    opts: {
      themeId: LobbyBackgroundId;
      heroTemplateId: string;
      show3DCity: boolean;
      show3DHero: boolean;
    }
  ): void {
    this.animTime += dtSec;

    if (!opts.show3DCity && !opts.show3DHero) {
      this.arenaGroup.visible = false;
      this.lobbyWorldGroup.visible = false;
      this.lobbyHeroSlot.visible = false;
      this.lobbyActiveTheme = null;
      this.scene.background = null;
      this.scene.fog = null;
      this.renderer.setClearColor(0x000000, 0);
      this.renderer.clear();
      return;
    }

    this.arenaGroup.visible = false;
    this.controls.enabled = false;

    if (opts.show3DCity) {
      this.ensureLobbyWorldBuilt();
      this.lobbyWorldGroup.visible = true;
      this.applyLobbyWorldTheme(opts.themeId);

      for (let i = 0; i < this.lobbyCrystalMeshes.length; i++) {
        const c = this.lobbyCrystalMeshes[i];
        c.mesh.rotation.y += dtSec * 0.65;
        c.mesh.position.y = c.baseY + Math.sin(this.animTime * 1.6 + i) * 0.25;
      }

      if (this.lobbySnowMesh) {
        this.lobbySnowMesh.visible = opts.themeId === 'winter_city';
        if (this.lobbySnowMesh.visible) {
          const pos = this.lobbySnowMesh.geometry.attributes.position as THREE.BufferAttribute;
          for (let i = 0; i < pos.count; i++) {
            let y = pos.getY(i) - dtSec * 1.8;
            const x = pos.getX(i) + Math.sin(this.animTime + i) * dtSec * 0.35;
            if (y < -1) y = 14;
            pos.setXYZ(i, x, y, pos.getZ(i));
          }
          pos.needsUpdate = true;
        }
      }

      // Wide eye-level camera on stone terrace looking across medieval city (left open for hero, center/right airy)
      const swayX = Math.sin(this.animTime * 0.25) * 0.22;
      const swayY = Math.cos(this.animTime * 0.2) * 0.1;
      this.camera.position.set(0.4 + swayX, 1.85 + swayY, 8.8);
      this.camera.lookAt(0.6, 1.25, -10);
    } else {
      this.lobbyWorldGroup.visible = false;
      this.lobbyActiveTheme = null;
      this.scene.background = null;
      this.scene.fog = null;
      this.renderer.setClearColor(0x000000, 0);
      if (this.hemiLight) {
        this.hemiLight.color.setHex(0xe0f2fe);
        this.hemiLight.groundColor.setHex(0x475569);
        this.hemiLight.intensity = 1.28;
      }
      if (this.keyLight) {
        this.keyLight.color.setHex(0xfff4d6);
        this.keyLight.intensity = 2.35;
        this.keyLight.position.set(14, 22, 18);
      }
      if (this.rimLight) {
        this.rimLight.color.setHex(0x7dd3fc);
        this.rimLight.intensity = 1.05;
      }
      this.camera.position.set(0, 1.5, 6.8);
      this.camera.lookAt(0, 1.15, 0);
    }

    if (opts.show3DHero) {
      this.ensureLobbyHeroRig(opts.heroTemplateId);
      this.lobbyHeroSlot.visible = true;
      const isPortrait = (this.container.clientWidth || 1280) < (this.container.clientHeight || 720);
      if (opts.show3DCity) {
        this.lobbyHeroSlot.position.set(isPortrait ? 0.0 : -2.55, 0.25, 0.8);
        this.lobbyHeroSlot.rotation.set(0, 0.34 + Math.sin(this.animTime * 0.7) * 0.1, 0);
        this.lobbyHeroSlot.scale.setScalar(isPortrait ? 1.12 : 1.32);
      } else {
        this.lobbyHeroSlot.position.set(isPortrait ? 0 : -2.2, isPortrait ? 0.25 : 0.05, 0);
        this.lobbyHeroSlot.rotation.set(0, 0.28 + Math.sin(this.animTime * 0.8) * 0.12, 0);
        this.lobbyHeroSlot.scale.setScalar(isPortrait ? 1.05 : 1.18);
      }

      if (this.lobbyHeroRig) {
        const r = this.lobbyHeroRig;
        const isAngela = r.templateId === 'char_angela';
        const isAlan = r.templateId === 'char_alan';
        const isFloatHero =
          isAngela ||
          r.templateId === 'char_ayumi' ||
          r.templateId === 'char_babara' ||
          r.templateId === 'char_minhy';
        const breath = Math.sin(this.animTime * 2.5);
        const sway = Math.sin(this.animTime * 1.6);
        const bounce = Math.abs(Math.sin(this.animTime * 4.2));
        if (r.chibiActions && r.mixer) {
          r.mixer.update(dtSec);
          r.bodyPivot.position.set(0, 0, 0);
          r.bodyPivot.rotation.set(0, 0, 0);
        } else {
          if (r.mixer) {
            r.mixer.update(dtSec);
          } else {
            this.applySignatureIdlePose(r, breath, sway);
          }
          r.bodyPivot.position.y = isFloatHero
            ? (r.templateId === 'char_ayumi' ? 0.24 : 0.18) + breath * 0.075
            : isAlan || r.templateId === 'char_akachi'
              ? bounce * 0.065
              : Math.max(0, breath) * 0.05;
          r.bodyPivot.rotation.z = sway * 0.035;
        }
        if (r.wingL && r.wingR) {
          const flap = Math.sin(this.animTime * 4.2);
          r.wingL.rotation.y = 0.35 + flap * 0.3;
          r.wingR.rotation.y = -0.35 - flap * 0.3;
        }
        if (this.lobbyHeroDummy) {
          updateHeroSignatureVisuals({
            rig: r,
            hero: this.lobbyHeroDummy,
            animTime: this.animTime,
            dtSec,
            phaseOffset: 0,
            cameraPos: this.camera.position,
            isLobby: true,
            isMoving: false,
            isAction: false,
          });
        }
      }
    } else {
      this.lobbyHeroSlot.visible = false;
    }

    this.renderer.render(this.scene, this.camera);
  }

  public renderIdleShowcase(dtSec: number): void {
    this.lobbyWorldGroup.visible = false;
    this.lobbyHeroSlot.visible = false;
    this.lobbyActiveTheme = null;
    this.arenaGroup.visible = true;
    this.animTime += dtSec;
    this.updateArenaAtmosphere(dtSec);
    for (let i = 0; i < this.runeCrystals.length; i++) {
      const c = this.runeCrystals[i];
      c.mesh.rotation.y += dtSec * 0.8;
      c.mesh.position.y = c.baseY + Math.sin(this.animTime * 2 + i) * 0.14;
    }
    this.camera.position.set(
      Math.sin(this.animTime * 0.14) * 24,
      18.5,
      Math.cos(this.animTime * 0.14) * 24 + 5
    );
    this.camera.lookAt(0, 1.2, 0);
    this.renderer.render(this.scene, this.camera);
  }

  public worldToScreen(wx: number, wy: number, wz: number): ProjectedPoint {
    const width = this.container.clientWidth || window.innerWidth;
    const height = this.container.clientHeight || window.innerHeight;
    this.scratchVec.set(wx, wy, wz).project(this.camera);
    const visible =
      this.scratchVec.z >= -1 &&
      this.scratchVec.z <= 1 &&
      this.scratchVec.x >= -1.25 &&
      this.scratchVec.x <= 1.25 &&
      this.scratchVec.y >= -1.25 &&
      this.scratchVec.y <= 1.25;
    return {
      x: (this.scratchVec.x * 0.5 + 0.5) * width,
      y: (-this.scratchVec.y * 0.5 + 0.5) * height,
      visible,
    };
  }

  public dispose(): void {
    this.disposed = true;
    if (this.rafId) window.cancelAnimationFrame(this.rafId);
    if (this.timerId) window.clearTimeout(this.timerId);
    window.removeEventListener('resize', this.onResizeBound);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.onContextLostBound);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.onContextRestoredBound);
    this.controls.dispose();

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine || (obj as THREE.Points).isPoints) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m?.dispose();
      }
    });
    this.skillVfx?.dispose();
    this.heroAssets.dispose();
    this.toonGradientMap.dispose();
    this.shadowTexture.dispose();
    this.stoneFloorTex?.dispose();
    this.chessTileTex?.dispose();
    this.cloudShadowTex?.dispose();
    this.teamRingTexA?.dispose();
    this.teamRingTexB?.dispose();
    this.activeRingTex?.dispose();
    this.lockRingTex?.dispose();
    this.envRenderTarget.dispose();
    this.pmremGenerator.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }

  // --------------------------------------------------------------------------
  // INTERNAL CAMERA, TERRAIN & RIG HELPERS
  // --------------------------------------------------------------------------
  private updateTilePathLine(path: GridCoord[]): void {
    const pos = this.hoverPathLine.geometry.attributes.position as THREE.BufferAttribute;
    const maxPts = pos.count;
    for (let i = 0; i < maxPts; i++) {
      const idx = Math.min(path.length - 1, Math.floor((i / (maxPts - 1)) * (path.length - 1)));
      const cell = path[idx];
      const w = gridToWorld(cell.row, cell.col);
      pos.setXYZ(i, w.x, 0.08, w.z);
    }
    pos.needsUpdate = true;
  }

  private startCinematicShot(caster: Vec3, target: Vec3, durationSec: number): void {
    if (!this.cinematic.active) {
      this.cinematic.savedCamPos.copy(this.camera.position);
      this.cinematic.savedTarget.copy(this.controls.target);
    }
    this.cinematic.active = true;
    this.cinematic.elapsed = 0;
    this.cinematic.duration = Math.max(0.85, durationSec);
    this.controls.enabled = false;

    const dx = target.x - caster.x;
    const dz = target.z - caster.z;
    const len = Math.hypot(dx, dz) || 1;
    const ux = dx / len;
    const uz = dz / len;
    const perpX = -uz;
    const perpZ = ux;

    const camX = THREE.MathUtils.clamp(caster.x - ux * 3.8 + perpX * 4.5, -20, 20);
    const camZ = THREE.MathUtils.clamp(caster.z - uz * 3.8 + perpZ * 4.5, -11, 13);
    const camY = 3.8;

    this.cinematic.shotCamPos.set(camX, camY, camZ);
    this.cinematic.shotTarget.set(
      (caster.x + target.x) * 0.5,
      1.0,
      (caster.z + target.z) * 0.5
    );
  }

  private setupLighting(): void {
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x475569, 1.36);
    this.hemiLight = hemi;
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff4d6, 2.65);
    key.position.set(22, 32, 18);
    if (!this.isSoftwareGl) {
      key.castShadow = true;
      key.shadow.mapSize.set(2048, 2048);
      key.shadow.radius = 2.4;
      key.shadow.camera.near = 4;
      key.shadow.camera.far = 110;
      key.shadow.camera.left = -32;
      key.shadow.camera.right = 32;
      key.shadow.camera.top = 24;
      key.shadow.camera.bottom = -24;
      key.shadow.bias = -0.0005;
    }
    this.keyLight = key;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(0x7dd3fc, 1.12);
    rim.position.set(-18, 16, -20);
    this.rimLight = rim;
    this.scene.add(rim);
  }

  private ensureLobbyHeroRig(templateId: string): void {
    if (this.lobbyHeroTemplateId === templateId && this.lobbyHeroRig) return;
    this.lobbyHeroRig?.chibiDispose?.();
    while (this.lobbyHeroSlot.children.length > 0) {
      this.lobbyHeroSlot.remove(this.lobbyHeroSlot.children[0]);
    }
    const def = CHARACTER_DATABASE[templateId] ?? Object.values(CHARACTER_DATABASE)[0];
    const dummyHero: CombatHero = {
      id: `lobby_${def.id}`,
      templateId: def.id,
      name: def.name,
      teamId: 'TEAM_A',
      role: def.role,
      isPlayerControlled: true,
      x: 0,
      y: 0,
      z: 0,
      gridRow: 1,
      gridCol: 1,
      moveTiles: 3,
      facingX: 0,
      facingZ: 1,
      initialBaseHp: 14,
      maxHp: 14,
      currentHp: 14,
      def: def.baseStats.def,
      mdef: def.baseStats.mdef,
      moveSpeed: def.baseStats.moveSpeed,
      attackSpeed: def.baseStats.attackSpeed,
      attackRange: def.baseStats.attackRange,
      state: 'Idle',
      stateTimerSec: 0,
      recoilTimerSec: 0,
      knockbackVelX: 0,
      knockbackVelZ: 0,
      basicAttackTimer: 0,
      skill1Cooldown: 0,
      passiveIcdTimer: 0,
      basicHitCount: 0,
      dragonSeals: 0,
      sakuraStacks: 0,
      sniperAmmo: 3,
      umbrellaPos: null,
      butterflyFirstStrikeDone: false,
      statuses: [],
      lockedTargetId: null,
      damageDealt: 0,
      healingDone: 0,
      kills: 0,
      badgeId: null,
      badgeUsed: false,
      badgeConsumed: false,
      badgePermanentlyDisabled: false,
      spellStacks: 0,
    };
    const rig = this.createHeroRig(dummyHero);
    rig.teamRing.visible = false;
    rig.activeRing.visible = false;
    rig.lockRing.visible = false;
    this.lobbyHeroSlot.add(rig.root);
    this.lobbyHeroRig = rig;
    this.lobbyHeroDummy = dummyHero;
    this.lobbyHeroTemplateId = templateId;
  }

  private ensureLobbyWorldBuilt(): void {
    if (this.lobbyWorldBuilt) return;
    this.lobbyWorldBuilt = true;

    // Sky dome gradient backdrop
    const skyMat = new THREE.MeshBasicMaterial({ color: 0x60a5fa, side: THREE.BackSide });
    this.lobbySkyMat = skyMat;
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(110, 20, 12), skyMat);
    this.lobbyWorldGroup.add(skyDome);

    // Foreground Stone Balcony Plaza (Left occupied by hero, center-right overlooks city)
    const terraceMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82, metalness: 0.12 });
    this.lobbyGroundMat = terraceMat;
    const terrace = new THREE.Mesh(new THREE.BoxGeometry(24, 0.8, 12), terraceMat);
    terrace.position.set(0, -0.4, 2.2);
    terrace.receiveShadow = true;
    this.lobbyWorldGroup.add(terrace);

    const railMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.68 });
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(24, 0.24, 0.55), railMat);
    railTop.position.set(0, 1.05, -3.5);
    this.lobbyWorldGroup.add(railTop);
    for (let x = -10.5; x <= 10.5; x += 1.5) {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 1.05, 8), railMat);
      post.position.set(x, 0.5, -3.5);
      this.lobbyWorldGroup.add(post);
    }

    // Hero stone pedestal pad on left
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.55, 0.25, 24), railMat);
    ped.position.set(-2.55, 0.125, 0.8);
    this.lobbyWorldGroup.add(ped);

    // Fantasy greenery & flower planters on far edges (keeping center-right unobstructed)
    const planterMat = new THREE.MeshStandardMaterial({ color: 0x78716c, roughness: 0.85 });
    const bushMat = new THREE.MeshStandardMaterial({ color: 0x22c55e, roughness: 0.85 });
    const blossomMat = new THREE.MeshBasicMaterial({ color: 0xfb7185 });
    for (const [px, pz] of [[-5.6, -2.5], [7.2, -2.4], [-4.8, 4.4]]) {
      const box = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.6, 0.9), planterMat);
      box.position.set(px, 0.3, pz);
      const bush = new THREE.Mesh(new THREE.DodecahedronGeometry(0.65, 0), bushMat);
      bush.position.set(px, 0.78, pz);
      const bloom = new THREE.Mesh(new THREE.OctahedronGeometry(0.22, 0), blossomMat);
      bloom.position.set(px + 0.2, 1.18, pz + 0.15);
      this.lobbyWorldGroup.add(box, bush, bloom);
    }

    // Midground Fantasy City Towers, Arched Bridges & Distant Citadel Spires
    const stoneWallMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.75 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x1d4ed8, roughness: 0.55 });
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, roughness: 0.35, metalness: 0.5 });

    const towers: Array<[number, number, number, number]> = [
      [-14, -22, 4.5, 14],
      [-7.5, -28, 3.4, 17],
      [-1.5, -34, 5.2, 22],
      [11, -30, 3.8, 16],
      [18, -24, 4.4, 13],
      [-19, -15, 3.2, 10],
      [21, -18, 3.5, 11],
    ];
    for (const [tx, tz, rad, h] of towers) {
      const body = new THREE.Mesh(new THREE.CylinderGeometry(rad * 0.42, rad * 0.52, h, 10), stoneWallMat);
      body.position.set(tx, h * 0.45 - 5, tz);
      const roof = new THREE.Mesh(new THREE.ConeGeometry(rad * 0.58, rad * 1.15, 10), roofMat);
      roof.position.set(tx, h * 0.95 - 5 + rad * 0.5, tz);
      const finial = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), goldMat);
      finial.position.set(tx, h * 0.95 - 5 + rad * 1.15, tz);
      this.lobbyWorldGroup.add(body, roof, finial);
    }

    // Arched bridge spanning valley
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(30, 1.2, 3.4), stoneWallMat);
    bridge.position.set(2, -3.5, -15);
    this.lobbyWorldGroup.add(bridge);

    // Floating Mana Crystals
    const crystalMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
    this.lobbyCrystalMeshes = [];
    for (const [cx, cy, cz] of [[-8, 6.2, -14], [12, 7.5, -18], [4, 9.2, -26]]) {
      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), crystalMat);
      crystal.position.set(cx, cy, cz);
      this.lobbyWorldGroup.add(crystal);
      this.lobbyCrystalMeshes.push({ mesh: crystal, baseY: cy });
    }

    // Optional Winter Snow Particle Field
    const snowCount = 220;
    const positions = new Float32Array(snowCount * 3);
    for (let i = 0; i < snowCount; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 36;
      positions[i * 3 + 1] = Math.random() * 15;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 28 - 4;
    }
    const snowGeo = new THREE.BufferGeometry();
    snowGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const snowMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.22, transparent: true, opacity: 0.85 });
    this.lobbySnowMesh = new THREE.Points(snowGeo, snowMat);
    this.lobbySnowMesh.visible = false;
    this.lobbyWorldGroup.add(this.lobbySnowMesh);
  }

  private applyLobbyWorldTheme(themeId: LobbyBackgroundId): void {
    if (this.lobbyActiveTheme === themeId) return;
    this.lobbyActiveTheme = themeId;

    const isWinter = themeId === 'winter_city';
    const isNight = themeId === 'fantasy_city_night';
    const skyColor = isWinter ? 0x94b8d8 : isNight ? 0x0f172a : 0x60a5fa;
    const fogColor = isWinter ? 0xdbeafe : isNight ? 0x1e293b : 0xbae6fd;

    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.FogExp2(fogColor, isWinter ? 0.014 : 0.0095);
    this.renderer.setClearColor(skyColor, 1);

    if (this.lobbySkyMat) this.lobbySkyMat.color.setHex(skyColor);
    if (this.lobbyGroundMat) this.lobbyGroundMat.color.setHex(isWinter ? 0x64748b : 0x475569);

    if (this.hemiLight) {
      this.hemiLight.color.setHex(isWinter ? 0xe0f2fe : isNight ? 0x93c5fd : 0xe0f2fe);
      this.hemiLight.groundColor.setHex(isWinter ? 0x64748b : 0x334155);
      this.hemiLight.intensity = isNight ? 1.05 : 1.32;
    }
    if (this.keyLight) {
      this.keyLight.color.setHex(isWinter ? 0xe0f2fe : isNight ? 0xdbeafe : 0xfff7ed);
      this.keyLight.intensity = isNight ? 2.1 : 2.45;
      this.keyLight.position.set(14, 22, 18);
    }
    if (this.rimLight) {
      this.rimLight.color.setHex(isWinter ? 0x7dd3fc : 0x38bdf8);
      this.rimLight.intensity = isNight ? 1.18 : 0.98;
    }
    this.lobbyHeroRig?.chibiMaterials?.setRimLight(
      isNight ? 0x7dd3fc : 0xcbeafe,
      isNight ? 0.62 : 0.46
    );
  }

  private createBoardLabelMesh(label: string, accentCss = '#cbd5e1'): THREE.Mesh {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, 64, 64);
    ctx.strokeStyle = '#334155';
    ctx.lineWidth = 4;
    ctx.strokeRect(4, 4, 56, 56);
    ctx.fillStyle = accentCss;
    ctx.font = 'bold 34px Outfit, system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 32, 34);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const mesh = new THREE.Mesh(
      new THREE.PlaneGeometry(0.95, 0.95),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  }

  private getProceduralArenaTextures(): {
    stoneFloor: THREE.CanvasTexture;
    chessTile: THREE.CanvasTexture;
    cloudShadow: THREE.CanvasTexture;
  } {
    const maxAniso = Math.min(8, this.renderer.capabilities.getMaxAnisotropy() || 1);

    if (!this.stoneFloorTex) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(0, 0, 256, 256);

      // Flagstone masonry grid + weathered highlights
      for (let row = 0; row < 4; row++) {
        for (let col = 0; col < 4; col++) {
          const offset = (row % 2) * 32;
          const x = (col * 64 + offset) % 256;
          const y = row * 64;
          const shade = 190 + ((row * 17 + col * 31) % 34);
          ctx.fillStyle = `rgb(${shade}, ${shade + 4}, ${Math.min(255, shade + 12)})`;
          ctx.fillRect(x + 2, y + 2, 60, 60);
          ctx.strokeStyle = 'rgba(71, 85, 105, 0.35)';
          ctx.lineWidth = 2;
          ctx.strokeRect(x + 1, y + 1, 62, 62);
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.25)';
          ctx.lineWidth = 1;
          ctx.strokeRect(x + 4, y + 4, 56, 56);
        }
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(18, 18);
      tex.anisotropy = maxAniso;
      this.stoneFloorTex = tex;
    }

    if (!this.chessTileTex) {
      const c = document.createElement('canvas');
      c.width = 128;
      c.height = 128;
      const ctx = c.getContext('2d')!;
      ctx.fillStyle = '#f1f5f9';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 4;
      ctx.strokeRect(5, 5, 118, 118);
      ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
      ctx.lineWidth = 2;
      ctx.strokeRect(14, 14, 100, 100);
      // Corner filigree diamonds
      ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
      for (const [dx, dy] of [[14, 14], [114, 14], [14, 114], [114, 114]]) {
        ctx.beginPath();
        ctx.arc(dx, dy, 3.5, 0, Math.PI * 2);
        ctx.fill();
      }
      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.anisotropy = maxAniso;
      this.chessTileTex = tex;
    }

    if (!this.cloudShadowTex) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      ctx.clearRect(0, 0, 256, 256);

      const blobs: Array<[number, number, number, number]> = [
        [56, 62, 54, 0.56],
        [96, 56, 46, 0.48],
        [72, 92, 42, 0.42],
        [188, 138, 58, 0.58],
        [220, 162, 44, 0.45],
        [162, 162, 42, 0.42],
        [92, 206, 48, 0.5],
        [128, 212, 40, 0.4],
      ];
      for (const [bx, by, br, alpha] of blobs) {
        const g = ctx.createRadialGradient(bx, by, br * 0.18, bx, by, br);
        g.addColorStop(0, `rgba(12, 24, 58, ${alpha})`);
        g.addColorStop(0.6, `rgba(15, 29, 68, ${alpha * 0.62})`);
        g.addColorStop(1, 'rgba(15, 29, 68, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(2.0, 1.5);
      this.cloudShadowTex = tex;
    }

    return {
      stoneFloor: this.stoneFloorTex,
      chessTile: this.chessTileTex,
      cloudShadow: this.cloudShadowTex,
    };
  }

  private ensureArenaAtmosphereBuilt(): void {
    if (this.arenaAtmosphereBuilt) return;
    this.arenaAtmosphereBuilt = true;

    const { cloudShadow } = this.getProceduralArenaTextures();

    // 1. Sky Dome
    const skyMat = new THREE.MeshBasicMaterial({ color: 0x7cc4fa, side: THREE.BackSide });
    this.arenaSkyMat = skyMat;
    const skyDome = new THREE.Mesh(new THREE.SphereGeometry(145, 24, 16), skyMat);
    this.arenaAtmosphereGroup.add(skyDome);

    // 2. Daytime Sun Disc & Corona Halo (positioned cleanly in upper-right sky vista)
    const sunGrp = new THREE.Group();
    sunGrp.position.set(17.5, 1.8, -37);
    const sunCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 24),
      new THREE.MeshBasicMaterial({ color: 0xfef08a, side: THREE.DoubleSide })
    );
    const sunHalo = new THREE.Mesh(
      new THREE.RingGeometry(2.7, 5.4, 28),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.48,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    sunGrp.add(sunCore, sunHalo);
    sunGrp.lookAt(0, 12, 20);
    this.sunGroup = sunGrp;
    this.arenaAtmosphereGroup.add(sunGrp);

    // 3. Nighttime Glowing Moon & Lunar Halo (positioned cleanly in upper-left sky vista)
    const moonGrp = new THREE.Group();
    moonGrp.position.set(-16.5, 1.8, -37);
    const moonCore = new THREE.Mesh(
      new THREE.CircleGeometry(2.6, 28),
      new THREE.MeshBasicMaterial({ color: 0xf8fafc, side: THREE.DoubleSide })
    );
    const moonHalo = new THREE.Mesh(
      new THREE.RingGeometry(2.8, 5.8, 32),
      new THREE.MeshBasicMaterial({
        color: 0x93c5fd,
        transparent: true,
        opacity: 0.38,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    moonGrp.add(moonCore, moonHalo);
    moonGrp.lookAt(0, 12, 20);
    this.moonGroup = moonGrp;
    this.arenaAtmosphereGroup.add(moonGrp);

    // 4. Nighttime Twinkling Starfield (sky horizon band visible above the courtyard rim)
    const starCount = 300;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const spreadX = (Math.random() - 0.5) * 110;
      const spreadY = -5.5 + Math.random() * 14.0;
      const spreadZ = -32 - Math.random() * 34;
      starPos[i * 3] = spreadX;
      starPos[i * 3 + 1] = spreadY;
      starPos[i * 3 + 2] = spreadZ;
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const starMat = new THREE.PointsMaterial({
      color: 0xf8fafc,
      size: 0.58,
      transparent: true,
      opacity: 0.94,
      depthWrite: false,
    });
    this.starFieldMesh = new THREE.Points(starGeo, starMat);
    this.arenaAtmosphereGroup.add(this.starFieldMesh);

    // 5. Daytime Stylized 3D Clouds Drifting in Upper Sky Vista
    const cloudMat = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: this.toonGradientMap });
    const puffGeo = new THREE.IcosahedronGeometry(1.1, 1);
    this.cloudClusters = [];
    for (let i = 0; i < 8; i++) {
      const grp = new THREE.Group();
      const puffSpecs: Array<[number, number, number, number]> = [
        [0, 0, 0, 1.3],
        [-1.3, -0.25, 0.2, 0.95],
        [1.35, -0.2, -0.15, 1.0],
        [0.45, 0.45, 0.3, 0.85],
      ];
      for (const [px, py, pz, sc] of puffSpecs) {
        const puff = new THREE.Mesh(puffGeo, cloudMat);
        puff.position.set(px, py, pz);
        puff.scale.set(sc * 1.25, sc * 0.78, sc);
        grp.add(puff);
      }
      const x = -38 + i * 11.0;
      const y = 1.2 + (i % 3) * 1.3;
      const z = -26 - (i % 3) * 4.5;
      grp.position.set(x, y, z);
      grp.scale.setScalar(1.05 + (i % 2) * 0.25);
      this.arenaAtmosphereGroup.add(grp);
      this.cloudClusters.push({ grp, speed: 1.5 + (i % 3) * 0.45, baseY: y, phase: i * 1.1 });
    }

    // 6. Daytime Scrolling Cloud Shadow Overlay Plane (y = 0.020 above board tile top y = 0.0)
    const cloudShadowPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 38),
      new THREE.MeshBasicMaterial({
        map: cloudShadow,
        transparent: true,
        opacity: 0.95,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    cloudShadowPlane.rotation.x = -Math.PI / 2;
    cloudShadowPlane.position.y = 0.02;
    this.cloudShadowMesh = cloudShadowPlane;
    this.arenaAtmosphereGroup.add(cloudShadowPlane);

    // 7. Nighttime Wind Gust Ribbons Sweeping Across Battlefield
    this.windRibbons = [];
    for (let i = 0; i < 10; i++) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-5.2, 0, 0.25),
        new THREE.Vector3(-1.8, 0.34, -0.35),
        new THREE.Vector3(1.8, -0.18, 0.4),
        new THREE.Vector3(5.2, 0.14, -0.15),
      ]);
      const geo = new THREE.TubeGeometry(curve, 18, 0.068, 5, false);
      const mat = new THREE.MeshBasicMaterial({
        color: 0xcffafe,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const baseY = 1.4 + (i % 4) * 1.35;
      const baseZ = -11 + i * 2.2;
      mesh.position.set(-34 + i * 7.0, baseY, baseZ);
      this.arenaAtmosphereGroup.add(mesh);
      this.windRibbons.push({
        mesh,
        mat,
        speed: 11.0 + (i % 3) * 2.8,
        baseY,
        baseZ,
        phase: i * 0.9,
      });
    }

    // 8. Nighttime Glowing Fireflies Around Courtyard & Trees
    const ffCount = 48;
    const ffPos = new Float32Array(ffCount * 3);
    for (let i = 0; i < ffCount; i++) {
      const angle = (i / ffCount) * Math.PI * 2;
      const rx = 18 + (i % 5) * 2.2;
      const rz = 9 + (i % 4) * 2.0;
      ffPos[i * 3] = Math.cos(angle) * rx;
      ffPos[i * 3 + 1] = 0.7 + (i % 5) * 0.55;
      ffPos[i * 3 + 2] = Math.sin(angle) * rz - 1.5;
    }
    this.fireflyBasePos = new Float32Array(ffPos);
    const ffGeo = new THREE.BufferGeometry();
    ffGeo.setAttribute('position', new THREE.BufferAttribute(ffPos, 3));
    const ffMat = new THREE.PointsMaterial({
      color: 0xfde68a,
      size: 0.42,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
    });
    this.fireflyMesh = new THREE.Points(ffGeo, ffMat);
    this.arenaAtmosphereGroup.add(this.fireflyMesh);
  }

  private applyArenaAtmosphere(): void {
    const isNight = this.arenaTimeOfDay === 'NIGHT';
    const theme = this.currentMap.theme;

    const daySky =
      theme === 'SANCTUARY'
        ? 0x7dd3fc
        : theme === 'SAKURA'
          ? 0x93c5fd
          : theme === 'ECLIPSE'
            ? 0x6495c9
            : 0x7cc4fa;
    const dayFog = theme === 'ECLIPSE' ? 0xcbd5e1 : 0xcbeafe;

    const nightSky =
      theme === 'ECLIPSE'
        ? 0x130d24
        : theme === 'SAKURA'
          ? 0x141534
          : 0x0b152c;
    const nightFog = theme === 'ECLIPSE' ? 0x1d1233 : 0x101c3a;

    const bgHex = isNight ? nightSky : daySky;
    const fogHex = isNight ? nightFog : dayFog;

    this.scene.background = new THREE.Color(bgHex);
    this.scene.fog = new THREE.FogExp2(fogHex, isNight ? 0.0085 : 0.0042);
    this.renderer.setClearColor(bgHex, 1);

    if (this.arenaSkyMat) this.arenaSkyMat.color.setHex(bgHex);
    if (this.sunGroup) this.sunGroup.visible = !isNight;
    if (this.moonGroup) this.moonGroup.visible = isNight;
    if (this.starFieldMesh) this.starFieldMesh.visible = isNight;
    if (this.cloudShadowMesh) this.cloudShadowMesh.visible = !isNight;
    if (this.fireflyMesh) this.fireflyMesh.visible = isNight;

    for (const c of this.cloudClusters) {
      c.grp.visible = !isNight;
    }
    for (const w of this.windRibbons) {
      w.mesh.visible = isNight;
    }

    for (const flame of this.lanternFlames) {
      flame.mat.color.setHex(isNight ? 0xfbbf24 : 0x94a3b8);
      flame.mesh.scale.setScalar(isNight ? 1.15 : 0.72);
    }

    if (this.hemiLight) {
      this.hemiLight.color.setHex(isNight ? 0x93c5fd : 0xe0f2fe);
      this.hemiLight.groundColor.setHex(isNight ? 0x26354d : 0x64748b);
      this.hemiLight.intensity = isNight ? 1.06 : 1.62;
    }
    if (this.keyLight) {
      this.keyLight.color.setHex(isNight ? 0xdbeafe : 0xfff3c4);
      this.keyLight.intensity = isNight ? 1.98 : 3.2;
      if (isNight) {
        this.keyLight.position.set(-22, 30, -16);
      } else {
        this.keyLight.position.set(22, 32, 18);
      }
    }
    if (this.rimLight) {
      this.rimLight.color.setHex(isNight ? 0x38bdf8 : 0xbae6fd);
      this.rimLight.intensity = isNight ? 1.15 : 0.94;
    }
    const rimHex = isNight ? 0x7dd3fc : 0xe0f2fe;
    const rimStr = isNight ? 0.66 : 0.48;
    for (const [, rig] of this.heroRigs) {
      rig.chibiMaterials?.setRimLight(rimHex, rimStr);
    }
  }

  private updateArenaAtmosphere(dtSec: number): void {
    const isNight = this.arenaTimeOfDay === 'NIGHT';

    if (!isNight) {
      if (this.cloudShadowTex) {
        this.cloudShadowTex.offset.x = (this.cloudShadowTex.offset.x + dtSec * 0.032) % 1;
        this.cloudShadowTex.offset.y = (this.cloudShadowTex.offset.y + dtSec * 0.012) % 1;
      }
      for (const c of this.cloudClusters) {
        c.grp.position.x += c.speed * dtSec;
        if (c.grp.position.x > 48) c.grp.position.x = -48;
        c.grp.position.y = c.baseY + Math.sin(this.animTime * 0.55 + c.phase) * 0.35;
      }
      if (this.sunGroup) {
        this.sunGroup.scale.setScalar(1 + Math.sin(this.animTime * 1.4) * 0.03);
      }
    } else {
      if (this.moonGroup) {
        this.moonGroup.scale.setScalar(1 + Math.sin(this.animTime * 1.1) * 0.025);
      }
      for (const w of this.windRibbons) {
        w.mesh.position.x += w.speed * dtSec;
        if (w.mesh.position.x > 36) w.mesh.position.x = -36;
        w.mesh.position.y = w.baseY + Math.sin(this.animTime * 2.2 + w.phase) * 0.35;
        w.mesh.position.z = w.baseZ + Math.cos(this.animTime * 1.7 + w.phase) * 0.6;
        w.mat.opacity = 0.18 + Math.max(0, Math.sin(this.animTime * 2.5 + w.phase)) * 0.28;
      }
      if (this.fireflyMesh && this.fireflyBasePos) {
        const pos = this.fireflyMesh.geometry.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < pos.count; i++) {
          const bx = this.fireflyBasePos[i * 3];
          const by = this.fireflyBasePos[i * 3 + 1];
          const bz = this.fireflyBasePos[i * 3 + 2];
          pos.setXYZ(
            i,
            bx + Math.sin(this.animTime * 1.3 + i) * 0.9,
            by + Math.sin(this.animTime * 2.1 + i * 0.7) * 0.45,
            bz + Math.cos(this.animTime * 1.4 + i) * 0.9
          );
        }
        pos.needsUpdate = true;
      }
    }

    // Wind sway on trees & banners (subtle breeze in Day, stronger wind gusts in Night)
    const windSpeed = isNight ? 2.6 : 1.1;
    const windScale = isNight ? 1.75 : 0.65;
    for (const node of this.windSwayNodes) {
      node.obj.rotation.z =
        node.baseRotZ + Math.sin(this.animTime * windSpeed + node.phase) * node.amp * windScale;
      node.obj.rotation.x =
        node.baseRotX + Math.cos(this.animTime * (windSpeed * 0.82) + node.phase) * node.amp * 0.55 * windScale;
    }
  }

  private clearArenaStaticGroup(): void {
    while (this.arenaStaticGroup.children.length > 0) {
      const child = this.arenaStaticGroup.children[0];
      this.arenaStaticGroup.remove(child);
      child.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh || (obj as THREE.Line).isLine) {
          const mesh = obj as THREE.Mesh;
          mesh.geometry?.dispose();
          const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
          for (const m of mats) {
            if (!m) continue;
            // Keep shared cached procedural textures alive across map rebuilds
            m.dispose();
          }
        }
      });
    }
    this.tileHitMeshes.length = 0;
    this.tileHighlightOverlays.length = 0;
    this.runeCrystals.length = 0;
    this.windSwayNodes.length = 0;
    this.lanternFlames.length = 0;
  }

  private buildArenaEnvironment(map: MapDefinition): void {
    this.clearArenaStaticGroup();
    const { stoneFloor, chessTile } = this.getProceduralArenaTextures();

    const theme = map.theme;
    const palette =
      theme === 'SANCTUARY'
        ? {
            plaza: 0x8b7e66,
            plinth: 0x786c58,
            frame: 0x574c3e,
            trim: 0xfbbf24,
            blueA: 0x2563eb,
            blueB: 0x1d4ed8,
            redA: 0xc2410c,
            redB: 0x9a3412,
            midA: 0xb5a68c,
            midB: 0x9f9075,
            stone: 0xd6d3d1,
            crystal: 0xfacc15,
            crystalEmissive: 0xd97706,
            banner: 0xf59e0b,
            foliageA: 0x65a30d,
            foliageB: 0x84cc16,
            water: 0x38bdf8,
          }
        : theme === 'ECLIPSE'
          ? {
              plaza: 0x2a2538,
              plinth: 0x221d2e,
              frame: 0x191523,
              trim: 0xf97316,
              blueA: 0x1e40af,
              blueB: 0x172554,
              redA: 0x991b1b,
              redB: 0x7f1d1d,
              midA: 0x4b445e,
              midB: 0x3b344b,
              stone: 0x64748b,
              crystal: 0xfb923c,
              crystalEmissive: 0xea580c,
              banner: 0xea580c,
              foliageA: 0x7c2d12,
              foliageB: 0x9a3412,
              water: 0xf97316,
            }
          : theme === 'SAKURA'
            ? {
                plaza: 0x4e6659,
                plinth: 0x3f544a,
                frame: 0x334155,
                trim: 0xf472b6,
                blueA: 0x2563eb,
                blueB: 0x1e40af,
                redA: 0xbe123c,
                redB: 0x9f1239,
                midA: 0x789284,
                midB: 0x647e70,
                stone: 0xe2e8f0,
                crystal: 0xf472b6,
                crystalEmissive: 0xdb2777,
                banner: 0xf43f5e,
                foliageA: 0xf9a8d4,
                foliageB: 0xf472b6,
                water: 0x67e8f9,
              }
            : {
                plaza: 0x475569,
                plinth: 0x334155,
                frame: 0x1e293b,
                trim: 0x38bdf8,
                blueA: 0x1d4ed8,
                blueB: 0x1e3a8a,
                redA: 0x9f1239,
                redB: 0x881337,
                midA: 0x64748b,
                midB: 0x526277,
                stone: 0x94a3b8,
                crystal: 0x38bdf8,
                crystalEmissive: 0x0284c7,
                banner: 0x0ea5e9,
                foliageA: 0x15803d,
                foliageB: 0x16a34a,
                water: 0x38bdf8,
              };

    // 1. Textured Flagstone Floating Courtyard Island (leaves open sky vista beyond z = -19)
    const plaza = new THREE.Mesh(
      new THREE.PlaneGeometry(58, 38),
      new THREE.MeshStandardMaterial({
        map: stoneFloor,
        color: palette.plaza,
        roughness: 0.84,
        metalness: 0.08,
      })
    );
    plaza.rotation.x = -Math.PI / 2;
    plaza.position.y = -0.48;
    plaza.receiveShadow = true;
    this.arenaStaticGroup.add(plaza);
    this.arenaFloorMesh = plaza;

    const islandRim = new THREE.Mesh(
      new THREE.BoxGeometry(58.8, 1.3, 38.8),
      new THREE.MeshStandardMaterial({
        color: palette.frame,
        roughness: 0.75,
        metalness: 0.16,
      })
    );
    islandRim.position.y = -1.16;
    this.arenaStaticGroup.add(islandRim);

    const boardW = BOARD_COLS * TILE_SIZE;
    const boardD = BOARD_ROWS * TILE_SIZE;

    // 2. Stepped Marble Dais & Beveled Chessboard Stone Frame
    const plinth = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 4.4, 0.28, boardD + 4.4),
      new THREE.MeshStandardMaterial({ map: stoneFloor, color: palette.plinth, roughness: 0.78, metalness: 0.14 })
    );
    plinth.position.y = -0.34;
    plinth.receiveShadow = true;
    this.arenaStaticGroup.add(plinth);

    const frameMesh = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 2.3, 0.24, boardD + 2.3),
      new THREE.MeshStandardMaterial({ color: palette.frame, roughness: 0.62, metalness: 0.22 })
    );
    frameMesh.position.y = -0.14;
    frameMesh.receiveShadow = true;
    this.arenaStaticGroup.add(frameMesh);

    const trimGlow = new THREE.Mesh(
      new THREE.BoxGeometry(boardW + 2.48, 0.06, boardD + 2.48),
      new THREE.MeshBasicMaterial({ color: palette.trim, transparent: true, opacity: 0.55 })
    );
    trimGlow.position.y = -0.22;
    this.arenaStaticGroup.add(trimGlow);

    // 3. 4x10 Chessboard Tiles (Rows A-D, Cols 1-10) — top surface cleanly at y = 0.0
    const tileGeo = new THREE.BoxGeometry(TILE_SIZE * 0.94, 0.08, TILE_SIZE * 0.94);
    const borderGeo = new THREE.EdgesGeometry(tileGeo);
    const overlayGeo = new THREE.PlaneGeometry(TILE_SIZE * 0.88, TILE_SIZE * 0.88);

    const blueMatA = new THREE.MeshStandardMaterial({ map: chessTile, color: palette.blueA, roughness: 0.56, metalness: 0.15 });
    const blueMatB = new THREE.MeshStandardMaterial({ map: chessTile, color: palette.blueB, roughness: 0.56, metalness: 0.15 });
    const redMatA = new THREE.MeshStandardMaterial({ map: chessTile, color: palette.redA, roughness: 0.56, metalness: 0.15 });
    const redMatB = new THREE.MeshStandardMaterial({ map: chessTile, color: palette.redB, roughness: 0.56, metalness: 0.15 });
    const midMatA = new THREE.MeshStandardMaterial({ map: chessTile, color: palette.midA, roughness: 0.64, metalness: 0.12 });
    const midMatB = new THREE.MeshStandardMaterial({ map: chessTile, color: palette.midB, roughness: 0.64, metalness: 0.12 });

    const blueEdge = new THREE.LineBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.85 });
    const redEdge = new THREE.LineBasicMaterial({ color: 0xfda4af, transparent: true, opacity: 0.85 });
    const midEdge = new THREE.LineBasicMaterial({ color: 0xcbd5e1, transparent: true, opacity: 0.55 });

    for (let r = 0; r < BOARD_ROWS; r++) {
      this.tileHighlightOverlays[r] = [];
      for (let c = 0; c < BOARD_COLS; c++) {
        const w = gridToWorld(r, c);
        const checker = (r + c) % 2 === 0;
        const isBlue = c <= 2; // Columns 1-3 (Team A)
        const isRed = c >= 7;  // Columns 8-10 (Team B)

        const mat = isBlue
          ? checker ? blueMatA : blueMatB
          : isRed
            ? checker ? redMatA : redMatB
            : checker ? midMatA : midMatB;

        const tileMesh = new THREE.Mesh(tileGeo, mat);
        tileMesh.position.set(w.x, -0.04, w.z);
        tileMesh.receiveShadow = true;
        tileMesh.userData = { gridRow: r, gridCol: c };
        this.arenaStaticGroup.add(tileMesh);
        this.tileHitMeshes.push(tileMesh);

        const edge = new THREE.LineSegments(borderGeo, isBlue ? blueEdge : isRed ? redEdge : midEdge);
        edge.position.set(w.x, -0.036, w.z);
        this.arenaStaticGroup.add(edge);

        const ovMat = new THREE.MeshBasicMaterial({
          color: 0x38bdf8,
          transparent: true,
          opacity: 0.36,
          side: THREE.DoubleSide,
          depthWrite: false,
        });
        const ovMesh = new THREE.Mesh(overlayGeo, ovMat);
        ovMesh.rotation.x = -Math.PI / 2;
        ovMesh.position.set(w.x, 0.048, w.z);
        ovMesh.visible = false;
        this.arenaStaticGroup.add(ovMesh);
        this.tileHighlightOverlays[r][c] = { mesh: ovMesh, mat: ovMat };
      }
    }

    // 4. Board Row (A, B, C, D) & Column (1..10) Coordinates
    for (let r = 0; r < BOARD_ROWS; r++) {
      const w = gridToWorld(r, 0);
      const lbl = this.createBoardLabelMesh(ROW_LABELS[r], '#cbd5e1');
      lbl.position.set(w.x - TILE_SIZE * 0.66, 0.024, w.z);
      this.arenaStaticGroup.add(lbl);
    }
    for (let c = 0; c < BOARD_COLS; c++) {
      const w = gridToWorld(0, c);
      const accent = c <= 2 ? '#7dd3fc' : c >= 7 ? '#fda4af' : '#e2e8f0';
      const lbl = this.createBoardLabelMesh(String(c + 1), accent);
      lbl.position.set(w.x, 0.024, w.z - TILE_SIZE * 0.66);
      this.arenaStaticGroup.add(lbl);
    }

    // 5. Upgraded Tactical Rune Pillar Obstacles on the 4x10 Board
    const blockBaseMat = new THREE.MeshStandardMaterial({ color: palette.frame, roughness: 0.62, metalness: 0.22 });
    const blockStoneMat = new THREE.MeshStandardMaterial({ color: palette.stone, roughness: 0.55, metalness: 0.14 });
    const blockCrystalMat = new THREE.MeshStandardMaterial({
      color: palette.crystal,
      emissive: palette.crystalEmissive,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    });
    const runeRingMat = new THREE.MeshBasicMaterial({ color: palette.trim, transparent: true, opacity: 0.8, side: THREE.DoubleSide });

    for (const obs of map.obstacles) {
      const w = gridToWorld(obs.row, obs.col);
      const grp = new THREE.Group();
      grp.position.set(w.x, 0, w.z);

      const base = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.68, 0.28, TILE_SIZE * 0.68), blockBaseMat);
      base.position.y = 0.14;
      base.castShadow = true;
      base.receiveShadow = true;
      grp.add(base);

      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(TILE_SIZE * 0.22, TILE_SIZE * 0.28, 1.05, 8), blockStoneMat);
      shaft.position.y = 0.78;
      shaft.castShadow = true;
      shaft.receiveShadow = true;
      grp.add(shaft);

      const cap = new THREE.Mesh(new THREE.BoxGeometry(TILE_SIZE * 0.54, 0.18, TILE_SIZE * 0.54), blockBaseMat);
      cap.position.y = 1.34;
      grp.add(cap);

      const runeRing = new THREE.Mesh(new THREE.TorusGeometry(0.44, 0.04, 6, 18), runeRingMat);
      runeRing.rotation.x = Math.PI / 2;
      runeRing.position.y = 1.62;
      grp.add(runeRing);

      const crystal = new THREE.Mesh(new THREE.OctahedronGeometry(0.32, 0), blockCrystalMat);
      crystal.position.y = 1.78;
      grp.add(crystal);
      this.runeCrystals.push({ mesh: crystal, baseY: 1.78 });

      this.arenaStaticGroup.add(grp);
    }

    // 6. Theme-Specific Grand Centerpiece Landmark & Courtyard Architecture (z = -12.5 .. -16)
    const archMat = new THREE.MeshStandardMaterial({ color: palette.stone, roughness: 0.68, metalness: 0.12 });
    const trimMat = new THREE.MeshStandardMaterial({ color: palette.trim, roughness: 0.38, metalness: 0.42 });
    const waterMat = new THREE.MeshBasicMaterial({ color: palette.water, transparent: true, opacity: 0.75 });

    if (theme === 'SAKURA') {
      // Vermilion Torii Gate & Tranquil Garden Pond
      const pond = new THREE.Mesh(new THREE.CircleGeometry(4.4, 28), waterMat);
      pond.rotation.x = -Math.PI / 2;
      pond.position.set(0, -0.42, -13.2);
      const pondRim = new THREE.Mesh(new THREE.TorusGeometry(4.45, 0.28, 8, 28), archMat);
      pondRim.rotation.x = Math.PI / 2;
      pondRim.position.set(0, -0.4, -13.2);
      this.arenaStaticGroup.add(pond, pondRim);

      const toriiMat = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.52 });
      for (const tx of [-2.4, 2.4]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 5.2, 10), toriiMat);
        post.position.set(tx, 2.1, -13.2);
        post.castShadow = true;
        this.arenaStaticGroup.add(post);
      }
      const kasagi = new THREE.Mesh(new THREE.BoxGeometry(7.2, 0.42, 0.65), toriiMat);
      kasagi.position.set(0, 4.75, -13.2);
      const nuki = new THREE.Mesh(new THREE.BoxGeometry(6.0, 0.28, 0.42), blockBaseMat);
      nuki.position.set(0, 3.85, -13.2);
      const shrineGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), blockCrystalMat);
      shrineGem.position.set(0, 2.7, -13.2);
      this.runeCrystals.push({ mesh: shrineGem, baseY: 2.7 });
      this.arenaStaticGroup.add(kasagi, nuki, shrineGem);
    } else if (theme === 'ECLIPSE') {
      // Obsidian Eclipse Ring Monolith
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(4.5, 5.2, 0.6, 8), blockBaseMat);
      dais.position.set(0, -0.2, -13.2);
      const monolithRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.36, 10, 28), archMat);
      monolithRing.position.set(0, 3.4, -13.2);
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), blockCrystalMat);
      core.position.set(0, 3.4, -13.2);
      this.runeCrystals.push({ mesh: core, baseY: 3.4 });
      this.arenaStaticGroup.add(dais, monolithRing, core);
    } else if (theme === 'SANCTUARY') {
      // Celestial Solar Astrolabe Temple
      const dais = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 5.4, 0.65, 24), archMat);
      dais.position.set(0, -0.18, -13.2);
      const outerHalo = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.16, 8, 28), trimMat);
      outerHalo.position.set(0, 3.3, -13.2);
      outerHalo.rotation.y = 0.4;
      const sunGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.85, 0), blockCrystalMat);
      sunGem.position.set(0, 3.3, -13.2);
      this.runeCrystals.push({ mesh: sunGem, baseY: 3.3 });
      this.arenaStaticGroup.add(dais, outerHalo, sunGem);
    } else {
      // Citadel Royal Marble Fountain
      const basin = new THREE.Mesh(new THREE.CylinderGeometry(4.4, 5.0, 0.68, 24), archMat);
      basin.position.set(0, -0.16, -13.2);
      const water = new THREE.Mesh(new THREE.CircleGeometry(3.9, 24), waterMat);
      water.rotation.x = -Math.PI / 2;
      water.position.set(0, 0.21, -13.2);
      const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.85, 3.4, 10), archMat);
      spire.position.set(0, 1.5, -13.2);
      const spireGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.7, 0), blockCrystalMat);
      spireGem.position.set(0, 3.9, -13.2);
      this.runeCrystals.push({ mesh: spireGem, baseY: 3.9 });
      this.arenaStaticGroup.add(basin, water, spire, spireGem);
    }

    // 7. Colonnade Pillars + Wind-Fluttering Banners & Corner Stone Lanterns
    const bannerMat = new THREE.MeshStandardMaterial({
      color: palette.banner,
      roughness: 0.65,
      side: THREE.DoubleSide,
    });
    for (const [idx, px] of [-16.0, -9.5, 9.5, 16.0].entries()) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.56, 5.5, 8), archMat);
      col.position.set(px, 2.25, -12.6);
      col.castShadow = true;
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.35, 1.4), blockBaseMat);
      cap.position.set(px, 5.1, -12.6);

      const bannerPivot = new THREE.Group();
      bannerPivot.position.set(px, 4.3, -11.98);
      const bannerMesh = new THREE.Mesh(new THREE.BoxGeometry(0.82, 2.2, 0.08), bannerMat);
      bannerMesh.position.y = -1.1;
      bannerPivot.add(bannerMesh);
      this.windSwayNodes.push({
        obj: bannerPivot,
        baseRotZ: 0,
        baseRotX: 0.05,
        phase: idx * 1.1,
        amp: 0.06,
      });

      this.arenaStaticGroup.add(col, cap, bannerPivot);
    }

    // 4 Corner Stone Lanterns around the 4x10 Dais (glow warm amber at Night!)
    const lanternPositions: Array<[number, number]> = [
      [-19.8, -8.8],
      [19.8, -8.8],
      [-19.8, 8.8],
      [19.8, 8.8],
    ];
    for (const [lx, lz] of lanternPositions) {
      const lGrp = new THREE.Group();
      lGrp.position.set(lx, -0.48, lz);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 2.2, 6), archMat);
      post.position.y = 1.1;
      const flameMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
      const flame = new THREE.Mesh(new THREE.OctahedronGeometry(0.38, 0), flameMat);
      flame.position.y = 2.48;
      const roof = new THREE.Mesh(new THREE.ConeGeometry(0.72, 0.55, 6), blockBaseMat);
      roof.position.y = 3.0;
      lGrp.add(post, flame, roof);
      this.lanternFlames.push({ mesh: flame, mat: flameMat });
      this.arenaStaticGroup.add(lGrp);
    }

    // 8. Multi-Layered Courtyard Trees with Wind-Animated Canopies
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x451a03, roughness: 0.9 });
    const leafMatA = new THREE.MeshToonMaterial({ color: palette.foliageA, gradientMap: this.toonGradientMap });
    const leafMatB = new THREE.MeshToonMaterial({ color: palette.foliageB, gradientMap: this.toonGradientMap });
    const trees: Array<[number, number, number]> = [
      [-22.5, -8.5, 1.15],
      [-23.5, 0.2, 1.25],
      [-22.0, 8.4, 1.08],
      [22.5, -8.5, 1.15],
      [23.5, 0.2, 1.25],
      [22.0, 8.4, 1.08],
      [-13.5, -17.0, 1.32],
      [13.5, -17.0, 1.32],
    ];
    trees.forEach(([tx, tz, sc], idx) => {
      const treeGrp = new THREE.Group();
      treeGrp.position.set(tx, -0.48, tz);
      treeGrp.scale.setScalar(sc);

      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.36, 2.1, 7), trunkMat);
      trunk.position.y = 1.05;
      trunk.castShadow = true;
      treeGrp.add(trunk);

      const canopyPivot = new THREE.Group();
      canopyPivot.position.y = 2.1;
      if (theme === 'SAKURA') {
        const puffA = new THREE.Mesh(new THREE.IcosahedronGeometry(1.45, 1), leafMatA);
        puffA.position.set(0, 0.75, 0);
        puffA.scale.set(1.2, 0.82, 1.15);
        const puffB = new THREE.Mesh(new THREE.IcosahedronGeometry(1.05, 1), leafMatB);
        puffB.position.set(0.65, 1.15, 0.35);
        canopyPivot.add(puffA, puffB);
      } else {
        const tier1 = new THREE.Mesh(new THREE.ConeGeometry(1.45, 2.1, 7), leafMatA);
        tier1.position.y = 0.9;
        tier1.castShadow = true;
        const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.05, 1.75, 7), leafMatB);
        tier2.position.y = 1.95;
        tier2.castShadow = true;
        canopyPivot.add(tier1, tier2);
      }
      treeGrp.add(canopyPivot);
      this.windSwayNodes.push({
        obj: canopyPivot,
        baseRotZ: 0,
        baseRotX: 0,
        phase: idx * 0.85,
        amp: 0.045,
      });
      this.arenaStaticGroup.add(treeGrp);
    });
  }

  private createToonGradient(): THREE.DataTexture {
    const colors = new Uint8Array([92, 92, 92, 255, 185, 185, 185, 255, 255, 255, 255, 255]);
    const tex = new THREE.DataTexture(colors, 3, 1, THREE.RGBAFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.needsUpdate = true;
    return tex;
  }

  private createContactShadowTexture(): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 58);
    g.addColorStop(0, 'rgba(4, 8, 22, 0.72)');
    g.addColorStop(0.42, 'rgba(6, 12, 28, 0.44)');
    g.addColorStop(0.78, 'rgba(6, 12, 28, 0.12)');
    g.addColorStop(1, 'rgba(6, 12, 28, 0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private getHeroIndicatorTextures(): {
    teamA: THREE.CanvasTexture;
    teamB: THREE.CanvasTexture;
    active: THREE.CanvasTexture;
    lock: THREE.CanvasTexture;
  } {
    const makeTeamRingTex = (rgb: string, brightHex: string): THREE.CanvasTexture => {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      const cx = 128;
      const cy = 128;

      const glow = ctx.createRadialGradient(cx, cy, 74, cx, cy, 114);
      glow.addColorStop(0, `rgba(${rgb}, 0)`);
      glow.addColorStop(0.48, `rgba(${rgb}, 0.24)`);
      glow.addColorStop(0.74, `rgba(${rgb}, 0.72)`);
      glow.addColorStop(0.92, `rgba(${rgb}, 0.14)`);
      glow.addColorStop(1, `rgba(${rgb}, 0)`);
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(cx, cy, 114, 0, Math.PI * 2);
      ctx.fill();

      // Crisp main tactical circle
      ctx.strokeStyle = brightHex;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 94, 0, Math.PI * 2);
      ctx.stroke();

      // Subtle inner hairline
      ctx.strokeStyle = `rgba(${rgb}, 0.45)`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, 78, 0, Math.PI * 2);
      ctx.stroke();

      // Forward-facing directional chevron at bottom (+Z in world when rotated -PI/2 around X)
      ctx.fillStyle = '#ffffff';
      ctx.strokeStyle = brightHex;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(cx, 248);
      ctx.lineTo(cx - 15, 224);
      ctx.lineTo(cx + 15, 224);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      return tex;
    };

    if (!this.teamRingTexA) {
      this.teamRingTexA = makeTeamRingTex('56, 189, 248', '#7dd3fc');
    }
    if (!this.teamRingTexB) {
      this.teamRingTexB = makeTeamRingTex('244, 63, 94', '#fda4af');
    }
    if (!this.activeRingTex) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      const cx = 128;
      const cy = 128;

      const g = ctx.createRadialGradient(cx, cy, 86, cx, cy, 124);
      g.addColorStop(0, 'rgba(253, 224, 71, 0)');
      g.addColorStop(0.55, 'rgba(253, 224, 71, 0.36)');
      g.addColorStop(0.82, 'rgba(254, 249, 195, 0.85)');
      g.addColorStop(1, 'rgba(253, 224, 71, 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(cx, cy, 124, 0, Math.PI * 2);
      ctx.fill();

      // 4 segmented golden arcs + bright ticks
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 7;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const start = i * (Math.PI / 2) + 0.16;
        const end = (i + 1) * (Math.PI / 2) - 0.16;
        ctx.beginPath();
        ctx.arc(cx, cy, 108, start, end);
        ctx.stroke();

        const tickAng = i * (Math.PI / 2);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(tickAng) * 98, cy + Math.sin(tickAng) * 98);
        ctx.lineTo(cx + Math.cos(tickAng) * 120, cy + Math.sin(tickAng) * 120);
        ctx.stroke();
        ctx.strokeStyle = '#fef08a';
        ctx.lineWidth = 7;
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.activeRingTex = tex;
    }
    if (!this.lockRingTex) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 256;
      const ctx = c.getContext('2d')!;
      const cx = 128;
      const cy = 128;

      ctx.strokeStyle = '#fb7185';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(cx, cy, 100, 0, Math.PI * 2);
      ctx.stroke();

      // 4 sharp crimson targeting brackets
      ctx.strokeStyle = '#ffe4e6';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      for (let i = 0; i < 4; i++) {
        const a = i * (Math.PI / 2) + Math.PI / 4;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * 84, cy + Math.sin(a) * 84);
        ctx.lineTo(cx + Math.cos(a) * 116, cy + Math.sin(a) * 116);
        ctx.stroke();
      }

      const tex = new THREE.CanvasTexture(c);
      tex.colorSpace = THREE.SRGBColorSpace;
      this.lockRingTex = tex;
    }

    return {
      teamA: this.teamRingTexA,
      teamB: this.teamRingTexB,
      active: this.activeRingTex,
      lock: this.lockRingTex,
    };
  }

  private getToonMaterial(colorHex: number): THREE.MeshToonMaterial {
    let mat = this.toonMatCache.get(colorHex);
    if (!mat) {
      mat = new THREE.MeshToonMaterial({ color: colorHex, gradientMap: this.toonGradientMap });
      this.toonMatCache.set(colorHex, mat);
    }
    return mat;
  }

  private createAnimeFaceTexture(skinCss: string, eyeCss: string, lash: boolean, cat: boolean): THREE.CanvasTexture {
    const c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    const ctx = c.getContext('2d')!;

    ctx.fillStyle = skinCss;
    ctx.fillRect(0, 0, 128, 128);

    ctx.fillStyle = 'rgba(244, 114, 182, 0.26)';
    ctx.beginPath();
    ctx.ellipse(32, 78, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.ellipse(96, 78, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fill();

    const drawEye = (cx: number) => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(cx, 62, 12, 13, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = eyeCss;
      ctx.beginPath();
      ctx.ellipse(cx, 63, 8.5, 10.5, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#0f172a';
      ctx.beginPath();
      ctx.arc(cx, 64, 4.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(cx - 3.5, 58, 3, 0, Math.PI * 2);
      ctx.arc(cx + 3, 68, 1.5, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = lash ? 4 : 3;
      ctx.beginPath();
      ctx.arc(cx, 60, 13, Math.PI * 1.12, Math.PI * 1.88);
      ctx.stroke();
    };
    drawEye(40);
    drawEye(88);

    ctx.strokeStyle = '#7c2d12';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    if (cat) {
      ctx.arc(59, 89, 5, 0, Math.PI);
      ctx.arc(69, 89, 5, 0, Math.PI);
    } else {
      ctx.arc(64, 88, 6, 0.15 * Math.PI, 0.85 * Math.PI);
    }
    ctx.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  private createHeroRig(hero: CombatHero): HeroVisualRig {
    const def = CHARACTER_DATABASE[hero.templateId];
    const root = new THREE.Group();
    const bodyPivot = new THREE.Group();
    root.add(bodyPivot);

    // Invisible click-target cylinder for reliable 3D selection
    const hitProxy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.75, 2.0, 10),
      new THREE.MeshBasicMaterial({ visible: false })
    );
    hitProxy.position.y = 1.0;
    hitProxy.userData.heroId = hero.id;
    root.add(hitProxy);

    const indicators = this.getHeroIndicatorTextures();
    const isFloatHero =
      hero.templateId === 'char_angela' ||
      hero.templateId === 'char_ayumi' ||
      hero.templateId === 'char_babara' ||
      hero.templateId === 'char_minhy' ||
      hero.templateId === 'char_mico' ||
      hero.templateId === 'char_fishal' ||
      hero.templateId === 'char_anna' ||
      hero.templateId === 'char_dolia';

    const shadowDisc = new THREE.Mesh(
      new THREE.CircleGeometry(isFloatHero ? 0.62 : 0.72, 24),
      new THREE.MeshBasicMaterial({
        map: this.shadowTexture,
        transparent: true,
        opacity: isFloatHero ? 0.72 : 0.94,
        depthWrite: false,
      })
    );
    shadowDisc.rotation.x = -Math.PI / 2;
    shadowDisc.position.y = 0.042;
    root.add(shadowDisc);

    const teamRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.58, 1.58),
      new THREE.MeshBasicMaterial({
        map: hero.teamId === 'TEAM_A' ? indicators.teamA : indicators.teamB,
        transparent: true,
        opacity: 0.9,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    teamRing.rotation.order = 'YXZ';
    teamRing.rotation.x = -Math.PI / 2;
    teamRing.position.y = 0.052;
    root.add(teamRing);

    const activeRing = new THREE.Mesh(
      new THREE.PlaneGeometry(2.08, 2.08),
      new THREE.MeshBasicMaterial({
        map: indicators.active,
        transparent: true,
        opacity: 0.94,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    activeRing.rotation.x = -Math.PI / 2;
    activeRing.position.y = 0.074;
    activeRing.visible = false;
    root.add(activeRing);

    const lockRing = new THREE.Mesh(
      new THREE.PlaneGeometry(1.88, 1.88),
      new THREE.MeshBasicMaterial({
        map: indicators.lock,
        transparent: true,
        opacity: 0.92,
        side: THREE.DoubleSide,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    lockRing.rotation.x = -Math.PI / 2;
    lockRing.position.y = 0.064;
    lockRing.visible = false;
    root.add(lockRing);

    const shieldMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      wireframe: true,
      transparent: true,
      opacity: 0.22,
      depthWrite: false,
    });
    const shieldDome = new THREE.Mesh(new THREE.IcosahedronGeometry(0.96, 1), shieldMat);
    shieldDome.position.y = 1.02;
    shieldDome.visible = false;
    root.add(shieldDome);

    let head: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
    const armL = new THREE.Group();
    const armR = new THREE.Group();
    const legL: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
    const legR: THREE.Mesh = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1));
    let wingL: THREE.Group | undefined;
    let wingR: THREE.Group | undefined;

    let mixer: THREE.AnimationMixer | null = null;
    let idleAction: THREE.AnimationAction | null = null;
    let moveAction: THREE.AnimationAction | null = null;
    let attackAction: THREE.AnimationAction | null = null;
    let chibiActions: Record<ChibiAnimStateName, THREE.AnimationAction> | undefined;
    let chibiMaterials: ChibiMaterialSet | undefined;
    let chibiDispose: (() => void) | undefined;

    const customGltf = this.gltfTemplates.get(hero.templateId);
    const useStylizedChibi = !customGltf && hasStylizedChibiUpgrade(hero.templateId);
    if (customGltf) {
      const customRoot = SkeletonUtils.clone(customGltf.scene);
      const box = new THREE.Box3().setFromObject(customRoot);
      const height = Math.max(0.1, box.max.y - box.min.y);
      const scale = 1.85 / height;
      customRoot.scale.setScalar(scale);
      customRoot.position.y = -box.min.y * scale;
      bodyPivot.add(customRoot);

      if (customGltf.animations.length > 0) {
        mixer = new THREE.AnimationMixer(customRoot);
        const clips = customGltf.animations;
        const idleClip = clips.find((c) => /idle/i.test(c.name)) ?? clips[0];
        const moveClip = clips.find((c) => /run|walk|move/i.test(c.name)) ?? clips[0];
        const atkClip = clips.find((c) => /atk|attack|cast|slash/i.test(c.name)) ?? clips[0];
        idleAction = mixer.clipAction(idleClip);
        moveAction = mixer.clipAction(moveClip);
        attackAction = mixer.clipAction(atkClip);
        idleAction.play();
      }
    } else if (useStylizedChibi) {
      const chibi = buildStylizedChibiHero(hero.templateId);
      chibi.bodyRoot.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          const m = obj as THREE.Mesh;
          const mat = Array.isArray(m.material) ? m.material[0] : m.material;
          if (!mat?.transparent) {
            m.castShadow = true;
            m.receiveShadow = true;
          }
        }
      });
      bodyPivot.add(chibi.bodyRoot);
      head = chibi.headMesh;
      wingL = chibi.joints.wingL;
      wingR = chibi.joints.wingR;
      chibiMaterials = chibi.materials;
      chibiMaterials.setRimLight(
        this.arenaTimeOfDay === 'NIGHT' ? 0x7dd3fc : 0xe0f2fe,
        this.arenaTimeOfDay === 'NIGHT' ? 0.68 : 0.52
      );
      chibiDispose = chibi.dispose;

      mixer = new THREE.AnimationMixer(chibi.bodyRoot);
      const actions = {} as Record<ChibiAnimStateName, THREE.AnimationAction>;
      (Object.keys(chibi.clips) as ChibiAnimStateName[]).forEach((name) => {
        const act = mixer!.clipAction(chibi.clips[name]);
        if (
          name === 'BasicAttack' ||
          name === 'SkillCast' ||
          name === 'SkillAnim' ||
          name === 'HitReaction' ||
          name === 'Defeat'
        ) {
          act.setLoop(THREE.LoopOnce, 1);
          act.clampWhenFinished = true;
        }
        actions[name] = act;
      });
      chibiActions = actions;
      idleAction = actions.Idle;
      moveAction = actions.Walk;
      attackAction = actions.BasicAttack;
      idleAction.play();
    } else {
      const outfitMat = this.getToonMaterial(def.palette.outfitHex);
      const accentMat = this.getToonMaterial(def.palette.primaryHex);
      const hairMat = this.getToonMaterial(def.palette.hairHex);
      const skinMat = new THREE.MeshToonMaterial({ color: def.palette.skinCss, gradientMap: this.toonGradientMap });
      const faceTex = this.createAnimeFaceTexture(
        def.palette.skinCss,
        def.palette.eyeCss,
        def.palette.lash,
        def.palette.cat
      );
      const faceMat = new THREE.MeshToonMaterial({ map: faceTex, gradientMap: this.toonGradientMap });

      const legGeo = new THREE.CapsuleGeometry(0.11, 0.34, 4, 8);
      legL.geometry = legGeo;
      legL.material = outfitMat;
      legL.position.set(-0.15, 0.3, 0);
      legR.geometry = legGeo;
      legR.material = outfitMat;
      legR.position.set(0.15, 0.3, 0);
      bodyPivot.add(legL, legR);

      const torsoGeo =
        hero.templateId === 'char_minhy' || hero.templateId === 'char_angela' || hero.templateId === 'char_babara'
          ? new THREE.ConeGeometry(0.36, 0.72, 10)
          : new THREE.CylinderGeometry(0.24, 0.29, 0.68, 10);
      const torso = new THREE.Mesh(torsoGeo, outfitMat);
      torso.position.y = 0.86;
      torso.castShadow = true;
      bodyPivot.add(torso);

      const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.27, 0.14, 10), accentMat);
      sash.position.y = 0.78;
      bodyPivot.add(sash);

      const headGeo = new THREE.BoxGeometry(0.46, 0.46, 0.44);
      head = new THREE.Mesh(headGeo, [hairMat, hairMat, hairMat, skinMat, faceMat, hairMat]);
      head.position.y = 1.44;
      head.castShadow = true;
      bodyPivot.add(head);

      const hairCap = new THREE.Mesh(new THREE.SphereGeometry(0.27, 10, 8), hairMat);
      hairCap.position.set(0, 1.56, -0.04);
      hairCap.scale.set(1.05, 0.82, 1.05);
      bodyPivot.add(hairCap);

      if (hero.templateId === 'char_ayumi') {
        const hatBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.48, 0.5, 0.05, 14), outfitMat);
        hatBrim.position.y = 1.66;
        const hatCone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.46, 12), accentMat);
        hatCone.position.y = 1.88;
        bodyPivot.add(hatBrim, hatCone);
      } else if (hero.templateId === 'char_angela') {
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(0.26, 0.03, 6, 18),
          new THREE.MeshBasicMaterial({ color: 0xfef08a })
        );
        halo.rotation.x = Math.PI / 2;
        halo.position.y = 1.84;
        bodyPivot.add(halo);
      } else if (hero.templateId === 'char_captain') {
        const visor = new THREE.Mesh(
          new THREE.BoxGeometry(0.42, 0.12, 0.24),
          new THREE.MeshBasicMaterial({ color: 0x22d3ee })
        );
        visor.position.set(0, 1.47, 0.16);
        bodyPivot.add(visor);
      } else if (hero.templateId === 'char_butterfly' || hero.templateId === 'char_alan') {
        const tail = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.45, 7), hairMat);
        tail.position.set(0, 1.4, -0.32);
        tail.rotation.x = 0.65;
        bodyPivot.add(tail);
      }

      armL.position.set(-0.34, 1.08, 0);
      const armLMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 4, 8), skinMat);
      armLMesh.position.y = -0.18;
      armL.add(armLMesh);

      armR.position.set(0.34, 1.08, 0);
      const armRMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.34, 4, 8), skinMat);
      armRMesh.position.y = -0.18;
      armR.add(armRMesh);

      const wings = this.attachHeroWeapon(def.weapon, accentMat, armL, armR, bodyPivot, hero.templateId);
      wingL = wings?.wingL;
      wingR = wings?.wingR;
      bodyPivot.add(armL, armR);
    }

    const rig: HeroVisualRig = {
      templateId: hero.templateId,
      root,
      bodyPivot,
      hitProxy,
      head,
      armL,
      armR,
      legL,
      legR,
      wingL,
      wingR,
      teamRing,
      activeRing,
      lockRing,
      shieldDome,
      shieldMat,
      shadowDisc,
      hitFlashTimer: 0,
      actionAnimTimer: 0,
      actionAnimDuration: 0.65,
      actionSlot: null,
      trailTimer: 0,
      moveTrack: null,
      mixer,
      idleAction,
      moveAction,
      attackAction,
      chibiActions,
      chibiMaterials,
      chibiDispose,
      activeClipName: useStylizedChibi ? 'Idle' : 'IDLE',
    };

    // Attach physical weapon props & transformation shields (no orbiting effects)
    attachDetailedHeroWeaponAndExtras({
      hero,
      rig,
      assets: this.heroAssets,
      accentMat: this.getToonMaterial(def.palette.primaryHex),
      metalMat: this.getToonMaterial(0xe2e8f0),
      darkMat: this.getToonMaterial(0x1e293b),
      hasCustomGltf: Boolean(customGltf) || useStylizedChibi,
    });

    return rig;
  }

  private switchChibiAction(rig: HeroVisualRig, nextState: ChibiAnimStateName): void {
    if (!rig.chibiActions) return;
    const prev = rig.chibiActions[rig.activeClipName as ChibiAnimStateName];
    const next = rig.chibiActions[nextState];
    if (!next) return;
    rig.activeClipName = nextState;
    if (prev && prev !== next) {
      prev.fadeOut(0.18);
    }
    next.reset().fadeIn(0.18).play();
  }

  private applySignatureIdlePose(rig: HeroVisualRig, breath: number, sway: number): void {
    switch (rig.templateId) {
      case 'char_alan':
        rig.legL.rotation.x = 0.24;
        rig.legR.rotation.x = -0.24;
        rig.armR.rotation.set(-1.05 + breath * 0.08, -0.42, 0.28 + sway * 0.04);
        rig.armL.rotation.set(-0.38 - breath * 0.08, 0.24, -0.32 - sway * 0.04);
        break;
      case 'char_akachi':
      case 'char_sakura':
        // Martial arts dual-fist raised guard
        rig.legL.rotation.x = 0.28;
        rig.legR.rotation.x = -0.28;
        rig.armR.rotation.set(-1.28 + breath * 0.1, -0.26, 0.18);
        rig.armL.rotation.set(-1.02 - breath * 0.1, 0.26, -0.18);
        break;
      case 'char_ayumi':
        // Cat witch seated riding horizontal flying broom
        rig.legL.rotation.x = -0.58;
        rig.legR.rotation.x = -0.58;
        rig.armL.rotation.set(-0.72 + breath * 0.06, 0.18, -0.14);
        rig.armR.rotation.set(-0.72 + breath * 0.06, -0.18, 0.14);
        break;
      case 'char_babara':
        // Gentle hovering choir stance holding 'T' spellbook
        rig.legL.rotation.x = -0.14 + breath * 0.05;
        rig.legR.rotation.x = 0.18 - breath * 0.05;
        rig.armL.rotation.set(-0.92 + breath * 0.06, 0.22, -0.15);
        rig.armR.rotation.set(-0.55 - breath * 0.1, -0.2, 0.35 + sway * 0.05);
        break;
      case 'char_butterfly':
        // Assassin diagonal cyan-blade guard (held cleanly at side)
        rig.legL.rotation.x = 0.26;
        rig.legR.rotation.x = -0.26;
        rig.armR.rotation.set(-0.56 + breath * 0.08, -0.36, 0.62);
        rig.armL.rotation.set(0.28 - breath * 0.06, 0.2, -0.32);
        break;
      case 'char_captain':
        // Tactical commander guard
        rig.legL.rotation.x = 0.16;
        rig.legR.rotation.x = -0.16;
        rig.armL.rotation.set(-0.35 + breath * 0.06, 0, -0.2);
        rig.armR.rotation.set(-0.48 - breath * 0.06, 0, 0.22);
        break;
      case 'char_caroline':
        // Gunfighter stance with shotgun poised cleanly beside shoulder
        rig.legL.rotation.x = 0.18;
        rig.legR.rotation.x = -0.18;
        rig.armR.rotation.set(-0.74 + breath * 0.06, -0.22, 0.4);
        rig.armL.rotation.set(-0.22 + breath * 0.08, 0, -0.26);
        break;
      case 'char_koichi':
        // Alert sniper cradling scoped rifle cleanly across chest
        rig.legL.rotation.x = 0.2;
        rig.legR.rotation.x = -0.2;
        rig.armR.rotation.set(-0.68 + breath * 0.04, -0.58, 0.14);
        rig.armL.rotation.set(-0.65 + breath * 0.04, 0.52, -0.15);
        break;
      case 'char_minhy':
        // Serene hovering stance with parasol resting over shoulder
        rig.legL.rotation.x = -0.12 + breath * 0.04;
        rig.legR.rotation.x = 0.12 - breath * 0.04;
        rig.armR.rotation.set(-1.18 + breath * 0.05, -0.15, 0.22);
        rig.armL.rotation.set(-0.42 - breath * 0.08, 0.18, -0.28);
        break;
      case 'char_mico':
        // Graceful hovering stance raising Vĩ Hồ Đan spirit orb
        rig.legL.rotation.x = -0.14 + breath * 0.04;
        rig.legR.rotation.x = 0.16 - breath * 0.04;
        rig.armR.rotation.set(-1.05 + breath * 0.06, -0.18, 0.4);
        rig.armL.rotation.set(-0.46 - breath * 0.06, 0.22, -0.34);
        break;
      case 'char_fishal':
        // Poised hovering dark raven mage holding Sách Ma Pháp Ký Tự I
        rig.legL.rotation.x = -0.12 + breath * 0.04;
        rig.legR.rotation.x = 0.14 - breath * 0.04;
        rig.armR.rotation.set(-0.72 + breath * 0.05, -0.22, 0.34);
        rig.armL.rotation.set(-0.78 - breath * 0.06, 0.22, -0.44);
        break;
      case 'char_taraa':
        // Grounded Moon Clan warrior holding Búa Chiến Cổ Đại ready
        rig.legL.rotation.x = 0.22;
        rig.legR.rotation.x = -0.22;
        rig.armR.rotation.set(-0.58 + breath * 0.05, -0.34, 0.32);
        rig.armL.rotation.set(-0.64 + breath * 0.05, 0.48, -0.24);
        break;
      case 'char_payna':
        // Regal centaur forest advisor holding Quyền Trượng Rừng Thiêng upright
        rig.legL.rotation.x = -0.08;
        rig.legR.rotation.x = 0.1;
        rig.armR.rotation.set(-0.42 + breath * 0.04, -0.16, 0.26);
        rig.armL.rotation.set(-0.62 - breath * 0.05, 0.22, -0.34);
        break;
      case 'char_anna':
        // Playful hovering fairy princess raising Đồng Hồ Cát Thời Gian
        rig.legL.rotation.x = -0.22 + breath * 0.04;
        rig.legR.rotation.x = 0.12 - breath * 0.04;
        rig.armR.rotation.set(-1.18 + breath * 0.06, -0.16, 0.42);
        rig.armL.rotation.set(-0.36 - breath * 0.05, 0.26, -0.58);
        break;
      case 'char_dolia':
        // Graceful mermaid squad leader cradling Đèn Hoa Hồ Sao Đêm & water blade
        rig.legL.rotation.x = -0.14 + breath * 0.03;
        rig.legR.rotation.x = 0.1 - breath * 0.03;
        rig.armL.rotation.set(-0.88 + breath * 0.05, 0.24, -0.44);
        rig.armR.rotation.set(-0.48 - breath * 0.04, -0.18, 0.34);
        break;
      case 'char_azuzu':
        // Agile mischievous spirit fox assassin cocking emerald leaf boomerang
        rig.legL.rotation.x = -0.36 + breath * 0.05;
        rig.legR.rotation.x = 0.24 - breath * 0.04;
        rig.armR.rotation.set(-0.95 + breath * 0.06, -0.22, 0.56);
        rig.armL.rotation.set(-0.62 - breath * 0.05, 0.24, -0.54);
        break;
      case 'char_lunala':
        // Serene hovering moon priestess holding Quyền Trượng Ánh Trăng & Gương Bạc
        rig.legL.rotation.x = -0.14 + breath * 0.03;
        rig.legR.rotation.x = 0.1 - breath * 0.03;
        rig.armL.rotation.set(-0.52 + breath * 0.04, 0.18, -0.34);
        rig.armR.rotation.set(-0.82 - breath * 0.05, -0.26, 0.34);
        break;
      case 'char_teannas':
        // Regal Spirit Queen drawing Cung Thần in serene hovering poise
        rig.legL.rotation.x = -0.12 + breath * 0.025;
        rig.legR.rotation.x = 0.16 - breath * 0.025;
        rig.armL.rotation.set(-0.92 + breath * 0.03, 0.16, -0.24);
        rig.armR.rotation.set(-0.78 - breath * 0.03, -0.24, 0.28);
        break;
      case 'char_tienquan':
        // Sovereign celestial master poised with Bích Nguyệt (R) & Hải Nhật (L) swords
        rig.legL.rotation.x = -0.14 + breath * 0.025;
        rig.legR.rotation.x = 0.12 - breath * 0.025;
        rig.armL.rotation.set(-0.42 + breath * 0.04, 0.24, -0.48);
        rig.armR.rotation.set(-0.48 - breath * 0.04, -0.26, 0.46);
        break;
      case 'char_daitruc':
        // Grounded Shaolin horse stance: right golden palm extended, left hand prayer seal
        rig.legL.rotation.x = 0.24;
        rig.legR.rotation.x = -0.22;
        rig.armR.rotation.set(-1.32 + breath * 0.03, -0.14, 0.12);
        rig.armL.rotation.set(-0.88 - breath * 0.03, 0.56, -0.2);
        break;
      case 'char_daitien':
        // Great Celestial Minister poise: calligraphy brush poised (R) over ancient scroll (L)
        rig.legL.rotation.x = -0.12 + breath * 0.025;
        rig.legR.rotation.x = 0.1 - breath * 0.025;
        rig.armL.rotation.set(-0.76 + breath * 0.03, 0.28, -0.24);
        rig.armR.rotation.set(-0.88 - breath * 0.04, -0.32, 0.26);
        break;
      case 'char_vuonglam':
        // Carefree #1 Sword Immortal stance: right hand lowered with Tiên Kiếm, left hand raised in sword-seal mudra
        rig.legL.rotation.x = 0.14 - breath * 0.02;
        rig.legR.rotation.x = -0.18 + breath * 0.02;
        rig.armR.rotation.set(-0.56 + breath * 0.04, -0.22, 0.36);
        rig.armL.rotation.set(-1.12 - breath * 0.03, 0.42, -0.22);
        break;
      case 'char_taythi':
        // Graceful lotus maiden poise: right palm holds Hoa Lưu Ly aloft, left hand sways gently
        rig.legL.rotation.x = 0.08 + breath * 0.02;
        rig.legR.rotation.x = -0.1 - breath * 0.02;
        rig.armR.rotation.set(-0.92 + breath * 0.04, -0.2, 0.28);
        rig.armL.rotation.set(-0.34 - breath * 0.03, 0.28, -0.4);
        break;
      case 'char_olivia':
        // Agile medical dart blaster ready stance
        rig.legL.rotation.x = 0.16;
        rig.legR.rotation.x = -0.18;
        rig.armR.rotation.set(-0.66 + breath * 0.05, -0.22, 0.22);
        rig.armL.rotation.set(-0.54 + breath * 0.05, 0.36, -0.18);
        break;
      case 'char_raiven':
        // Two-handed greatsword commander ready stance
        rig.legL.rotation.x = 0.18;
        rig.legR.rotation.x = -0.2;
        rig.armR.rotation.set(-0.72 + breath * 0.05, -0.34, 0.24);
        rig.armL.rotation.set(-0.56 + breath * 0.05, 0.44, -0.2);
        break;
      case 'char_omega':
        // Armored mech combat guard with energy shield forearm raised & shoulder cannon leveled
        rig.legL.rotation.x = 0.18;
        rig.legR.rotation.x = -0.18;
        rig.armR.rotation.set(-0.62 + breath * 0.04, -0.24, 0.24);
        rig.armL.rotation.set(-0.32 + breath * 0.04, 0.16, -0.28);
        break;
      case 'char_skai':
        // Agile dual-pistols ready stance
        rig.legL.rotation.x = 0.16;
        rig.legR.rotation.x = -0.18;
        rig.armR.rotation.set(-0.78 + breath * 0.05, -0.22, 0.24);
        rig.armL.rotation.set(-0.64 + breath * 0.05, 0.28, -0.28);
        break;
      case 'char_upmax':
        // Inventor marksman ready stance with personal energy pistol & gauntlet
        rig.legL.rotation.x = 0.14;
        rig.legR.rotation.x = -0.16;
        rig.armR.rotation.set(-0.74 + breath * 0.05, -0.2, 0.22);
        rig.armL.rotation.set(-0.42 + breath * 0.05, 0.26, -0.34);
        break;
      case 'char_violet':
        // Agile single-pistol assassin ready stance
        rig.legL.rotation.x = 0.18;
        rig.legR.rotation.x = -0.22;
        rig.armR.rotation.set(-1.05 + breath * 0.04, -0.12, 0.16);
        rig.armL.rotation.set(-0.36 + breath * 0.05, 0.34, -0.38);
        break;
      case 'char_windy':
        // Light breeze floating wind-chime stance
        rig.legL.rotation.x = -0.14;
        rig.legR.rotation.x = 0.12;
        rig.armL.rotation.set(-0.88 + breath * 0.06, 0.16, -0.36);
        rig.armR.rotation.set(-0.52 + breath * 0.06, -0.22, 0.42);
        break;
      default: {
        const isAngela = rig.templateId === 'char_angela';
        rig.legL.rotation.x = THREE.MathUtils.lerp(rig.legL.rotation.x, 0, 0.2);
        rig.legR.rotation.x = THREE.MathUtils.lerp(rig.legR.rotation.x, 0, 0.2);
        rig.armL.rotation.set(isAngela ? -0.22 + breath * 0.12 : breath * 0.16, 0, isAngela ? -0.24 - sway * 0.05 : -0.06);
        rig.armR.rotation.set(isAngela ? -0.22 - breath * 0.12 : -breath * 0.16, 0, isAngela ? 0.24 + sway * 0.05 : 0.06);
      }
    }
  }

  private attachHeroWeapon(
    weapon: string,
    accentMat: THREE.Material,
    armL: THREE.Group,
    armR: THREE.Group,
    bodyPivot: THREE.Group,
    templateId: string
  ): { wingL?: THREE.Group; wingR?: THREE.Group } | void {
    const darkMat = this.getToonMaterial(0x1e293b);

    // Other 8 heroes receive detailed sculpted weapons inside attachDetailedHeroWeaponAndExtras()
    if (templateId !== 'char_alan' && templateId !== 'char_angela') {
      return;
    }

    switch (weapon) {
      case 'DUAL_BLADE': {
        const makeCurvedBlade = () => {
          const grp = new THREE.Group();
          const grip = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.035, 0.22, 6), darkMat);
          const guard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.08), accentMat);
          guard.position.y = 0.11;
          const shape = new THREE.Shape();
          shape.moveTo(-0.04, 0.12);
          shape.quadraticCurveTo(-0.07, 0.48, 0.05, 0.84);
          shape.quadraticCurveTo(0.09, 0.48, 0.04, 0.12);
          shape.closePath();
          const bladeGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.025, bevelEnabled: false });
          const blade = new THREE.Mesh(bladeGeo, accentMat);
          blade.position.z = -0.0125;
          blade.rotation.y = Math.PI / 2;
          const edge = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.62, 0.05), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          edge.position.set(0, 0.44, 0.02);
          grp.add(grip, guard, blade, edge);
          grp.position.set(0, -0.34, 0.18);
          grp.rotation.x = Math.PI / 2.25;
          return grp;
        };
        armR.add(makeCurvedBlade());
        armL.add(makeCurvedBlade());
        break;
      }
      case 'WINGS': {
        const makeWing = (side: -1 | 1) => {
          const wg = new THREE.Group();
          wg.position.set(side * 0.18, 1.05, -0.2);
          const featherMat = new THREE.MeshToonMaterial({ color: 0xfef9c3, gradientMap: this.toonGradientMap });
          for (let i = 0; i < 3; i++) {
            const blade = new THREE.Mesh(
              new THREE.BoxGeometry(0.42 - i * 0.06, 0.12, 0.05),
              i === 0 ? accentMat : featherMat
            );
            blade.position.set(side * (0.28 + i * 0.08), 0.22 - i * 0.18, -0.05);
            blade.rotation.z = side * (0.45 - i * 0.18);
            wg.add(blade);
          }
          return wg;
        };
        const wingL = makeWing(-1);
        const wingR = makeWing(1);
        bodyPivot.add(wingL, wingR);
        return { wingL, wingR };
      }
    }
  }

  private createUmbrellaObstacleMesh(): THREE.Group {
    const grp = new THREE.Group();
    const pole = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.06, 1.65, 8),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.65 })
    );
    pole.position.y = 0.82;
    const canopy = new THREE.Mesh(
      new THREE.ConeGeometry(1.12, 0.36, 18),
      new THREE.MeshBasicMaterial({ map: this.heroAssets.yinYangTex, side: THREE.DoubleSide })
    );
    canopy.position.y = 1.68;
    const finial = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfbbf24 })
    );
    finial.position.y = 1.9;
    const yinYangFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(2.55, 2.55),
      new THREE.MeshBasicMaterial({
        map: this.heroAssets.yinYangTex,
        transparent: true,
        opacity: 0.82,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    );
    yinYangFloor.rotation.x = -Math.PI / 2;
    yinYangFloor.position.y = 0.05;
    grp.add(pole, canopy, finial, yinYangFloor);
    return grp;
  }

  private createTrapMesh(): THREE.Group {
    const grp = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.5, 0.14, 12),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.6 })
    );
    base.position.y = 0.07;
    const beacon = new THREE.Mesh(
      new THREE.SphereGeometry(0.16, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8 })
    );
    beacon.position.y = 0.2;
    const dangerRing = new THREE.Mesh(
      new THREE.RingGeometry(0.58, 0.72, 18),
      new THREE.MeshBasicMaterial({
        color: 0x60a5fa,
        transparent: true,
        opacity: 0.85,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    dangerRing.rotation.x = -Math.PI / 2;
    dangerRing.position.y = 0.045;
    grp.add(base, beacon, dangerRing);
    return grp;
  }

  private createLightPathTileMesh(): THREE.Group {
    const grp = new THREE.Group();
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(TILE_SIZE * 0.88, TILE_SIZE * 0.88),
      new THREE.MeshBasicMaterial({
        color: 0xfde047,
        transparent: true,
        opacity: 0.34,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    pad.rotation.x = -Math.PI / 2;
    const rim = new THREE.Mesh(
      new THREE.RingGeometry(TILE_SIZE * 0.32, TILE_SIZE * 0.4, 24),
      new THREE.MeshBasicMaterial({
        color: 0xfef08a,
        transparent: true,
        opacity: 0.78,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.y = 0.008;
    grp.add(pad, rim);
    return grp;
  }

  private createStarfallZoneMesh(isOwlStorm = false): THREE.Group {
    const grp = new THREE.Group();
    const span = TILE_SIZE * 2.85;
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(span * 0.5, 32),
      new THREE.MeshBasicMaterial({
        color: isOwlStorm ? 0x10b981 : 0x38bdf8,
        transparent: true,
        opacity: isOwlStorm ? 0.25 : 0.22,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    disc.rotation.x = -Math.PI / 2;

    const outerRing = new THREE.Mesh(
      new THREE.RingGeometry(span * 0.45, span * 0.5, 36),
      new THREE.MeshBasicMaterial({
        color: isOwlStorm ? 0x34d399 : 0xfacc15,
        transparent: true,
        opacity: isOwlStorm ? 0.8 : 0.72,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    outerRing.rotation.x = -Math.PI / 2;
    outerRing.position.y = 0.008;

    const innerStar = new THREE.Mesh(
      new THREE.RingGeometry(span * 0.22, span * 0.25, isOwlStorm ? 6 : 5),
      new THREE.MeshBasicMaterial({
        color: isOwlStorm ? 0xfef08a : 0xfef08a,
        transparent: true,
        opacity: 0.68,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    innerStar.rotation.x = -Math.PI / 2;
    innerStar.position.y = 0.012;

    grp.add(disc, outerRing, innerStar);
    return grp;
  }

  private spawnRing(x: number, z: number, colorHex: number, startScale: number, endScale: number, maxLife: number): void {
    const slot = this.vfxRings.find((r) => r.life <= 0) ?? this.vfxRings[0];
    slot.mesh.visible = true;
    slot.mesh.position.set(x, 0.08, z);
    slot.mesh.scale.setScalar(startScale);
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.9;
    slot.startScale = startScale;
    slot.endScale = endScale;
    slot.life = maxLife;
    slot.maxLife = maxLife;
  }

  private spawnBeam(x1: number, y1: number, z1: number, x2: number, y2: number, z2: number, range: number, colorHex: number): void {
    const slot = this.vfxBeams.find((b) => b.life <= 0) ?? this.vfxBeams[0];
    slot.mesh.visible = true;
    slot.mesh.position.set(x1, y1 + 1.0, z1);
    slot.mesh.lookAt(x2, y2 + 1.0, z2);
    slot.mesh.scale.set(1, 1, range);
    slot.mat.color.setHex(colorHex);
    slot.mat.opacity = 0.92;
    slot.life = 0.35;
    slot.maxLife = 0.35;
  }

  private spawnParticles(x: number, y: number, z: number, colorHex: number, count: number, speed: number): void {
    for (let i = 0; i < count; i++) {
      const idx = this.particleCursor;
      this.particleCursor = (this.particleCursor + 1) % MAX_PARTICLES;
      const p = this.particles[idx];
      const ang = Math.random() * Math.PI * 2;
      const spd = (0.35 + Math.random() * 0.65) * speed;
      p.active = true;
      p.x = x;
      p.y = y;
      p.z = z;
      p.vx = Math.cos(ang) * spd;
      p.vy = 1.8 + Math.random() * 3.0;
      p.vz = Math.sin(ang) * spd;
      p.maxLife = 0.36 + Math.random() * 0.28;
      p.life = p.maxLife;
      p.scale = 0.8 + Math.random() * 0.7;
      p.color.setHex(colorHex);
      this.particleMesh.setColorAt(idx, p.color);
    }
    if (this.particleMesh.instanceColor) {
      this.particleMesh.instanceColor.needsUpdate = true;
    }
  }
}
