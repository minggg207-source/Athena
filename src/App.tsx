import { useCallback, useEffect, useRef, useState } from 'react';
import {
  BattleHud,
  type CinematicBannerInfo,
  type FloatingDamagePopup,
  type KnockoutBannerInfo,
} from './components/BattleHud';
import { LobbyBackgroundLayer } from './components/lobby/LobbyBackgroundLayer';
import { LobbyScreen } from './components/LobbyScreen';
import { MusicPlayerModal } from './components/MusicPlayerModal';
import { SplashScreen } from './components/SplashScreen';
import { EclipseAudioEngine } from './game/audio';
import { EclipseMusicEngine, type MusicSceneMode } from './game/musicEngine';
import {
  deleteMusicTrack,
  loadAllMusicTracks,
  loadMusicPreferences,
  probeAudioDurationSec,
  saveMusicPreferences,
  saveMusicTrack,
  stripAudioExtension,
  type MusicPreferences,
  type SavedMusicTrack,
} from './game/musicStorage';
import { DEFAULT_BALANCE_CONFIG } from './game/balanceConfig';
import {
  BATTLE_MAPS,
  BOARD_COLS,
  BOARD_ROWS,
  formatGridLabel,
  getBattleMapById,
  gridDistance,
  isTeamDeployTile,
  resolveMapTimeOfDay,
} from './game/mapDatabase';
import {
  createModeHeroes,
  EclipseTacticalEngine,
  type BadgeAssignmentMap,
  type MovePreview,
  type TurnOrderEntry,
} from './game/tacticalEngine';
import { deleteGlbModel, loadAllGlbModels, saveGlbModel } from './game/glbStorage';
import { EclipseRenderer } from './game/threeScene';
import {
  isThreeVsThreeFormat,
  type ArenaBadgeId,
  type CombatEvent,
  type CombatHero,
  type GameScreenState,
  type GridCoord,
  type MapTimeOfDay,
  type MapTimePreference,
  type MatchFormat,
  type TacticalActionMode,
  type TacticalMatchMode,
  type TacticalPhase,
  type TeamId,
} from './game/types';
import { LOBBY_BACKGROUNDS } from './lobby/backgroundRegistry';
import {
  applyMatchOutcomeToProfile,
  loadPlayerProfile,
  savePlayerProfile,
  type PlayerProfile,
} from './lobby/playerProfile';

interface HudSnapshot {
  phase: TacticalPhase;
  heroes: CombatHero[];
  activeHeroId: string | null;
  turnOrder: TurnOrderEntry[];
  roundNumber: number;
  winnerTeam: TeamId | null;
}

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const rendererRef = useRef<EclipseRenderer | null>(null);
  const engineRef = useRef<EclipseTacticalEngine | null>(null);
  const audioRef = useRef<EclipseAudioEngine | null>(null);
  const musicRef = useRef<EclipseMusicEngine | null>(null);
  const projectedRefs = useRef<Record<string, HTMLDivElement | null>>({});

  const [screenState, setScreenState] = useState<GameScreenState>('splash');
  const screenStateRef = useRef<GameScreenState>('splash');

  const [profile, setProfile] = useState<PlayerProfile>(() => loadPlayerProfile());
  const profileRef = useRef<PlayerProfile>(profile);
  const [matchFormat, setMatchFormat] = useState<MatchFormat>('3V3');
  const matchFormatRef = useRef<MatchFormat>('3V3');
  const [mode, setMode] = useState<TacticalMatchMode>('PLAYER_VS_AI');
  const [teamA, setTeamA] = useState<[string, string, string]>([
    'char_alan',
    'char_angela',
    'char_captain',
  ]);
  const [teamB, setTeamB] = useState<[string, string, string]>([
    'char_akachi',
    'char_ayumi',
    'char_koichi',
  ]);
  const [playerControlSlot, setPlayerControlSlot] = useState<0 | 1 | 2>(0);
  const playerControlSlotRef = useRef<0 | 1 | 2>(0);
  const [duelHeroA, setDuelHeroA] = useState<string>('char_alan');
  const [duelHeroB, setDuelHeroB] = useState<string>('char_akachi');
  const [teamBBadges, setTeamBBadges] = useState<
    [ArenaBadgeId | null, ArenaBadgeId | null, ArenaBadgeId | null]
  >([null, null, null]);
  const teamBBadgesRef = useRef<
    [ArenaBadgeId | null, ArenaBadgeId | null, ArenaBadgeId | null]
  >([null, null, null]);
  const [duelBadgeB, setDuelBadgeB] = useState<ArenaBadgeId | null>(null);
  const duelBadgeBRef = useRef<ArenaBadgeId | null>(null);
  const [selectedMapId, setSelectedMapId] = useState<string>(BATTLE_MAPS[0].id);
  const selectedMapIdRef = useRef<string>(BATTLE_MAPS[0].id);
  const [mapTimePref, setMapTimePref] = useState<MapTimePreference>('REALTIME');
  const mapTimePrefRef = useRef<MapTimePreference>('REALTIME');
  const [clockTick, setClockTick] = useState<number>(() => Date.now());
  const [trainingDummyPassive, setTrainingDummyPassive] = useState<boolean>(true);
  const trainingDummyPassiveRef = useRef<boolean>(true);
  const [lobbyParallax, setLobbyParallax] = useState({ x: 0, y: 0 });
  const [customGlbNames, setCustomGlbNames] = useState<Record<string, string>>({});

  const [actionMode, setActionMode] = useState<TacticalActionMode>('MOVE');
  const actionModeRef = useRef<TacticalActionMode>('MOVE');
  const [selectedDeployHeroId, setSelectedDeployHeroId] = useState<string | null>(null);
  const selectedDeployHeroIdRef = useRef<string | null>(null);
  const [lockedTargetId, setLockedTargetId] = useState<string | null>(null);
  const lockedTargetIdRef = useRef<string | null>(null);
  const [taythiControlTargetId, setTaythiControlTargetId] = useState<string | null>(null);
  const taythiControlTargetIdRef = useRef<string | null>(null);

  const [movePreview, setMovePreview] = useState<MovePreview | null>(null);
  const movePreviewRef = useRef<MovePreview | null>(null);
  const hoverCellRef = useRef<GridCoord | null>(null);

  const [timeScale, setTimeScale] = useState<number>(1);
  const timeScaleRef = useRef<number>(1);

  const [muted, setMuted] = useState<boolean>(false);
  const [musicModalOpen, setMusicModalOpen] = useState<boolean>(false);
  const [musicPrefs, setMusicPrefs] = useState<MusicPreferences>(() => loadMusicPreferences());
  const [customTracks, setCustomTracks] = useState<SavedMusicTrack[]>([]);
  const [musicProgress, setMusicProgress] = useState<{ cur: number; dur: number }>({ cur: 0, dur: 0 });
  const [cinematicBanner, setCinematicBanner] = useState<CinematicBannerInfo | null>(null);
  const [knockoutBanner, setKnockoutBanner] = useState<KnockoutBannerInfo | null>(null);
  const [killFeed, setKillFeed] = useState<KnockoutBannerInfo[]>([]);
  const [tacticalHint, setTacticalHint] = useState<string | null>(null);
  const [isBusyAnimating, setIsBusyAnimating] = useState<boolean>(false);
  const [popups, setPopups] = useState<FloatingDamagePopup[]>([]);
  const popupIdRef = useRef<number>(1);
  const knockoutIdRef = useRef<number>(1);
  const killStreaksRef = useRef<Record<string, number>>({});
  const knockoutTimerRef = useRef<number | null>(null);
  const killFeedTimersRef = useRef<number[]>([]);

  const [hudSnapshot, setHudSnapshot] = useState<HudSnapshot>({
    phase: 'DEPLOY',
    heroes: [],
    activeHeroId: null,
    turnOrder: [],
    roundNumber: 1,
    winnerTeam: null,
  });

  // Live animation & turn sequencing refs
  const heldKeysRef = useRef<Set<string>>(new Set());
  const pointerDownPosRef = useRef<{ x: number; y: number } | null>(null);
  const animLockTimerRef = useRef<number>(0);
  const cinematicTimerRef = useRef<number>(0);
  const aiThinkDelayRef = useRef<number>(0.35);
  const aiActedThisTurnRef = useRef<boolean>(false);
  const hudSyncAccumRef = useRef<number>(0);
  const hintTimeoutRef = useRef<number | null>(null);

  useEffect(() => {
    screenStateRef.current = screenState;
    document.body.dataset.state = screenState;
    const sceneMode: MusicSceneMode =
      screenState === 'playing' || screenState === 'paused' ? 'BATTLE' : 'LOBBY';
    musicRef.current?.setSceneMode(sceneMode);
  }, [screenState]);

  useEffect(() => {
    const music = new EclipseMusicEngine();
    musicRef.current = music;
    music.setBgmVolume(musicPrefs.bgmVolume);
    music.setBgmEnabled(musicPrefs.bgmEnabled);
    music.setLoopMode(musicPrefs.loopMode);
    music.setSelectedTrack(musicPrefs.selectedTrackId);
    music.setCallbacks({
      onTrackChange: (nextId) => {
        setMusicPrefs((prev) => {
          const updated = { ...prev, selectedTrackId: nextId };
          saveMusicPreferences(updated);
          return updated;
        });
      },
      onProgress: (cur, dur) => setMusicProgress({ cur, dur }),
    });

    void loadAllMusicTracks().then((tracks) => {
      setCustomTracks(tracks);
      music.setCustomTracks(tracks);
    });

    const unlockOnce = () => {
      music.unlockAndStart();
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
    };
    window.addEventListener('pointerdown', unlockOnce, { passive: true });
    window.addEventListener('keydown', unlockOnce, { passive: true });

    return () => {
      window.removeEventListener('pointerdown', unlockOnce);
      window.removeEventListener('keydown', unlockOnce);
      music.dispose();
      musicRef.current = null;
    };
    // Run once on mount; live preference updates sync via dedicated effect below
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    saveMusicPreferences(musicPrefs);
    musicRef.current?.setSelectedTrack(musicPrefs.selectedTrackId);
    musicRef.current?.setBgmVolume(musicPrefs.bgmVolume);
    musicRef.current?.setBgmEnabled(musicPrefs.bgmEnabled);
    musicRef.current?.setLoopMode(musicPrefs.loopMode);
    audioRef.current?.setSfxVolume(musicPrefs.sfxVolume);
  }, [musicPrefs]);

  useEffect(() => {
    musicRef.current?.setMuted(muted);
  }, [muted]);

  const handleUploadMusicTracks = useCallback(async (files: File[]) => {
    let added = 0;
    let rejected = 0;
    const savedBatch: SavedMusicTrack[] = [];
    for (const file of files) {
      try {
        const buffer = await file.arrayBuffer();
        const mimeType = file.type || 'audio/mpeg';
        const durationSec = await probeAudioDurationSec(buffer, mimeType);
        const record: SavedMusicTrack = {
          id: `custom_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
          title: stripAudioExtension(file.name),
          fileName: file.name,
          mimeType,
          byteLength: buffer.byteLength,
          durationSec,
          addedAt: Date.now() + added,
          buffer,
        };
        const ok = await saveMusicTrack(record);
        if (ok) {
          savedBatch.push(record);
          added += 1;
        } else {
          rejected += 1;
        }
      } catch {
        rejected += 1;
      }
    }
    if (savedBatch.length > 0) {
      setCustomTracks((prev) => {
        const next = [...prev, ...savedBatch];
        musicRef.current?.setCustomTracks(next);
        return next;
      });
      const firstId = savedBatch[0].id;
      setMusicPrefs((prev) => ({ ...prev, selectedTrackId: firstId, bgmEnabled: true }));
      musicRef.current?.unlockAndStart();
    }
    return { added, rejected };
  }, []);

  const handleDeleteMusicTrack = useCallback((id: string) => {
    void deleteMusicTrack(id);
    setCustomTracks((prev) => {
      const next = prev.filter((t) => t.id !== id);
      musicRef.current?.setCustomTracks(next);
      return next;
    });
  }, []);

  useEffect(() => {
    profileRef.current = profile;
    savePlayerProfile(profile);
  }, [profile]);

  useEffect(() => {
    trainingDummyPassiveRef.current = trainingDummyPassive;
    if (engineRef.current) {
      engineRef.current.trainingDummyPassive = trainingDummyPassive;
    }
  }, [trainingDummyPassive]);

  const activeTimeOfDay: MapTimeOfDay = resolveMapTimeOfDay(mapTimePref, new Date(clockTick));
  const activeMap = getBattleMapById(selectedMapId);

  useEffect(() => {
    selectedMapIdRef.current = selectedMapId;
  }, [selectedMapId]);

  useEffect(() => {
    mapTimePrefRef.current = mapTimePref;
  }, [mapTimePref]);

  useEffect(() => {
    teamBBadgesRef.current = teamBBadges;
  }, [teamBBadges]);

  useEffect(() => {
    duelBadgeBRef.current = duelBadgeB;
  }, [duelBadgeB]);

  useEffect(() => {
    if (mapTimePref !== 'REALTIME') return;
    const id = window.setInterval(() => setClockTick(Date.now()), 30000);
    return () => window.clearInterval(id);
  }, [mapTimePref]);

  useEffect(() => {
    rendererRef.current?.setArenaTimeOfDay(activeTimeOfDay);
  }, [activeTimeOfDay]);

  useEffect(() => {
    timeScaleRef.current = timeScale;
  }, [timeScale]);

  const setTaythiControlTargetBoth = useCallback((id: string | null) => {
    taythiControlTargetIdRef.current = id;
    setTaythiControlTargetId(id);
  }, []);

  const setActionModeBoth = useCallback((next: TacticalActionMode) => {
    actionModeRef.current = next;
    setActionMode(next);
    if (next !== 'SKILL_1') {
      setTaythiControlTargetBoth(null);
    }
  }, [setTaythiControlTargetBoth]);

  const setSelectedDeployBoth = useCallback((id: string | null) => {
    selectedDeployHeroIdRef.current = id;
    setSelectedDeployHeroId(id);
  }, []);

  const setLockedTargetBoth = useCallback((id: string | null) => {
    lockedTargetIdRef.current = id;
    setLockedTargetId(id);
  }, []);

  const showHint = useCallback((msg: string) => {
    setTacticalHint(msg);
    if (hintTimeoutRef.current !== null) window.clearTimeout(hintTimeoutRef.current);
    hintTimeoutRef.current = window.setTimeout(() => {
      setTacticalHint(null);
      hintTimeoutRef.current = null;
    }, 2200);
  }, []);

  const spawnPopup = useCallback(
    (wx: number, wy: number, wz: number, text: string, tone: FloatingDamagePopup['tone']) => {
      const renderer = rendererRef.current;
      if (!renderer) return;
      const pt = renderer.worldToScreen(wx, wy + 2.15, wz);
      if (!pt.visible) return;
      const id = popupIdRef.current++;
      setPopups((prev) => [...prev.slice(-18), { id, x: pt.x, y: pt.y, text, tone }]);
      window.setTimeout(() => {
        setPopups((prev) => prev.filter((item) => item.id !== id));
      }, 850);
    },
    []
  );

  const syncHudNow = useCallback((engine: EclipseTacticalEngine) => {
    setHudSnapshot({
      phase: engine.phase,
      heroes: engine.heroes.map((h) => ({ ...h, statuses: h.statuses.map((s) => ({ ...s })) })),
      activeHeroId: engine.activeHeroId,
      turnOrder: engine.getUpcomingTurnOrder(7),
      roundNumber: engine.roundNumber,
      winnerTeam: engine.winnerTeam,
    });
  }, []);

  const startNewMatch = useCallback(
    (
      nextFormat: MatchFormat,
      matchMode: TacticalMatchMode,
      sideA: readonly string[],
      sideB: readonly string[],
      startInCombat = false
    ) => {
      const renderer = rendererRef.current;
      const audio = audioRef.current;
      if (!renderer) return;

      matchFormatRef.current = nextFormat;
      setMatchFormat(nextFormat);

      heldKeysRef.current.clear();
      pointerDownPosRef.current = null;
      animLockTimerRef.current = 0;
      cinematicTimerRef.current = 0;
      aiThinkDelayRef.current = 0.4;
      aiActedThisTurnRef.current = false;
      hoverCellRef.current = null;
      movePreviewRef.current = null;

      setMovePreview(null);
      setPopups([]);
      setCinematicBanner(null);
      setKnockoutBanner(null);
      setKillFeed([]);
      killStreaksRef.current = {};
      if (knockoutTimerRef.current !== null) {
        window.clearTimeout(knockoutTimerRef.current);
        knockoutTimerRef.current = null;
      }
      killFeedTimersRef.current.forEach((id) => window.clearTimeout(id));
      killFeedTimersRef.current = [];
      setTacticalHint(null);
      setIsBusyAnimating(false);
      setLockedTargetBoth(null);
      setActionModeBoth('MOVE');

      const effectiveMode: TacticalMatchMode =
        nextFormat === 'TRAINING' || nextFormat === 'RANKED_3V3' ? 'PLAYER_VS_AI' : matchMode;
      const chosenMap = getBattleMapById(selectedMapIdRef.current);
      const chosenTime = resolveMapTimeOfDay(mapTimePrefRef.current);
      renderer.setArenaMap(chosenMap);
      renderer.setArenaTimeOfDay(chosenTime);

      const heroBadges = profileRef.current.heroArenaBadges ?? {};
      const badgeAssignments: BadgeAssignmentMap = {};
      if (isThreeVsThreeFormat(nextFormat)) {
        sideA.forEach((tplId, idx) => {
          badgeAssignments[`TEAM_A_${idx}`] = heroBadges[tplId] ?? null;
        });
        sideB.forEach((_, idx) => {
          badgeAssignments[`TEAM_B_${idx}`] = teamBBadgesRef.current[idx] ?? null;
        });
      } else {
        if (sideA[0]) badgeAssignments['TEAM_A_0'] = heroBadges[sideA[0]] ?? null;
        badgeAssignments['TEAM_B_0'] = duelBadgeBRef.current ?? null;
      }

      const heroes = createModeHeroes(
        nextFormat,
        effectiveMode,
        sideA,
        sideB,
        DEFAULT_BALANCE_CONFIG,
        chosenMap,
        badgeAssignments,
        'ARENA',
        playerControlSlotRef.current
      );
      const engine = new EclipseTacticalEngine(
        effectiveMode,
        heroes,
        DEFAULT_BALANCE_CONFIG,
        chosenMap,
        Math.random,
        startInCombat || effectiveMode === 'AI_VS_AI' || nextFormat === 'TRAINING',
        nextFormat,
        'ARENA'
      );
      engine.trainingDummyPassive = trainingDummyPassiveRef.current;

      engine.subscribe((event: CombatEvent) => {
        renderer.handleCombatEvent(event, engine.heroes);

        if (event.type === 'TURN_STARTED') {
          aiActedThisTurnRef.current = false;
          aiThinkDelayRef.current = 0.35;
          hoverCellRef.current = null;
          movePreviewRef.current = null;
          setMovePreview(null);
          setLockedTargetBoth(null);
          setActionModeBoth('MOVE');
          syncHudNow(engine);
        } else if (event.type === 'HERO_MOVE_ANIM') {
          animLockTimerRef.current = Math.max(animLockTimerRef.current, event.durationSec + 0.08);
          setIsBusyAnimating(true);
        } else if (event.type === 'CINEMATIC_SKILL') {
          audio?.playCast(event.skillSlot);
          animLockTimerRef.current = Math.max(animLockTimerRef.current, event.durationSec + 0.1);
          setIsBusyAnimating(true);

          if (event.skillSlot !== 'BASIC') {
            const caster = engine.heroes.find((h) => h.id === event.heroId);
            cinematicTimerRef.current = event.durationSec;
            setCinematicBanner({
              heroName: caster?.name ?? '',
              skillName: event.skillName,
              slot: event.skillSlot,
              teamId: caster?.teamId ?? 'TEAM_A',
            });
            if (event.vfxVariant === 'OLIVIA_LUCKY_STUN') {
              spawnPopup(event.targetPos.x, 0, event.targetPos.z, 'ĐẠN MAY MẮN · CHOÁNG!', 'highground');
            } else if (event.vfxVariant === 'OLIVIA_LUCKY_PARALYZE') {
              spawnPopup(event.targetPos.x, 0, event.targetPos.z, 'ĐẠN MAY MẮN · TÊ LIỆT!', 'highground');
            } else if (event.vfxVariant === 'OLIVIA_LUCKY_SLOW') {
              spawnPopup(event.targetPos.x, 0, event.targetPos.z, 'ĐẠN MAY MẮN · LÀM CHẬM!', 'shield');
            } else if (event.vfxVariant === 'SKAI_TUMBLE_BARRAGE_1') {
              spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'MƯA ĐẠN · NÉ & 1 ST!', 'highground');
            } else if (event.vfxVariant === 'SKAI_TUMBLE_BARRAGE_2') {
              spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'MƯA ĐẠN · NÉ & 2 ST!', 'highground');
            } else if (event.vfxVariant === 'SKAI_TUMBLE_BARRAGE_3') {
              spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'MƯA ĐẠN · BÙNG NỔ 3 ST!', 'highground');
            } else if (event.vfxVariant === 'UPMAX_TURRET_BARRAGE') {
              spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'TRỤ SÚNG 2 ST + BỒI 1 ST!', 'highground');
            } else if (event.vfxVariant === 'VIOLET_PISTOL_BARRAGE_1') {
              spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'BÍ KÍP · NÉ & 1 ST!', 'highground');
            } else if (event.vfxVariant === 'VIOLET_PISTOL_BARRAGE_2') {
              spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'BÍ KÍP · NÉ & 2 ST!', 'highground');
            } else if (event.vfxVariant === 'VIOLET_PISTOL_BARRAGE_3') {
              spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'BÍ KÍP · BÙNG NỔ 3 ST!', 'highground');
            } else if (event.vfxVariant === 'WINDY_GALE_PULL') {
              spawnPopup(event.targetPos.x, 0, event.targetPos.z, 'THÌ THẦM · KÉO LẠI!', 'shield');
            } else if (event.vfxVariant === 'WINDY_GALE_PUSH') {
              spawnPopup(event.targetPos.x, 0, event.targetPos.z, 'THÌ THẦM · ĐẨY LÙI!', 'highground');
            } else if (event.vfxVariant === 'SAKURA_FIST_COMBO') {
              spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'QUYỀN CƯỚC LIÊN HOÀN!', 'highground');
            }
          }
          syncHudNow(engine);
        } else if (event.type === 'PASSIVE_TRIGGERED') {
          if (event.passiveKey === 'BADGE_SAO_DOI_NGOI') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'SAO ĐỔI NGÔI · BẤT TỬ!', 'highground');
          } else if (event.passiveKey === 'BADGE_HOA_HONG_MAU') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'HOA HỒNG MÁU · HẤP HUYẾT 2×!', 'heal');
          } else if (event.passiveKey === 'BADGE_NGOC_BANG') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'NGỌC BĂNG · KHÁNG CC!', 'shield');
          } else if (event.passiveKey === 'BADGE_NHAT_KY_MA_PHAP') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'THẦN CHÚ 3 TẦNG!', 'highground');
          } else if (event.passiveKey === 'AKACHI_IRON_WILL' || event.passiveKey === 'SAKURA_IRON_WILL') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'Ý CHÍ THÉP!', 'highground');
          } else if (event.passiveKey === 'ALAN_SEAL_HEAL') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'LONG ẤN 3 TẦNG!', 'highground');
          } else if (event.passiveKey === 'KOICHI_TRAP') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'BOM CẢNH GIÁC!', 'dmg');
          } else if (event.passiveKey === 'KOICHI_TRAP_PLANT') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'ĐẶT BOM BẪY!', 'shield');
          } else if (event.passiveKey === 'KOICHI_RELOAD') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, '+1 ĐẠN THIỆN XẠ!', 'highground');
          } else if (event.passiveKey === 'AYUMI_SWAP') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'CHƠI ĐÙA · HOÁN ĐỔI!', 'heal');
          } else if (event.passiveKey === 'ANGELA_RETRIBUTION') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'PHÁN QUYẾT CUỐI CÙNG!', 'highground');
          } else if (event.passiveKey === 'BUTTERFLY_ASSASSIN') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'ÁM SÁT LIÊN HOÀN!', 'highground');
          } else if (event.passiveKey === 'BABARA_MELODY') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'GIAI ĐIỆU CHỮA LÀNH!', 'heal');
          } else if (event.passiveKey === 'CAROLINE_EVADE') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'DẺO DAI · NÉ!', 'evade');
          } else if (event.passiveKey === 'CAPTAIN_SHIELD') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'ĐỒNG HÀNH · GIÁP!', 'shield');
          } else if (event.passiveKey === 'MUSA_HARMONY') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'HÒA ÂM · ĐẨY LÙI!', 'highground');
          } else if (event.passiveKey === 'MUSA_STARFALL_WAVE') {
            spawnPopup(
              event.targetPos?.x ?? event.casterPos.x,
              0,
              event.targetPos?.z ?? event.casterPos.z,
              'KHÚC HÁT SAO TRỜI!',
              'highground'
            );
          } else if (event.passiveKey === 'NAHIDA_PRAYER') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'CẦU NGUYỆN ÁNH SÁNG!', 'shield');
            if (event.targetPos) {
              spawnPopup(event.targetPos.x, 0, event.targetPos.z, '+1 TỐC & LÁ CHẮN!', 'shield');
            }
          } else if (event.passiveKey === 'OLIVIA_MEDIC_CARE') {
            spawnPopup(
              event.targetPos?.x ?? event.casterPos.x,
              0,
              event.targetPos?.z ?? event.casterPos.z,
              'Y ĐỨC +50% HỒI!',
              'heal'
            );
          } else if (event.passiveKey === 'RAIVEN_CONCENTRATION') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'TẬP TRUNG · HÀNH QUÂN!', 'shield');
          } else if (event.passiveKey === 'OMEGA_TRANSFORM_DEFENSE') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'BIẾN ĐỔI · TRỤ PHÒNG THỦ!', 'shield');
          } else if (event.passiveKey === 'OMEGA_TRANSFORM_DESTRUCTION') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'BIẾN ĐỔI · CHẾ ĐỘ HỦY DIỆT!', 'highground');
          } else if (event.passiveKey === 'SKAI_RUN_AND_GUN') {
            spawnPopup(event.casterPos.x, 0, event.casterPos.z, 'BẮN ĐÔI LINH HOẠT!', 'highground');
          } else if (event.passiveKey === 'UPMAX_GENIUS_LEAP') {
            spawnPopup(
              event.targetPos?.x ?? event.casterPos.x,
              0,
              event.targetPos?.z ?? event.casterPos.z,
              'THIÊN TÀI · NHẢY ROBOT!',
              'highground'
            );
          } else if (event.passiveKey === 'VIOLET_GRAPPLE_PURSUIT') {
            spawnPopup(
              event.targetPos?.x ?? event.casterPos.x,
              0,
              event.targetPos?.z ?? event.casterPos.z,
              'TRUY KÍCH · SÚNG DÂY & HÚT MÁU!',
              'heal'
            );
          }
        } else if (event.type === 'DAMAGE_APPLIED') {
          const t = engine.heroes.find((h) => h.id === event.targetId);
          if (t) {
            if (event.invulnerableBlocked) {
              spawnPopup(t.x, 0, t.z, 'BẤT TỬ!', 'evade');
            } else if (event.evaded) {
              spawnPopup(t.x, 0, t.z, 'NÉ!', 'evade');
            } else {
              audio?.playHit(event.amount >= 2);
              spawnPopup(
                t.x,
                0,
                t.z,
                event.isCrit ? `CHÍ MẠNG -${event.amount}` : `-${event.amount}`,
                event.isCrit ? 'highground' : 'dmg'
              );
              if (event.blockedByShield > 0) {
                spawnPopup(t.x + 0.45, 0, t.z, `Giáp -${event.blockedByShield}`, 'shield');
              }
            }
          }
        } else if (event.type === 'HEAL_APPLIED') {
          audio?.playHeal();
          const t = engine.heroes.find((h) => h.id === event.targetId);
          if (t) {
            spawnPopup(t.x, 0, t.z, `+${Math.round(event.amount)} HP`, 'heal');
          }
        } else if (event.type === 'HERO_DEFEATED') {
          const victim = engine.heroes.find((h) => h.id === event.heroId);
          const killer = event.killerId ? engine.heroes.find((h) => h.id === event.killerId) : null;
          if (victim && killer && engine.matchFormat !== 'TRAINING') {
            const streak = (killStreaksRef.current[killer.id] ?? 0) + 1;
            killStreaksRef.current[killer.id] = streak;
            audio?.playKnockout(streak);
            const koEntry: KnockoutBannerInfo = {
              id: knockoutIdRef.current++,
              killerName: killer.name,
              killerTemplateId: killer.templateId,
              killerTeamId: killer.teamId,
              victimName: victim.name,
              victimTemplateId: victim.templateId,
              victimTeamId: victim.teamId,
              streakCount: streak,
            };
            setKnockoutBanner(koEntry);
            if (knockoutTimerRef.current !== null) {
              window.clearTimeout(knockoutTimerRef.current);
            }
            knockoutTimerRef.current = window.setTimeout(() => {
              setKnockoutBanner(null);
              knockoutTimerRef.current = null;
            }, 2350);

            setKillFeed((prev) => [...prev.slice(-2), koEntry]);
            const kfTimer = window.setTimeout(() => {
              setKillFeed((prev) => prev.filter((item) => item.id !== koEntry.id));
            }, 3500);
            killFeedTimersRef.current.push(kfTimer);
          }
          syncHudNow(engine);
        } else if (event.type === 'MATCH_ENDED') {
          if (event.winnerTeam === 'TEAM_A') {
            audio?.playVictory();
          } else {
            audio?.playDefeat();
          }
          const playerKills = engine.heroes
            .filter((h) => h.teamId === 'TEAM_A')
            .reduce((sum, h) => sum + h.kills, 0);
          setProfile((prev) =>
            applyMatchOutcomeToProfile(prev, {
              format: engine.matchFormat,
              didPlayerWin: event.winnerTeam === 'TEAM_A',
              playerKills,
            })
          );
          cinematicTimerRef.current = 0;
          setCinematicBanner(null);
          setIsBusyAnimating(false);
          syncHudNow(engine);
          setScreenState('gameover');
        }
      });

      engineRef.current = engine;
      renderer.resetBoardCamera();
      renderer.syncMatchHeroes(engine.heroes);

      if (engine.phase === 'COMBAT') {
        setSelectedDeployBoth(null);
      } else {
        const controlledBlue =
          engine.heroes.find((h) => h.teamId === 'TEAM_A' && h.isPlayerControlled) ??
          engine.heroes.find((h) => h.teamId === 'TEAM_A') ??
          null;
        setSelectedDeployBoth(controlledBlue?.id ?? null);
      }

      syncHudNow(engine);
      screenStateRef.current = 'playing';
      document.body.dataset.state = 'playing';
      setScreenState('playing');
    },
    [setActionModeBoth, setLockedTargetBoth, setSelectedDeployBoth, spawnPopup, syncHudNow]
  );

  const handleBeginCombat = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== 'DEPLOY') return;
    setSelectedDeployBoth(null);
    engine.beginCombat();
    syncHudNow(engine);
  }, [setSelectedDeployBoth, syncHudNow]);

  // Initialize Three.js Renderer + Loop once on mount
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const renderer = new EclipseRenderer(container);
    const audio = new EclipseAudioEngine();
    audio.setSfxVolume(musicPrefs.sfxVolume);
    rendererRef.current = renderer;
    audioRef.current = audio;

    renderer.startLoop((dtSec) => {
      const state = screenStateRef.current;
      const engine = engineRef.current;

      if (state === 'splash') {
        return;
      }

      if (state === 'title') {
        const prof = profileRef.current;
        const theme = LOBBY_BACKGROUNDS[prof.backgroundId] ?? LOBBY_BACKGROUNDS.fantasy_city_day;
        renderer.renderLobbyScene(dtSec, {
          themeId: prof.backgroundId,
          heroTemplateId: prof.representativeHeroId,
          show3DCity: theme.renderKind === '3D_WORLD',
          show3DHero: prof.heroDisplayMode === '3D',
        });
        return;
      }

      if (!engine) {
        renderer.renderIdleShowcase(dtSec);
        return;
      }

      if (state === 'playing') {
        const simDt = dtSec * timeScaleRef.current;

        // Free Camera Keyboard Pan (WASD / Arrow keys)
        const keys = heldKeysRef.current;
        let panX = 0;
        let panZ = 0;
        if (keys.has('KeyA') || keys.has('ArrowLeft')) panX -= 1;
        if (keys.has('KeyD') || keys.has('ArrowRight')) panX += 1;
        if (keys.has('KeyW') || keys.has('ArrowUp')) panZ -= 1;
        if (keys.has('KeyS') || keys.has('ArrowDown')) panZ += 1;
        if (panX !== 0 || panZ !== 0) {
          renderer.panFreeCamera(panX, panZ, dtSec);
        }

        // Animation & Cinematic Timers
        if (cinematicTimerRef.current > 0) {
          cinematicTimerRef.current = Math.max(0, cinematicTimerRef.current - simDt);
          if (cinematicTimerRef.current === 0) {
            setCinematicBanner(null);
          }
        }

        if (animLockTimerRef.current > 0) {
          animLockTimerRef.current = Math.max(0, animLockTimerRef.current - simDt);
          if (animLockTimerRef.current === 0) {
            setIsBusyAnimating(false);
          }
        }

        // AI Turn Orchestration (COMBAT phase only)
        const active = engine.getActiveHero();
        const isAiTurn =
          engine.phase === 'COMBAT' &&
          engine.isBattleActive &&
          active !== null &&
          (!active.isPlayerControlled || engine.mode === 'AI_VS_AI');

        if (isAiTurn && animLockTimerRef.current <= 0) {
          if (!aiActedThisTurnRef.current) {
            aiThinkDelayRef.current -= simDt;
            if (aiThinkDelayRef.current <= 0) {
              aiActedThisTurnRef.current = true;
              engine.executeAiTurn();
              syncHudNow(engine);
            }
          } else {
            aiActedThisTurnRef.current = false;
            aiThinkDelayRef.current = 0.35;
            engine.endActiveTurn();
          }
        }

        // Update 3D 4x10 Chessboard Tile Overlays
        const activeNow = engine.getActiveHero();
        const curMode = actionModeRef.current;
        const lockedTarget =
          lockedTargetIdRef.current
            ? engine.heroes.find((h) => h.id === lockedTargetIdRef.current && h.state !== 'Defeated') ?? null
            : null;
        const showForPlayer = Boolean(
          engine.isBattleActive &&
            engine.mode === 'PLAYER_VS_AI' &&
            animLockTimerRef.current <= 0 &&
            (engine.phase === 'DEPLOY' || Boolean(activeNow?.isPlayerControlled))
        );

        let reachableTiles: GridCoord[] = [];
        let targetableTiles: GridCoord[] = [];
        let aoeTiles: GridCoord[] = [];

        if (engine.phase === 'COMBAT' && activeNow && showForPlayer) {
          if (curMode === 'MOVE' && !activeNow.hasMovedThisTurn) {
            reachableTiles = engine.getReachableTiles(activeNow.id).map((t) => ({
              row: t.row,
              col: t.col,
            }));
          } else if (
            (curMode === 'PASSIVE' && !activeNow.hasUsedPassiveThisTurn && (activeNow.passiveIcdTurns ?? 0) <= 0) ||
            (curMode !== 'MOVE' && curMode !== 'PASSIVE' && !activeNow.hasActedThisTurn)
          ) {
            const slot = curMode === 'SKILL_1' ? 'SKILL_1' : curMode === 'PASSIVE' ? 'PASSIVE' : 'BASIC';
            targetableTiles = engine.getTargetableTiles(activeNow.id, slot);
            const aoeRadiusTiles = engine.getSkillAoeTiles(activeNow.templateId, slot);
            const aoeCenter: GridCoord | null =
              hoverCellRef.current ??
              (lockedTarget ? { row: lockedTarget.gridRow, col: lockedTarget.gridCol } : null);
            if (aoeRadiusTiles > 0 && aoeCenter) {
              for (let r = 0; r < BOARD_ROWS; r++) {
                for (let c = 0; c < BOARD_COLS; c++) {
                  if (gridDistance(aoeCenter, { row: r, col: c }) <= aoeRadiusTiles) {
                    aoeTiles.push({ row: r, col: c });
                  }
                }
              }
            }
          }
        }

        renderer.updateBoardOverlays({
          phase: engine.phase,
          activeHero: activeNow,
          actionMode: curMode,
          reachableTiles,
          targetableTiles,
          hoverCell: hoverCellRef.current,
          hoverPath: movePreviewRef.current?.path ?? null,
          aoeTiles,
          showForPlayer,
        });

        renderer.update(
          simDt,
          engine.heroes,
          engine.phase === 'DEPLOY' ? selectedDeployHeroIdRef.current : engine.activeHeroId,
          lockedTargetIdRef.current,
          engine.dynamicObstacles,
          engine.boardTraps,
          engine.lightPathTiles,
          engine.starfallZones
        );

        // Imperatively project world HP bars over 3D chessboard
        for (const h of engine.heroes) {
          const el = projectedRefs.current[h.id];
          if (!el) continue;
          if (h.state === 'Defeated') {
            el.style.transform = 'translate(-9999px, -9999px)';
            continue;
          }
          const pt = renderer.worldToScreen(h.x, 2.25, h.z);
          if (!pt.visible) {
            el.style.transform = 'translate(-9999px, -9999px)';
          } else {
            el.style.transform = `translate(${pt.x.toFixed(1)}px, ${pt.y.toFixed(1)}px) translate(-50%, -100%)`;
          }
        }

        hudSyncAccumRef.current += dtSec;
        if (hudSyncAccumRef.current >= 0.14) {
          hudSyncAccumRef.current = 0;
          syncHudNow(engine);
        }
      } else {
        renderer.update(
          0,
          engine.heroes,
          engine.phase === 'DEPLOY' ? selectedDeployHeroIdRef.current : engine.activeHeroId,
          lockedTargetIdRef.current,
          engine.dynamicObstacles,
          engine.boardTraps,
          engine.lightPathTiles,
          engine.starfallZones
        );
      }
    });

    let disposed = false;
    void (async () => {
      const savedGlbs = await loadAllGlbModels();
      if (disposed || savedGlbs.length === 0) return;
      const restoredNames: Record<string, string> = {};
      for (const rec of savedGlbs) {
        if (disposed) break;
        try {
          await renderer.registerCustomGlbBuffer(rec.templateId, rec.buffer);
          restoredNames[rec.templateId] = rec.fileName;
        } catch {
          // Ignore corrupted cached GLB entry
        }
      }
      if (!disposed && Object.keys(restoredNames).length > 0) {
        setCustomGlbNames((prev) => ({ ...restoredNames, ...prev }));
      }
    })();

    // Support ?autostart=1 (& ?mode=ai optional)
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      const initialMode: TacticalMatchMode = params.get('mode') === 'ai' ? 'AI_VS_AI' : 'PLAYER_VS_AI';
      setMode(initialMode);
      startNewMatch('3V3', initialMode, teamA, teamB, true);
    }

    return () => {
      disposed = true;
      if (knockoutTimerRef.current !== null) window.clearTimeout(knockoutTimerRef.current);
      killFeedTimersRef.current.forEach((id) => window.clearTimeout(id));
      renderer.dispose();
      rendererRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleEndTurn = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== 'COMBAT' || !engine.isBattleActive || animLockTimerRef.current > 0) return;
    const active = engine.getActiveHero();
    if (!active || !active.isPlayerControlled) return;
    engine.endActiveTurn();
  }, []);

  const handleActivateActiveBadge = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || engine.phase !== 'COMBAT' || !engine.isBattleActive || animLockTimerRef.current > 0) return;
    const active = engine.getActiveHero();
    if (!active || !active.isPlayerControlled) return;
    const ok = engine.activateActiveBadge(active.id);
    if (ok) {
      audioRef.current?.playCast('SKILL_1');
      if (active.badgeId === 'badge_sao_doi_ngoi') {
        showHint(`${active.name} kích hoạt Thời Khắc Sao Đổi Ngôi: Bất tử & Bất động 1 lượt!`);
      } else if (active.badgeId === 'badge_hoa_hong_mau') {
        showHint(`${active.name} kích hoạt Hoa Hồng Máu: Hấp huyết 2× trong lượt này!`);
      }
      syncHudNow(engine);
    } else {
      showHint('Không thể kích hoạt Huy Hiệu ở trạng thái hiện tại.');
    }
  }, [showHint, syncHudNow]);

  const handleFocusActive = useCallback(() => {
    const engine = engineRef.current;
    const renderer = rendererRef.current;
    if (!engine || !renderer) return;
    if (engine.phase === 'DEPLOY') {
      renderer.resetBoardCamera();
      return;
    }
    renderer.focusOnHero(engine.getActiveHero());
  }, []);

  // Keyboard Shortcuts + Blur Safety
  useEffect(() => {
    const clearHeld = () => {
      heldKeysRef.current.clear();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;

      const cur = screenStateRef.current;

      if (cur === 'splash') {
        if (e.code === 'Enter' || e.code === 'Space') {
          e.preventDefault();
          setScreenState('title');
        }
        return;
      }

      if (cur === 'title') {
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (cur === 'playing') {
          clearHeld();
          setScreenState('paused');
        } else if (cur === 'paused') {
          setScreenState('playing');
        }
        return;
      }

      if (e.code === 'KeyM') {
        if (audioRef.current) setMuted(audioRef.current.toggleMute());
        return;
      }

      if (cur !== 'playing') return;

      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      heldKeysRef.current.add(e.code);

      if (e.code === 'KeyF') {
        handleFocusActive();
        return;
      }

      const engine = engineRef.current;
      if (!engine) return;

      if (engine.phase === 'DEPLOY') {
        if (e.code === 'Space' || e.code === 'Enter') {
          handleBeginCombat();
        }
        return;
      }

      const active = engine.getActiveHero();
      if (!active || !active.isPlayerControlled || animLockTimerRef.current > 0) return;

      if (e.code === 'Digit1' && !active.hasMovedThisTurn) {
        setActionModeBoth('MOVE');
      } else if (e.code === 'Digit2' && !active.hasActedThisTurn) {
        setActionModeBoth('BASIC');
      } else if (e.code === 'Digit3' && !active.hasActedThisTurn && (active.skill1CooldownTurns ?? 0) <= 0) {
        setActionModeBoth('SKILL_1');
      } else if (e.code === 'Digit4') {
        if (engine.hasActivePassive(active.templateId)) {
          if (!active.hasUsedPassiveThisTurn && (active.passiveIcdTurns ?? 0) <= 0) {
            if (active.templateId === 'char_omega') {
              if (engine.executeActiveAction('PASSIVE', {})) {
                syncHudNow(engine);
              }
            } else {
              setActionModeBoth('PASSIVE');
            }
          }
        } else {
          handleActivateActiveBadge();
        }
      } else if (e.code === 'Digit5') {
        handleActivateActiveBadge();
      } else if (e.code === 'Space' || e.code === 'Enter') {
        handleEndTurn();
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      heldKeysRef.current.delete(e.code);
    };

    const onVisibility = () => {
      if (document.hidden) clearHeld();
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', clearHeld);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', clearHeld);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [
    handleActivateActiveBadge,
    handleBeginCombat,
    handleEndTurn,
    handleFocusActive,
    mode,
    setActionModeBoth,
    startNewMatch,
    teamA,
    teamB,
  ]);

  const handleUploadGlb = async (templateId: string, file: File) => {
    const renderer = rendererRef.current;
    if (!renderer) return;
    const buffer = await file.arrayBuffer();
    await renderer.registerCustomGlbBuffer(templateId, buffer);
    await saveGlbModel({
      templateId,
      fileName: file.name,
      byteLength: buffer.byteLength,
      updatedAt: Date.now(),
      buffer,
    });
    setCustomGlbNames((prev) => ({ ...prev, [templateId]: file.name }));
  };

  const handleClearGlb = (templateId: string) => {
    rendererRef.current?.clearCustomGlb(templateId);
    void deleteGlbModel(templateId);
    setCustomGlbNames((prev) => {
      const next = { ...prev };
      delete next[templateId];
      return next;
    });
  };

  const handleCanvasPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (screenStateRef.current !== 'playing') return;
    if ((e.target as HTMLElement)?.tagName !== 'CANVAS') return;
    const engine = engineRef.current;
    const renderer = rendererRef.current;
    if (!engine || !renderer || engine.mode !== 'PLAYER_VS_AI') return;

    const hit = renderer.raycastArena(e.clientX, e.clientY);
    hoverCellRef.current = hit.gridCell ?? null;

    if (engine.phase !== 'COMBAT') return;
    const active = engine.getActiveHero();
    if (!active || !active.isPlayerControlled) return;

    if (actionModeRef.current === 'MOVE' && !active.hasMovedThisTurn) {
      if (hit.gridCell) {
        const prev = engine.previewGridMove(active.id, hit.gridCell.row, hit.gridCell.col);
        movePreviewRef.current = prev;
        setMovePreview(prev);
      } else {
        movePreviewRef.current = null;
        setMovePreview(null);
      }
    }
  };

  const handleCanvasPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if ((e.target as HTMLElement)?.tagName !== 'CANVAS') {
      pointerDownPosRef.current = null;
      return;
    }
    pointerDownPosRef.current = { x: e.clientX, y: e.clientY };
  };

  const handleCanvasPointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    const down = pointerDownPosRef.current;
    pointerDownPosRef.current = null;
    if (!down || screenStateRef.current !== 'playing') return;
    if ((e.target as HTMLElement)?.tagName !== 'CANVAS') return;

    // Ignore Orbit/Pan drag gestures (>= 7px movement)
    if (Math.hypot(e.clientX - down.x, e.clientY - down.y) >= 7) return;

    const engine = engineRef.current;
    const renderer = rendererRef.current;
    if (!engine || !renderer || !engine.isBattleActive || engine.mode !== 'PLAYER_VS_AI' || animLockTimerRef.current > 0) {
      return;
    }

    const hit = renderer.raycastArena(e.clientX, e.clientY);

    // DEPLOYMENT PHASE: Swap / move Team A heroes within columns 1-3
    if (engine.phase === 'DEPLOY') {
      if (hit.heroId) {
        const h = engine.heroes.find((hero) => hero.id === hit.heroId);
        if (h && h.teamId === 'TEAM_A') {
          setSelectedDeployBoth(h.id);
          showHint(`Đã chọn ${h.name} · Click ô xanh (cột 1–3) để đổi vị trí`);
        }
        return;
      }
      if (hit.gridCell && selectedDeployHeroIdRef.current) {
        if (!isTeamDeployTile('TEAM_A', hit.gridCell.row, hit.gridCell.col)) {
          showHint('Đội A chỉ triển khai ở 3 cột bên trái (cột 1–3).');
          return;
        }
        const ok = engine.deployHeroToTile(
          selectedDeployHeroIdRef.current,
          hit.gridCell.row,
          hit.gridCell.col
        );
        if (ok) {
          syncHudNow(engine);
        }
      }
      return;
    }

    // COMBAT PHASE
    const active = engine.getActiveHero();
    if (!active || !active.isPlayerControlled) return;

    const curMode = actionModeRef.current;

    if (hit.heroId) {
      const clickedHero = engine.heroes.find((h) => h.id === hit.heroId && h.state !== 'Defeated');
      if (!clickedHero) return;

      if (clickedHero.teamId !== active.teamId) {
        setLockedTargetBoth(clickedHero.id);
        engine.setHeroLockedTarget(active.id, clickedHero.id);

        if (curMode === 'PASSIVE') {
          if (active.hasUsedPassiveThisTurn || (active.passiveIcdTurns ?? 0) > 0) {
            showHint('Nội tại chủ động đang hồi hoặc đã dùng trong lượt này.');
            return;
          }
          const ok = engine.executeActiveAction('PASSIVE', {
            targetHeroId: clickedHero.id,
            aimCell: { row: clickedHero.gridRow, col: clickedHero.gridCol },
          });
          if (ok) {
            setActionModeBoth(!active.hasActedThisTurn ? 'BASIC' : 'MOVE');
            syncHudNow(engine);
          } else {
            showHint('Hãy chọn ô phù hợp hoặc đồng đội để dùng Nội tại.');
          }
          return;
        }

        if (active.hasActedThisTurn) {
          showHint('Tướng đã hành động trong lượt này.');
          return;
        }

        const slotToUse = curMode === 'MOVE' ? 'BASIC' : curMode;
        if (slotToUse === 'SKILL_1' && active.templateId === 'char_taythi') {
          const dist = Math.abs(active.gridRow - clickedHero.gridRow) + Math.abs(active.gridCol - clickedHero.gridCol);
          if (dist > engine.getHeroSkillRangeTiles(active, 'SKILL_1')) {
            showHint('Mục tiêu ngoài tầm — hãy Di chuyển lại gần!');
            return;
          }
          setTaythiControlTargetBoth(clickedHero.id);
          showHint(`Chọn hướng ép ${clickedHero.name} di chuyển 2 ô (↑ ↓ ← → hoặc bấm ô đích).`);
          return;
        }
        const ok = engine.executeActiveAction(slotToUse, {
          targetHeroId: clickedHero.id,
          aimCell: { row: clickedHero.gridRow, col: clickedHero.gridCol },
        });
        if (!ok) {
          setActionModeBoth(slotToUse);
          showHint('Mục tiêu ngoài tầm — hãy Di chuyển lại gần!');
        } else {
          syncHudNow(engine);
        }
        return;
      }

      // Clicked ally hero (Ayumi Chơi Đùa swap, Angela shield, Babara heal)
      if (
        curMode === 'PASSIVE' &&
        !active.hasUsedPassiveThisTurn &&
        (active.passiveIcdTurns ?? 0) <= 0
      ) {
        const ok = engine.executeActiveAction('PASSIVE', {
          targetHeroId: clickedHero.id,
          aimCell: { row: clickedHero.gridRow, col: clickedHero.gridCol },
        });
        if (ok) {
          setActionModeBoth(!active.hasActedThisTurn ? 'BASIC' : 'MOVE');
          syncHudNow(engine);
        } else {
          showHint('Không thể kích hoạt Nội tại lên mục tiêu này.');
        }
        return;
      }
      if (curMode === 'SKILL_1' && !active.hasActedThisTurn) {
        const ok = engine.executeActiveAction(curMode, {
          targetHeroId: clickedHero.id,
          aimCell: { row: clickedHero.gridRow, col: clickedHero.gridCol },
        });
        if (ok) syncHudNow(engine);
      }
      return;
    }

    if (hit.gridCell) {
      const cell = hit.gridCell;
      if (curMode === 'MOVE') {
        if (active.hasMovedThisTurn) {
          showHint('Đã di chuyển trong lượt này — hãy chọn kỹ năng hoặc Xong lượt.');
          return;
        }
        const moved = engine.moveActiveHeroToTile(cell.row, cell.col);
        if (moved) {
          movePreviewRef.current = null;
          setMovePreview(null);
          if (!active.hasActedThisTurn) {
            setActionModeBoth('BASIC');
          }
          syncHudNow(engine);
        } else {
          showHint(`Ô ${formatGridLabel(cell.row, cell.col)} nằm ngoài tầm MOV hoặc bị chặn.`);
        }
      } else if (curMode === 'PASSIVE') {
        if (active.hasUsedPassiveThisTurn || (active.passiveIcdTurns ?? 0) > 0) {
          showHint('Nội tại chủ động đang hồi hoặc đã dùng trong lượt này.');
          return;
        }
        const occupant = engine.heroes.find(
          (h) => h.state !== 'Defeated' && h.gridRow === cell.row && h.gridCol === cell.col
        );
        const ok = engine.executeActiveAction('PASSIVE', {
          aimCell: cell,
          targetHeroId: occupant?.id,
        });
        if (!ok) {
          showHint('Ô mục tiêu không hợp lệ hoặc ngoài tầm Nội tại!');
        } else {
          setActionModeBoth(!active.hasActedThisTurn ? 'BASIC' : 'MOVE');
          syncHudNow(engine);
        }
      } else if (!active.hasActedThisTurn) {
        if (curMode === 'SKILL_1' && active.templateId === 'char_taythi' && taythiControlTargetIdRef.current) {
          const controlled = engine.heroes.find(
            (h) => h.id === taythiControlTargetIdRef.current && h.state !== 'Defeated'
          );
          if (controlled) {
            const ok = engine.executeActiveAction('SKILL_1', {
              targetHeroId: controlled.id,
              aimCell: cell,
            });
            setTaythiControlTargetBoth(null);
            if (!ok) {
              showHint('Không thể thực hiện kỹ năng — hãy chọn lại mục tiêu.');
            } else {
              syncHudNow(engine);
            }
            return;
          }
          setTaythiControlTargetBoth(null);
        }
        const occupant = engine.heroes.find(
          (h) => h.state !== 'Defeated' && h.gridRow === cell.row && h.gridCol === cell.col
        );
        const ok = engine.executeActiveAction(curMode, {
          aimCell: cell,
          targetHeroId: occupant?.id ?? lockedTargetIdRef.current ?? undefined,
        });
        if (!ok) {
          showHint('Ô mục tiêu nằm ngoài tầm kỹ năng!');
        } else {
          syncHudNow(engine);
        }
      }
    }
  };

  const launchByFormat = useCallback(
    (fmt: MatchFormat) => {
      if (isThreeVsThreeFormat(fmt)) {
        const effective = fmt === 'RANKED_3V3' ? 'PLAYER_VS_AI' : mode;
        if (fmt === 'RANKED_3V3' && mode !== 'PLAYER_VS_AI') {
          setMode('PLAYER_VS_AI');
        }
        startNewMatch(fmt, effective, teamA, teamB, false);
      } else {
        startNewMatch(fmt, fmt === 'TRAINING' ? 'PLAYER_VS_AI' : mode, [duelHeroA], [duelHeroB], false);
      }
    },
    [duelHeroA, duelHeroB, mode, startNewMatch, teamA, teamB]
  );

  const handleResetTraining = useCallback(() => {
    const engine = engineRef.current;
    if (!engine || engine.matchFormat !== 'TRAINING') return;
    animLockTimerRef.current = 0;
    cinematicTimerRef.current = 0;
    setCinematicBanner(null);
    setIsBusyAnimating(false);
    setLockedTargetBoth(null);
    setActionModeBoth('MOVE');
    engine.resetTrainingCombat();
    syncHudNow(engine);
    showHint('Đã hồi đầy HP, vị trí và thời gian hồi chiêu!');
  }, [setActionModeBoth, setLockedTargetBoth, showHint, syncHudNow]);

  const activeHero = hudSnapshot.heroes.find((h) => h.id === hudSnapshot.activeHeroId) ?? null;

  return (
    <div
      className="relative h-screen w-screen overflow-hidden bg-[#0a0f1e]"
      onPointerMove={handleCanvasPointerMove}
      onPointerDown={handleCanvasPointerDown}
      onPointerUp={handleCanvasPointerUp}
    >
      {screenState === 'title' && (
        <LobbyBackgroundLayer
          backgroundId={profile.backgroundId}
          heroDisplayMode={profile.heroDisplayMode}
          parallaxOffset={lobbyParallax}
        />
      )}

      {/* Isolated Three.js Mount Node (z-[2] & pointer-events-none in Lobby so 2D backdrops sit at z-1 behind transparent 3D hero, and 3D worlds sit behind z-10 Lobby HUD) */}
      <div
        ref={mountRef}
        className={`absolute inset-0 h-full w-full ${
          screenState === 'title' ? 'pointer-events-none z-[2]' : 'z-0'
        }`}
      />

      {screenState === 'splash' && (
        <SplashScreen onStart={() => setScreenState('title')} />
      )}

      {screenState === 'title' && (
        <LobbyScreen
          profile={profile}
          onUpdateProfile={setProfile}
          mode={mode}
          onChangeMode={setMode}
          teamA={teamA}
          teamB={teamB}
          playerControlSlot={playerControlSlot}
          onChangePlayerControlSlot={(slot) => {
            playerControlSlotRef.current = slot;
            setPlayerControlSlot(slot);
          }}
          onChangeTeamA={setTeamA}
          onChangeTeamB={setTeamB}
          duelHeroA={duelHeroA}
          duelHeroB={duelHeroB}
          onChangeDuelHeroes={(a, b) => {
            setDuelHeroA(a);
            setDuelHeroB(b);
          }}
          teamBBadges={teamBBadges}
          duelBadgeB={duelBadgeB}
          onChangeTeamBBadge={(idx, badgeId) => {
            setTeamBBadges((prev) => {
              const next: [ArenaBadgeId | null, ArenaBadgeId | null, ArenaBadgeId | null] = [...prev];
              next[idx] = badgeId;
              return next;
            });
          }}
          onChangeDuelBadgeB={setDuelBadgeB}
          selectedMapId={selectedMapId}
          onChangeMapId={(id) => {
            selectedMapIdRef.current = id;
            setSelectedMapId(id);
          }}
          mapTimePref={mapTimePref}
          onChangeMapTimePref={(pref) => {
            mapTimePrefRef.current = pref;
            setMapTimePref(pref);
          }}
          customGlbNames={customGlbNames}
          onUploadGlb={handleUploadGlb}
          onClearGlb={handleClearGlb}
          muted={muted}
          onToggleMute={() => {
            if (audioRef.current) setMuted(audioRef.current.toggleMute());
          }}
          onOpenMusic={() => {
            musicRef.current?.unlockAndStart();
            setMusicModalOpen(true);
          }}
          onPlayUiSound={(kind) => {
            if (kind === 'confirm') audioRef.current?.playUiConfirm();
            else audioRef.current?.playUiClick();
          }}
          onParallaxChange={setLobbyParallax}
          onStartMatch={launchByFormat}
        />
      )}

      {screenState !== 'splash' && screenState !== 'title' && (
        <BattleHud
          screenState={screenState}
          phase={hudSnapshot.phase}
          mode={mode}
          matchFormat={matchFormat}
          mapName={activeMap.name}
          timeOfDay={activeTimeOfDay}
          trainingDummyPassive={trainingDummyPassive}
          heroes={hudSnapshot.heroes}
          activeHero={activeHero}
          selectedDeployHeroId={selectedDeployHeroId}
          lockedTargetId={lockedTargetId}
          turnOrder={hudSnapshot.turnOrder}
          roundNumber={hudSnapshot.roundNumber}
          actionMode={actionMode}
          movePreview={movePreview}
          cinematicBanner={cinematicBanner}
          knockoutBanner={knockoutBanner}
          killFeed={killFeed}
          playerRankPoints={profile.rankPoints}
          isBusyAnimating={isBusyAnimating}
          tacticalHint={tacticalHint}
          timeScale={timeScale}
          muted={muted}
          winnerTeam={hudSnapshot.winnerTeam}
          popups={popups}
          projectedRefs={projectedRefs}
          onSelectDeployHero={(id) => setSelectedDeployBoth(id)}
          onBeginCombat={handleBeginCombat}
          onSelectActionMode={(m) => {
            const engine = engineRef.current;
            const activeNow = engine?.getActiveHero();
            if (m === 'PASSIVE' && engine && activeNow?.templateId === 'char_omega') {
              if (engine.executeActiveAction('PASSIVE', {})) {
                syncHudNow(engine);
              }
              return;
            }
            setActionModeBoth(m);
          }}
          taythiControlTarget={(() => {
            if (!taythiControlTargetId || activeHero?.templateId !== 'char_taythi' || actionMode !== 'SKILL_1') {
              return null;
            }
            const t = hudSnapshot.heroes.find((h) => h.id === taythiControlTargetId && h.state !== 'Defeated');
            return t ? { id: t.id, name: t.name, gridRow: t.gridRow, gridCol: t.gridCol } : null;
          })()}
          onTayThiControlDirection={(dRow, dCol) => {
            const engine = engineRef.current;
            const activeNow = engine?.getActiveHero();
            const targetId = taythiControlTargetIdRef.current;
            if (!engine || !activeNow || !targetId) return;
            const controlled = engine.heroes.find((h) => h.id === targetId && h.state !== 'Defeated');
            if (!controlled) {
              setTaythiControlTargetBoth(null);
              return;
            }
            const aimCell = {
              row: Math.max(0, Math.min(activeMap.rows - 1, controlled.gridRow + dRow * 2)),
              col: Math.max(0, Math.min(activeMap.cols - 1, controlled.gridCol + dCol * 2)),
            };
            const ok = engine.executeActiveAction('SKILL_1', {
              targetHeroId: controlled.id,
              aimCell,
            });
            setTaythiControlTargetBoth(null);
            if (ok) {
              syncHudNow(engine);
            } else {
              showHint('Hướng di chuyển bị chặn hoặc ngoài tầm.');
            }
          }}
          onCancelTayThiControl={() => setTaythiControlTargetBoth(null)}
          onActivateActiveBadge={handleActivateActiveBadge}
          onFocusActiveHero={handleFocusActive}
          onEndTurn={handleEndTurn}
          onCycleTimeScale={() => setTimeScale((s) => (s === 1 ? 2 : s === 2 ? 4 : 1))}
          onToggleTimeOfDay={() =>
            setMapTimePref(activeTimeOfDay === 'DAY' ? 'NIGHT' : 'DAY')
          }
          onToggleMute={() => {
            if (audioRef.current) setMuted(audioRef.current.toggleMute());
          }}
          onOpenMusic={() => {
            musicRef.current?.unlockAndStart();
            setMusicModalOpen(true);
          }}
          onTogglePause={() => {
            setScreenState((s) => (s === 'playing' ? 'paused' : s === 'paused' ? 'playing' : s));
          }}
          onResetTraining={handleResetTraining}
          onToggleTrainingDummy={() => setTrainingDummyPassive((v) => !v)}
          onReturnLobby={() => {
            heldKeysRef.current.clear();
            setScreenState('title');
          }}
          onRematch={() => launchByFormat(matchFormat)}
        />
      )}

      <MusicPlayerModal
        open={musicModalOpen}
        onClose={() => setMusicModalOpen(false)}
        prefs={musicPrefs}
        muted={muted}
        sceneMode={screenState === 'playing' || screenState === 'paused' ? 'BATTLE' : 'LOBBY'}
        customTracks={customTracks}
        progressSec={musicProgress.cur}
        durationSec={musicProgress.dur}
        onToggleMute={() => {
          if (audioRef.current) setMuted(audioRef.current.toggleMute());
        }}
        onSelectTrack={(trackId) => {
          musicRef.current?.unlockAndStart();
          setMusicPrefs((prev) => ({ ...prev, selectedTrackId: trackId, bgmEnabled: true }));
        }}
        onToggleBgmEnabled={() => {
          musicRef.current?.unlockAndStart();
          setMusicPrefs((prev) => ({ ...prev, bgmEnabled: !prev.bgmEnabled }));
        }}
        onChangeBgmVolume={(bgmVolume) => {
          setMusicPrefs((prev) => ({ ...prev, bgmVolume }));
        }}
        onChangeSfxVolume={(sfxVolume) => {
          setMusicPrefs((prev) => ({ ...prev, sfxVolume }));
        }}
        onToggleLoopMode={() => {
          setMusicPrefs((prev) => ({
            ...prev,
            loopMode: prev.loopMode === 'LOOP_ONE' ? 'LOOP_ALL' : 'LOOP_ONE',
          }));
        }}
        onSkipTrack={(delta) => {
          const nextId = musicRef.current?.getNextTrackId(delta) ?? 'bgm_citadel';
          musicRef.current?.unlockAndStart();
          setMusicPrefs((prev) => ({ ...prev, selectedTrackId: nextId, bgmEnabled: true }));
        }}
        onSeek={(sec) => musicRef.current?.seekCustomTrack(sec)}
        onUploadTracks={handleUploadMusicTracks}
        onDeleteTrack={handleDeleteMusicTrack}
      />
    </div>
  );
}
