import React from 'react';
import {
  Award,
  CheckCircle2,
  Crosshair,
  FastForward,
  Footprints,
  Grid3x3,
  Home,
  Moon,
  Music,
  Pause,
  Play,
  RotateCcw,
  Shield,
  Skull,
  Sparkles,
  Sun,
  Swords,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getArenaBadgeById } from '../game/badgeDatabase';
import { CHARACTER_DATABASE, SKILL_DATABASE } from '../game/characterDatabase';
import { formatGridLabel } from '../game/mapDatabase';
import type { MovePreview, TurnOrderEntry } from '../game/tacticalEngine';
import {
  isThreeVsThreeFormat,
  type CombatHero,
  type GameScreenState,
  type MapTimeOfDay,
  type MatchFormat,
  type TacticalActionMode,
  type TacticalMatchMode,
  type TacticalPhase,
  type TeamId,
} from '../game/types';
import { computeRankTier, RANKED_LOSS_RP, RANKED_WIN_RP } from '../lobby/playerProfile';

export interface FloatingDamagePopup {
  id: number;
  x: number;
  y: number;
  text: string;
  tone: 'dmg' | 'heal' | 'shield' | 'evade' | 'highground';
}

export interface CinematicBannerInfo {
  heroName: string;
  skillName: string;
  slot: 'BASIC' | 'SKILL_1' | 'PASSIVE';
  teamId: TeamId;
}

export interface KnockoutBannerInfo {
  id: number;
  killerName: string;
  killerTemplateId: string;
  killerTeamId: TeamId;
  victimName: string;
  victimTemplateId: string;
  victimTeamId: TeamId;
  streakCount: number;
}

export interface BattleHudProps {
  screenState: GameScreenState;
  phase: TacticalPhase;
  mode: TacticalMatchMode;
  matchFormat: MatchFormat;
  mapName: string;
  timeOfDay: MapTimeOfDay;
  trainingDummyPassive: boolean;
  heroes: CombatHero[];
  activeHero: CombatHero | null;
  selectedDeployHeroId: string | null;
  lockedTargetId: string | null;
  turnOrder: TurnOrderEntry[];
  roundNumber: number;
  actionMode: TacticalActionMode;
  movePreview: MovePreview | null;
  cinematicBanner: CinematicBannerInfo | null;
  knockoutBanner: KnockoutBannerInfo | null;
  killFeed: KnockoutBannerInfo[];
  playerRankPoints?: number;
  isBusyAnimating: boolean;
  tacticalHint: string | null;
  timeScale: number;
  muted: boolean;
  winnerTeam: TeamId | null;
  popups: FloatingDamagePopup[];
  projectedRefs: React.MutableRefObject<Record<string, HTMLDivElement | null>>;
  onSelectDeployHero: (heroId: string) => void;
  onBeginCombat: () => void;
  onSelectActionMode: (mode: TacticalActionMode) => void;
  taythiControlTarget?: { id: string; name: string; gridRow: number; gridCol: number } | null;
  onTayThiControlDirection?: (dRow: number, dCol: number) => void;
  onCancelTayThiControl?: () => void;
  onActivateActiveBadge: () => void;
  onFocusActiveHero: () => void;
  onEndTurn: () => void;
  onCycleTimeScale: () => void;
  onToggleTimeOfDay: () => void;
  onToggleMute: () => void;
  onOpenMusic: () => void;
  onTogglePause: () => void;
  onResetTraining: () => void;
  onToggleTrainingDummy: () => void;
  onReturnLobby: () => void;
  onRematch: () => void;
}

export const BattleHud: React.FC<BattleHudProps> = ({
  screenState,
  phase,
  mode,
  matchFormat,
  mapName,
  timeOfDay,
  trainingDummyPassive,
  heroes,
  activeHero,
  selectedDeployHeroId,
  lockedTargetId,
  turnOrder,
  roundNumber,
  actionMode,
  movePreview,
  cinematicBanner,
  knockoutBanner,
  killFeed,
  playerRankPoints = 1000,
  isBusyAnimating,
  tacticalHint,
  timeScale,
  muted,
  winnerTeam,
  popups,
  projectedRefs,
  onSelectDeployHero,
  onBeginCombat,
  onSelectActionMode,
  taythiControlTarget = null,
  onTayThiControlDirection,
  onCancelTayThiControl,
  onActivateActiveBadge,
  onFocusActiveHero,
  onEndTurn,
  onCycleTimeScale,
  onToggleTimeOfDay,
  onToggleMute,
  onOpenMusic,
  onTogglePause,
  onResetTraining,
  onToggleTrainingDummy,
  onReturnLobby,
  onRematch,
}) => {
  const teamA = heroes.filter((h) => h.teamId === 'TEAM_A');
  const teamB = heroes.filter((h) => h.teamId === 'TEAM_B');
  const aliveA = teamA.filter((h) => h.state !== 'Defeated').length;
  const aliveB = teamB.filter((h) => h.state !== 'Defeated').length;

  const activeDef = activeHero ? CHARACTER_DATABASE[activeHero.templateId] : null;
  const s1Def = activeDef ? SKILL_DATABASE[activeDef.skillIds.skill1] : null;
  const pasDef = activeDef ? SKILL_DATABASE[activeDef.skillIds.passive] : null;
  const hasActivePassive = Boolean(pasDef?.isActivePassive);
  const s1Cd = activeHero?.skill1CooldownTurns ?? 0;
  const pasCd = activeHero?.passiveIcdTurns ?? 0;
  const pasUsed = Boolean(activeHero?.hasUsedPassiveThisTurn);
  const isKoichiOutOfAmmo = Boolean(activeHero?.templateId === 'char_koichi' && activeHero.sniperAmmo <= 0);
  const activeBadge = getArenaBadgeById(activeHero?.badgeId);
  const isActiveBadgeButtonShown =
    activeBadge?.id === 'badge_sao_doi_ngoi' || activeBadge?.id === 'badge_hoa_hong_mau';
  const isImmobilizedActive = Boolean(activeHero?.statuses.some((s) => s.type === 'IMMOBILIZED'));
  const isParalyzedActive = Boolean(activeHero?.statuses.some((s) => s.type === 'PARALYZE'));
  const isShadowCagedActive = Boolean(activeHero?.statuses.some((s) => s.type === 'SHADOW_CAGE'));
  const canUseActiveBadge = Boolean(
    activeHero &&
      isActiveBadgeButtonShown &&
      !activeHero.badgeUsed &&
      !activeHero.hasActedThisTurn &&
      (activeHero.badgeId === 'badge_sao_doi_ngoi'
        ? !activeHero.hasMovedThisTurn
        : !isImmobilizedActive)
  );
  const activePassiveBtnLabel =
    activeHero?.templateId === 'char_minhy'
      ? activeHero.umbrellaPos
        ? 'Hoán Đổi Ô [4]'
        : 'Đặt Ô [4]'
      : activeHero?.templateId === 'char_koichi'
        ? 'Đặt Bom [4]'
        : activeHero?.templateId === 'char_ayumi'
          ? 'Chơi Đùa [4]'
          : activeHero?.templateId === 'char_omega'
            ? activeHero.omegaMode === 'DEFENSE'
              ? 'Chế độ Hủy Diệt [4]'
              : 'Chế độ Phòng Thủ [4]'
            : activeHero?.templateId === 'char_upmax'
              ? 'Nhảy Robot [4]'
              : activeHero?.templateId === 'char_fishal'
                ? 'Nương Hồn Thuật [4]'
                : activeHero?.templateId === 'char_anna'
                  ? 'Can Thiệp Thời Gian [4]'
                  : activeHero?.templateId === 'char_taythi'
                    ? `Chúc Phúc (${activeHero.taythiBlessSwapCharges ?? 0}/2) [4]`
                    : `${pasDef?.name ?? 'Nội tại'} [4]`;
  const isPlayerTurn =
    phase === 'COMBAT' &&
    mode === 'PLAYER_VS_AI' &&
    screenState === 'playing' &&
    Boolean(activeHero?.isPlayerControlled) &&
    !cinematicBanner &&
    !isBusyAnimating;

  const deployHero =
    heroes.find((h) => h.id === selectedDeployHeroId) ?? teamA[0] ?? null;
  const deployDef = deployHero ? CHARACTER_DATABASE[deployHero.templateId] : null;
  const deployPassive = deployDef ? SKILL_DATABASE[deployDef.skillIds.passive] : null;
  const deploySkill1 = deployDef ? SKILL_DATABASE[deployDef.skillIds.skill1] : null;
  const deployBadge = getArenaBadgeById(deployHero?.badgeId);

  return (
    <div className="pointer-events-none fixed inset-0 z-10 overflow-hidden select-none text-slate-100">
      {/* Projected World Hero HP / Shield / Active Turn Indicators */}
      <div className="pointer-events-none absolute inset-0">
        {heroes.map((h) => {
          const shieldAmount = h.statuses
            .filter((s) => s.type === 'SHIELD')
            .reduce((sum, s) => sum + s.magnitude, 0);
          const hpPct = Math.max(0, Math.min(100, (h.currentHp / Math.max(1, h.maxHp)) * 100));
          const shieldPct = Math.min(45, (shieldAmount / Math.max(1, h.maxHp)) * 100);
          const isStunned = h.state === 'Stunned';
          const isCharmed = h.statuses.some((s) => s.type === 'CHARM_WEAKEN');
          const isParalyzed = h.statuses.some((s) => s.type === 'PARALYZE');
          const isSlowed = h.statuses.some((s) => s.type === 'SLOW');
          const isInvuln = h.statuses.some((s) => s.type === 'INVULNERABLE');
          const isImmob = h.statuses.some((s) => s.type === 'IMMOBILIZED');
          const hasLifesteal2x = h.statuses.some((s) => s.type === 'LIFESTEAL_2X');
          const hasLifestealBuff = h.statuses.some((s) => s.type === 'LIFESTEAL_BUFF');
          const hasLifesteal = hasLifesteal2x || hasLifestealBuff;
          const isMarching = h.statuses.some((s) => s.type === 'MARCHING');
          const isCcImmune = h.statuses.some((s) => s.type === 'CC_IMMUNE');
          const isOmegaDefense = h.templateId === 'char_omega' && h.omegaMode === 'DEFENSE';
          const isOmegaFortified = h.statuses.some((s) => s.type === 'OMEGA_DEFENSE');
          const hasTailwind =
            h.state !== 'Defeated' &&
            heroes.some(
              (ally) =>
                ally.id !== h.id &&
                ally.teamId === h.teamId &&
                ally.state !== 'Defeated' &&
                ally.templateId === 'char_windy' &&
                Math.max(Math.abs(ally.gridRow - h.gridRow), Math.abs(ally.gridCol - h.gridCol)) <= 3
            );
          const isActive = activeHero?.id === h.id;
          const isLocked = lockedTargetId === h.id;

          return (
            <div
              key={h.id}
              ref={(el) => {
                projectedRefs.current[h.id] = el;
              }}
              style={{ left: 0, top: 0 }}
              className="pointer-events-none absolute -translate-x-1/2 -translate-y-full"
            >
              <div className="flex flex-col items-center gap-0.5">
                {isActive && (
                  <div className="font-display text-[9px] font-extrabold tracking-wider text-amber-300 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    ▼ LƯỢT
                  </div>
                )}
                {(isInvuln ||
                  hasLifesteal ||
                  isMarching ||
                  isCcImmune ||
                  isOmegaDefense ||
                  isOmegaFortified ||
                  (h.badgeId === 'badge_nhat_ky_ma_phap' && h.spellStacks > 0)) && (
                  <div className="flex items-center gap-1 text-[9px] font-extrabold drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                    {isInvuln && <span className="text-amber-300">BẤT TỬ</span>}
                    {isImmob && <span className="text-orange-300">BẤT ĐỘNG</span>}
                    {hasLifesteal && (
                      <span className="text-rose-300">{hasLifesteal2x ? 'HẤP HUYẾT 2×' : 'HÚT MÁU'}</span>
                    )}
                    {isMarching && <span className="text-sky-300">HÀNH QUÂN</span>}
                    {!isMarching && isCcImmune && <span className="text-cyan-300">MIỄN CC</span>}
                    {hasTailwind && <span className="text-emerald-300">GIÓ +1 TỐC</span>}
                    {(isOmegaDefense || isOmegaFortified) && (
                      <span className="text-cyan-300">TRỤ THỦ THÀNH</span>
                    )}
                    {h.badgeId === 'badge_nhat_ky_ma_phap' && h.spellStacks > 0 && (
                      <span className="text-purple-300">THẦN CHÚ {h.spellStacks}/3</span>
                    )}
                  </div>
                )}
                <div className="flex items-center gap-1 text-[10px] font-bold tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  <span
                    className={
                      isActive
                        ? 'text-amber-300'
                        : h.teamId === 'TEAM_A'
                          ? 'text-sky-300'
                          : 'text-rose-300'
                    }
                  >
                    {h.name}
                  </span>
                  {isLocked && <span className="text-rose-400">◎</span>}
                  {isStunned && <span className="text-amber-400">CHOÁNG</span>}
                  {!isStunned && isCharmed && <span className="text-pink-300">MÊ HOẶC</span>}
                  {!isStunned && !isCharmed && isParalyzed && <span className="text-yellow-300">TÊ LIỆT</span>}
                  {!isStunned && !isCharmed && !isParalyzed && isSlowed && <span className="text-cyan-300">CHẬM</span>}
                </div>
                <div
                  className={`h-2 w-20 overflow-hidden rounded-sm border bg-slate-900/95 ${
                    isActive
                      ? 'border-amber-300'
                      : isLocked
                        ? 'border-rose-400'
                        : 'border-slate-950'
                  }`}
                >
                  <div className="relative h-full w-full">
                    <div
                      className={`h-full transition-[width] duration-75 ${
                        h.teamId === 'TEAM_A' ? 'bg-sky-400' : 'bg-rose-500'
                      }`}
                      style={{ width: `${hpPct}%` }}
                    />
                    {shieldPct > 0 && (
                      <div
                        className="absolute right-0 top-0 h-full bg-cyan-200/90"
                        style={{ width: `${shieldPct}%` }}
                      />
                    )}
                  </div>
                </div>
                <div className="font-mono-num text-[9px] text-slate-200 drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                  {Math.ceil(h.currentHp)}/{h.maxHp}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Floating Combat Popups */}
      <div className="pointer-events-none absolute inset-0">
        {popups.map((p) => {
          const color =
            p.tone === 'heal'
              ? 'text-emerald-300'
              : p.tone === 'shield'
                ? 'text-cyan-300'
                : p.tone === 'evade'
                  ? 'text-slate-300'
                  : p.tone === 'highground'
                    ? 'text-amber-300'
                    : 'text-rose-300';
          return (
            <div
              key={p.id}
              style={{ left: `${p.x}px`, top: `${p.y}px` }}
              className={`absolute -translate-x-1/2 font-mono-num text-xs font-extrabold drop-shadow-[0_2px_3px_rgba(0,0,0,0.95)] animate-[eclipseFloatUp_0.85s_ease-out_forwards] ${color}`}
            >
              {p.text}
            </div>
          );
        })}
      </div>

      {/* Top Tactical HUD Bar */}
      <header className="flex w-full flex-col gap-1.5 px-2.5 pt-2 sm:flex-row sm:items-start sm:justify-between sm:gap-2 sm:px-5 sm:pt-2.5">
        <div className="flex w-full items-center justify-between gap-1.5 sm:w-auto sm:order-2">
          {/* Center: Round, Score, Map Time & Speed */}
          <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2.5 rounded-lg border border-slate-700/85 bg-slate-950/92 px-2 sm:px-3.5 py-1 sm:py-1.5 whitespace-nowrap">
            <div className="flex items-center gap-1.5 text-center sm:block">
              <div className="font-mono-num text-[11px] sm:text-sm font-extrabold leading-none text-white">
                {phase === 'DEPLOY' ? (
                  <>
                    <span className="sm:hidden">Đặt quân</span>
                    <span className="hidden sm:inline">Triển khai 4×10</span>
                  </>
                ) : (
                  `Vòng ${roundNumber}`
                )}
              </div>
              <div className="hidden md:block text-[10px] font-medium text-slate-400">
                {mapName}
              </div>
            </div>

            <div className="h-3.5 sm:h-5 w-px bg-slate-700" />

            <div className="font-display text-[11px] sm:text-sm font-extrabold font-mono-num">
              <span className="text-sky-400">{aliveA}</span>
              <span className="mx-0.5 sm:mx-1 text-slate-500">vs</span>
              <span className="text-rose-400">{aliveB}</span>
            </div>

            <button
              type="button"
              data-testid="toggle-day-night"
              onClick={onToggleTimeOfDay}
              title="Chuyển trạng thái Ngày / Đêm trên bản đồ"
              className={`inline-flex cursor-pointer items-center gap-1 rounded border px-1.5 sm:px-2 py-0.5 sm:py-1 text-[10px] sm:text-[11px] font-bold transition-colors ${
                timeOfDay === 'DAY'
                  ? 'border-amber-400/70 bg-amber-500/15 text-amber-200 hover:bg-amber-500/25'
                  : 'border-indigo-400/70 bg-indigo-500/20 text-indigo-200 hover:bg-indigo-500/30'
              }`}
            >
              {timeOfDay === 'DAY' ? (
                <>
                  <Sun className="h-3 w-3 text-amber-300" />
                  <span>Ngày</span>
                </>
              ) : (
                <>
                  <Moon className="h-3 w-3 text-indigo-300" />
                  <span>Đêm</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={onCycleTimeScale}
              title="Chuyển tốc độ hoạt ảnh & lượt AI"
              className="inline-flex cursor-pointer items-center gap-0.5 sm:gap-1 rounded border border-slate-600 bg-slate-800 px-1.5 sm:px-2 py-0.5 sm:py-1 font-mono-num text-[10px] sm:text-[11px] font-bold text-slate-100 hover:border-amber-400"
            >
              <FastForward className="h-3 w-3 text-amber-300" />
              {timeScale}x
            </button>
          </div>

          {/* Right: Focus, Audio & Pause (on mobile sits right of center bar cleanly) */}
          <div className="pointer-events-auto flex sm:hidden items-center gap-0.5 rounded-lg border border-slate-700/85 bg-slate-950/92 p-0.5 shrink-0">
            <button
              type="button"
              onClick={onFocusActiveHero}
              title="Focus Camera vào tướng hiện tại [F]"
              aria-label="Focus Camera"
              className="cursor-pointer rounded p-1 text-slate-200 hover:bg-slate-800"
            >
              <Crosshair className="h-3.5 w-3.5 text-amber-300" />
            </button>
            <button
              type="button"
              onClick={onOpenMusic}
              title="Nhạc nền & Chèn nhạc riêng"
              aria-label="Mở thư viện nhạc nền"
              className="cursor-pointer rounded p-1 text-teal-300 hover:bg-slate-800"
            >
              <Music className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onToggleMute}
              aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="cursor-pointer rounded p-1 text-slate-200 hover:bg-slate-800"
            >
              {muted ? <VolumeX className="h-3.5 w-3.5 text-rose-400" /> : <Volume2 className="h-3.5 w-3.5 text-sky-300" />}
            </button>
            <button
              type="button"
              onClick={onTogglePause}
              aria-label="Tạm dừng"
              className="cursor-pointer rounded p-1 text-slate-200 hover:bg-slate-800"
            >
              {screenState === 'paused' ? <Play className="h-3.5 w-3.5 text-amber-300" /> : <Pause className="h-3.5 w-3.5" />}
            </button>
          </div>
        </div>

        {/* Left: Turn Order Timeline */}
        <div
          aria-label="Thứ tự lượt đánh"
          className="pointer-events-auto flex w-full sm:w-auto sm:order-1 sm:max-w-md items-center gap-1 overflow-x-auto rounded-lg border border-slate-700/85 bg-slate-950/92 px-2 py-1.5"
        >
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pr-1 shrink-0">
            Lượt
          </span>
          {turnOrder.slice(0, 6).map((entry, idx) => (
            <div
              key={`${entry.heroId}_${idx}`}
              className={`flex shrink-0 items-center gap-1 rounded border px-1.5 py-0.5 text-[11px] font-semibold ${
                entry.isCurrent
                  ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                  : entry.teamId === 'TEAM_A'
                    ? 'border-sky-500/40 bg-slate-900 text-sky-300'
                    : 'border-rose-500/40 bg-slate-900 text-rose-300'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full ${
                  entry.teamId === 'TEAM_A' ? 'bg-sky-400' : 'bg-rose-400'
                }`}
              />
              <span className="max-w-[56px] truncate">{entry.name}</span>
            </div>
          ))}
        </div>

        {/* Desktop Right: Focus, Audio & Pause */}
        <div className="pointer-events-auto hidden sm:flex sm:order-3 items-center gap-1 rounded-lg border border-slate-700/85 bg-slate-950/92 p-1">
          <button
            type="button"
            onClick={onFocusActiveHero}
            title="Focus Camera vào tướng hiện tại [F]"
            aria-label="Focus Camera"
            className="cursor-pointer rounded p-1.5 text-slate-200 hover:bg-slate-800"
          >
            <Crosshair className="h-4 w-4 text-amber-300" />
          </button>
          <button
            type="button"
            onClick={onOpenMusic}
            title="Nhạc nền & Chèn nhạc riêng"
            aria-label="Mở thư viện nhạc nền"
            className="cursor-pointer rounded p-1.5 text-teal-300 hover:bg-slate-800"
          >
            <Music className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
            className="cursor-pointer rounded p-1.5 text-slate-200 hover:bg-slate-800"
          >
            {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-sky-300" />}
          </button>
          <button
            type="button"
            onClick={onTogglePause}
            aria-label="Tạm dừng"
            className="cursor-pointer rounded p-1.5 text-slate-200 hover:bg-slate-800"
          >
            {screenState === 'paused' ? <Play className="h-4 w-4 text-amber-300" /> : <Pause className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Left Squad Panel: Team A (Desktop lg+) */}
      {screenState === 'playing' && !cinematicBanner && (
        <aside
          aria-label="Đội A Xanh"
          className="pointer-events-auto hidden lg:flex fixed left-2.5 top-16 w-44 flex-col gap-1.5 rounded-xl border border-sky-500/35 bg-slate-950/90 p-2 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1 text-[11px] font-bold text-sky-300">
            <span>ĐỘI A (XANH)</span>
            <span className="font-mono-num">{aliveA}/{teamA.length}</span>
          </div>
          {teamA.map((h) => {
            const def = CHARACTER_DATABASE[h.templateId];
            const badge = getArenaBadgeById(h.badgeId);
            const hpPct = Math.max(0, Math.min(100, (h.currentHp / Math.max(1, h.maxHp)) * 100));
            const isDefeated = h.state === 'Defeated';
            const isHighlighted =
              phase === 'DEPLOY' ? selectedDeployHeroId === h.id : activeHero?.id === h.id;
            const s1 = h.skill1CooldownTurns ?? 0;
            return (
              <button
                key={h.id}
                type="button"
                onClick={() => {
                  if (phase === 'DEPLOY') onSelectDeployHero(h.id);
                }}
                className={`rounded-lg border p-2 text-left transition-colors ${
                  isDefeated
                    ? 'border-slate-800 bg-slate-900/40 opacity-50'
                    : isHighlighted
                      ? 'border-sky-400 bg-sky-950/60'
                      : 'border-slate-800 bg-slate-900/85 hover:border-slate-600'
                } ${phase === 'DEPLOY' ? 'cursor-pointer' : 'cursor-default'}`}
              >
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="flex min-w-0 items-center gap-1 truncate font-bold text-white">
                    <span className="truncate">{h.name}</span>
                    {h.isPlayerControlled ? (
                      <span className="shrink-0 rounded bg-amber-400/20 px-1 py-0.2 text-[9px] font-extrabold text-amber-300">
                        Bạn
                      </span>
                    ) : mode === 'PLAYER_VS_AI' && isThreeVsThreeFormat(matchFormat) ? (
                      <span className="shrink-0 rounded bg-slate-700/80 px-1 py-0.2 text-[9px] font-bold text-slate-300">
                        AI
                      </span>
                    ) : null}
                  </span>
                  <span className="font-mono-num text-[10px] font-bold text-amber-300">
                    MOV {h.moveTiles}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span className="truncate">
                    {def?.roleLabelVi} · Ô {formatGridLabel(h.gridRow, h.gridCol)}
                  </span>
                </div>
                {badge && (
                  <div
                    className={`mt-0.5 truncate text-[10px] font-semibold ${
                      h.badgePermanentlyDisabled || h.badgeConsumed || h.badgeUsed ? 'opacity-60' : ''
                    }`}
                    style={{ color: badge.accentHex }}
                  >
                    ◆ {badge.name}
                    {h.badgeId === 'badge_nhat_ky_ma_phap' ? ` (${h.spellStacks}/3)` : ''}
                    {h.badgeUsed ? ' · Đã dùng' : h.badgeConsumed ? ' · Đã kích' : h.badgePermanentlyDisabled ? ' · Mất' : ''}
                  </div>
                )}
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full bg-sky-400 transition-[width]" style={{ width: `${hpPct}%` }} />
                </div>
                <div className="mt-1 flex items-center justify-between font-mono-num text-[10px]">
                  <span className="text-slate-300">
                    {Math.ceil(h.currentHp)}/{h.maxHp}
                  </span>
                  <span className={s1 === 0 ? 'text-emerald-300' : 'text-amber-300'}>
                    {s1 === 0 ? 'Sẵn sàng' : `CD ${s1}L`}
                  </span>
                </div>
              </button>
            );
          })}
        </aside>
      )}

      {/* Right Squad Panel: Team B (Desktop lg+) */}
      {screenState === 'playing' && !cinematicBanner && (
        <aside
          aria-label="Đội B Đỏ"
          className="pointer-events-auto hidden lg:flex fixed right-2.5 top-16 w-44 flex-col gap-1.5 rounded-xl border border-rose-500/35 bg-slate-950/90 p-2 shadow-xl"
        >
          <div className="flex items-center justify-between border-b border-slate-800 pb-1 text-[11px] font-bold text-rose-300">
            <span>{matchFormat === 'TRAINING' ? 'MỤC TIÊU TẬP' : 'ĐỘI B (ĐỎ)'}</span>
            <span className="font-mono-num">{aliveB}/{teamB.length}</span>
          </div>
          {teamB.map((h) => {
            const def = CHARACTER_DATABASE[h.templateId];
            const badge = getArenaBadgeById(h.badgeId);
            const hpPct = Math.max(0, Math.min(100, (h.currentHp / Math.max(1, h.maxHp)) * 100));
            const isDefeated = h.state === 'Defeated';
            const isHighlighted = activeHero?.id === h.id || lockedTargetId === h.id;
            const s1 = h.skill1CooldownTurns ?? 0;
            return (
              <div
                key={h.id}
                className={`rounded-lg border p-2 transition-colors ${
                  isDefeated
                    ? 'border-slate-800 bg-slate-900/40 opacity-50'
                    : isHighlighted
                      ? 'border-rose-400 bg-rose-950/55'
                      : 'border-slate-800 bg-slate-900/85'
                }`}
              >
                <div className="flex items-center justify-between gap-1 text-xs">
                  <span className="truncate font-bold text-white">{h.name}</span>
                  <span className="font-mono-num text-[10px] font-bold text-amber-300">
                    MOV {h.moveTiles}
                  </span>
                </div>
                <div className="mt-0.5 flex items-center justify-between text-[10px] text-slate-400">
                  <span className="truncate">
                    {def?.roleLabelVi} · Ô {formatGridLabel(h.gridRow, h.gridCol)}
                  </span>
                </div>
                {badge && (
                  <div
                    className={`mt-0.5 truncate text-[10px] font-semibold ${
                      h.badgePermanentlyDisabled || h.badgeConsumed || h.badgeUsed ? 'opacity-60' : ''
                    }`}
                    style={{ color: badge.accentHex }}
                  >
                    ◆ {badge.name}
                    {h.badgeId === 'badge_nhat_ky_ma_phap' ? ` (${h.spellStacks}/3)` : ''}
                  </div>
                )}
                <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
                  <div className="h-full bg-rose-500 transition-[width]" style={{ width: `${hpPct}%` }} />
                </div>
                <div className="mt-1 flex items-center justify-between font-mono-num text-[10px]">
                  <span className="text-slate-300">
                    {Math.ceil(h.currentHp)}/{h.maxHp}
                  </span>
                  <span className={s1 === 0 ? 'text-emerald-300' : 'text-amber-300'}>
                    {s1 === 0 ? 'Sẵn sàng' : `CD ${s1}L`}
                  </span>
                </div>
              </div>
            );
          })}
        </aside>
      )}

      {/* Training Arena Utility Strip */}
      {matchFormat === 'TRAINING' && screenState === 'playing' && !cinematicBanner && (
        <div
          data-testid="training-controls"
          className="pointer-events-auto mx-auto mt-2 flex w-fit max-w-[95vw] flex-wrap items-center justify-center gap-2 rounded-xl border border-emerald-400/50 bg-slate-950/92 px-3 py-1.5 text-xs shadow-lg"
        >
          <span className="font-bold text-emerald-300">Phòng Luyện Tập</span>
          <span className="hidden sm:inline text-slate-400">· Không ảnh hưởng chỉ số</span>
          <button
            type="button"
            data-training-reset="true"
            onClick={onResetTraining}
            className="cursor-pointer rounded-lg bg-emerald-400 px-2.5 py-1 text-[11px] font-extrabold text-slate-950 hover:bg-emerald-300"
          >
            Hồi đầy HP & Chiêu
          </button>
          <button
            type="button"
            onClick={onToggleTrainingDummy}
            className="cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-sky-400"
          >
            {trainingDummyPassive ? 'Mục tiêu: Đứng yên' : 'Mục tiêu: Tự đánh'}
          </button>
          <button
            type="button"
            onClick={onReturnLobby}
            className="cursor-pointer rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1 text-[11px] font-bold text-slate-200 hover:border-amber-400"
          >
            Về Sảnh
          </button>
        </div>
      )}

      {/* Deployment Phase Hint */}
      {phase === 'DEPLOY' && screenState === 'playing' && (
        <div className="mx-auto mt-2 w-fit max-w-[92vw] rounded-lg border border-sky-400/50 bg-slate-950/92 px-3.5 py-1 text-center text-[11px] sm:text-xs font-medium text-sky-200 shadow">
          {isThreeVsThreeFormat(matchFormat) && mode === 'PLAYER_VS_AI'
            ? 'Nhấn vào tướng Đội A để đổi vị trí (cột 1–3) · Bạn điều khiển tướng đã chọn, 2 đồng đội do AI thông minh đảm nhiệm'
            : 'Nhấn vào tướng Đội A để chọn · Click ô xanh (cột 1–3) để đổi vị trí triển khai'}
        </div>
      )}

      {/* Mobile-Game Style Knockout Finisher Banner & Compact Kill Feed */}
      {knockoutBanner && screenState === 'playing' && (
        <div
          key={knockoutBanner.id}
          data-testid="knockout-banner"
          className="eclipse-knockout-banner pointer-events-none fixed top-16 sm:top-20 left-1/2 z-20 -translate-x-1/2 w-[92vw] max-w-md"
        >
          <div
            className={`relative overflow-hidden rounded-xl border-2 px-4 py-2.5 shadow-2xl ${
              knockoutBanner.killerTeamId === 'TEAM_A'
                ? 'border-amber-400 bg-gradient-to-r from-slate-950/96 via-sky-950/95 to-slate-950/96'
                : 'border-rose-500 bg-gradient-to-r from-slate-950/96 via-rose-950/95 to-slate-950/96'
            }`}
          >
            <div className="flex items-center justify-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.2em]">
              <Skull
                className={`h-3.5 w-3.5 ${
                  knockoutBanner.killerTeamId === 'TEAM_A' ? 'text-amber-300' : 'text-rose-400'
                }`}
              />
              <span
                className={
                  knockoutBanner.killerTeamId === 'TEAM_A' ? 'text-amber-300' : 'text-rose-300'
                }
              >
                {knockoutBanner.streakCount >= 3
                  ? 'TRIPLE KILL · QUÉT SẠCH!'
                  : knockoutBanner.streakCount === 2
                    ? 'DOUBLE KILL · HẠ GỤC KÉP!'
                    : 'HẠ GỤC ĐỐI THỦ!'}
              </span>
              <Skull
                className={`h-3.5 w-3.5 ${
                  knockoutBanner.killerTeamId === 'TEAM_A' ? 'text-amber-300' : 'text-rose-400'
                }`}
              />
            </div>

            <div className="mt-1.5 flex items-center justify-center gap-3">
              <div className="flex items-center gap-2 min-w-0">
                {CHARACTER_DATABASE[knockoutBanner.killerTemplateId]?.portraitUrl && (
                  <img
                    src={CHARACTER_DATABASE[knockoutBanner.killerTemplateId]?.portraitUrl}
                    alt={knockoutBanner.killerName}
                    className="h-9 w-9 shrink-0 rounded-full border-2 border-amber-300 object-cover object-top"
                  />
                )}
                <span
                  className={`truncate font-display text-sm font-extrabold ${
                    knockoutBanner.killerTeamId === 'TEAM_A' ? 'text-sky-200' : 'text-rose-300'
                  }`}
                >
                  {knockoutBanner.killerName}
                </span>
              </div>

              <Swords className="h-4 w-4 shrink-0 text-amber-400" />

              <div className="flex items-center gap-2 min-w-0 opacity-85">
                <span
                  className={`truncate font-display text-sm font-bold line-through ${
                    knockoutBanner.victimTeamId === 'TEAM_A' ? 'text-sky-300' : 'text-rose-300'
                  }`}
                >
                  {knockoutBanner.victimName}
                </span>
                {CHARACTER_DATABASE[knockoutBanner.victimTemplateId]?.portraitUrl && (
                  <img
                    src={CHARACTER_DATABASE[knockoutBanner.victimTemplateId]?.portraitUrl}
                    alt={knockoutBanner.victimName}
                    className="h-8 w-8 shrink-0 rounded-full border border-slate-500 grayscale object-cover object-top"
                  />
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {killFeed.length > 0 && screenState === 'playing' && !knockoutBanner && (
        <div className="pointer-events-none fixed top-16 left-1/2 z-10 flex -translate-x-1/2 flex-wrap items-center justify-center gap-1.5">
          {killFeed.map((kf) => (
            <div
              key={kf.id}
              className="flex items-center gap-1.5 rounded-full border border-slate-700/80 bg-slate-950/88 px-2.5 py-0.5 text-[10px] font-bold shadow"
            >
              <span className={kf.killerTeamId === 'TEAM_A' ? 'text-sky-300' : 'text-rose-400'}>
                {kf.killerName}
              </span>
              <Swords className="h-2.5 w-2.5 text-amber-400" />
              <span className={kf.victimTeamId === 'TEAM_A' ? 'text-sky-300/75' : 'text-rose-400/75'}>
                {kf.victimName}
              </span>
            </div>
          ))}
        </div>
      )}

      {/* Cinematic Skill Camera Banner */}
      {cinematicBanner && screenState === 'playing' && (
        <div className="pointer-events-none absolute bottom-6 left-1/2 -translate-x-1/2 w-[90vw] max-w-md rounded-xl border border-amber-400/80 bg-slate-950/92 px-5 py-2.5 text-center shadow-2xl">
          <div className="text-[10px] font-bold uppercase tracking-widest text-amber-300">
            {cinematicBanner.slot === 'PASSIVE'
              ? 'Nội tại kích hoạt'
              : cinematicBanner.slot === 'SKILL_1'
                ? 'Kỹ năng'
                : 'Đòn đánh'}
          </div>
          <div className="mt-0.5 font-display text-base sm:text-lg font-extrabold text-white">
            <span className={cinematicBanner.teamId === 'TEAM_A' ? 'text-sky-300' : 'text-rose-400'}>
              {cinematicBanner.heroName}
            </span>
            <span className="mx-2 text-slate-500">—</span>
            <span className="text-amber-200">{cinematicBanner.skillName}</span>
          </div>
        </div>
      )}

      {/* Tactical Status Hint */}
      {tacticalHint && screenState === 'playing' && !cinematicBanner && (
        <div className="mx-auto mt-2 w-fit rounded-md border border-sky-500/70 bg-slate-950/92 px-3.5 py-1 text-xs font-semibold text-sky-200 shadow">
          {tacticalHint}
        </div>
      )}

      {/* Deployment Bottom Bar */}
      {phase === 'DEPLOY' && screenState === 'playing' && deployHero && (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 w-[96vw] max-w-4xl rounded-xl border border-slate-700/90 bg-slate-950/94 p-3 sm:px-5 sm:py-3 shadow-2xl">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-display text-sm font-extrabold text-sky-300">
                  {deployHero.name}
                </span>
                <span className="text-slate-400">{deployDef?.roleLabelVi}</span>
                <span className="font-mono-num text-amber-300">
                  Ô {formatGridLabel(deployHero.gridRow, deployHero.gridCol)} · MOV {deployHero.moveTiles} ô
                </span>
                {deployBadge && (
                  <span
                    className="inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-2 py-0.5 text-[11px] font-bold"
                    style={{ color: deployBadge.accentHex }}
                  >
                    <Award className="h-3 w-3" />
                    {deployBadge.name} ({deployBadge.shortTag})
                  </span>
                )}
              </div>
              {deployPassive && (
                <p className="mt-1 line-clamp-1 text-[11px] text-slate-300">
                  <strong className="text-purple-300">
                    {deployPassive.isActivePassive ? 'Nội tại (Chủ động)' : 'Nội tại'} · {deployPassive.name}:
                  </strong>{' '}
                  {deployPassive.description}
                </p>
              )}
              {deploySkill1 && (
                <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-300">
                  <strong className="text-amber-200">Kỹ năng · {deploySkill1.name}:</strong>{' '}
                  {deploySkill1.description}
                </p>
              )}
            </div>

            <button
              type="button"
              data-begin-combat="true"
              onClick={onBeginCombat}
              className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 font-display text-sm font-extrabold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98]"
            >
              <Play className="h-4 w-4" />
              Bắt đầu giao tranh
            </button>
          </div>
        </div>
      )}

      {/* AI Turn Indicator */}
      {phase === 'COMBAT' &&
        screenState === 'playing' &&
        !cinematicBanner &&
        activeHero &&
        (!activeHero.isPlayerControlled || mode === 'AI_VS_AI') && (
          <div className="pointer-events-none absolute bottom-4 left-1/2 -translate-x-1/2 rounded-lg border border-slate-700/90 bg-slate-950/92 px-4 py-1.5 text-xs font-semibold text-slate-200 shadow-lg">
            {mode === 'AI_VS_AI'
              ? 'AI Tự Đấu · '
              : activeHero.teamId === 'TEAM_A'
                ? 'Đồng Đội AI · '
                : 'Đối Thủ AI · '}
            <span className={activeHero.teamId === 'TEAM_A' ? 'text-sky-300' : 'text-rose-400'}>
              {activeHero.name}
            </span>{' '}
            đang tính toán chiến thuật...
          </div>
        )}

      {/* Player Tactical Turn Command Bar (Bottom Center — No Virtual Joystick!) */}
      {isPlayerTurn && activeHero && (
        <div className="pointer-events-auto absolute bottom-3 left-1/2 -translate-x-1/2 w-[96vw] max-w-4xl rounded-xl border border-slate-700/90 bg-slate-950/94 p-2.5 sm:px-4 sm:py-2.5 shadow-2xl">
          {/* Top line: Active Hero Status + Board Coordinate + Move Preview */}
          <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-1 border-b border-slate-800 pb-1.5 text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-display font-extrabold text-amber-300">{activeHero.name}</span>
              <span className="font-mono-num text-slate-300">
                HP {Math.ceil(activeHero.currentHp)}/{activeHero.maxHp}
              </span>
              <span className="inline-flex items-center gap-1 font-mono-num text-[11px] text-sky-300">
                <Grid3x3 className="h-3 w-3" />
                Ô {formatGridLabel(activeHero.gridRow, activeHero.gridCol)} · MOV {activeHero.moveTiles} ô
              </span>
              {activeHero.templateId === 'char_koichi' && (
                <span className="rounded border border-sky-500/50 bg-sky-950/60 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-sky-200">
                  Đạn {activeHero.sniperAmmo}/3
                </span>
              )}
              {activeHero.templateId === 'char_alan' && (
                <span className="rounded border border-amber-500/50 bg-amber-950/60 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-200">
                  Long Ấn {activeHero.dragonSeals}/3{(activeHero.dragonProcs ?? 0) > 0 ? ` · +${activeHero.dragonProcs}ST` : ''}
                </span>
              )}
              {activeHero.templateId === 'char_minhy' && (
                <span className="rounded border border-pink-500/50 bg-pink-950/60 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-pink-200">
                  Anh Đào ×{activeHero.sakuraStacks}{activeHero.umbrellaPos ? ' · Ô đã đặt' : ''}
                </span>
              )}
              {activeHero.templateId === 'char_butterfly' && (activeHero.butterflyPursuitStacks ?? 0) > 0 && (
                <span className="rounded border border-cyan-500/50 bg-cyan-950/60 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-cyan-200">
                  Truy kích +{activeHero.butterflyPursuitStacks}
                </span>
              )}
              {activeHero.templateId === 'char_babara' && (
                <span className="rounded border border-yellow-500/50 bg-yellow-950/60 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-yellow-200">
                  Nhịp {(activeHero.babaraCastCount ?? 0) % 3}/3
                </span>
              )}
              {activeHero.statuses.some((s) => s.type === 'MARCHING') && (
                <span className="rounded border border-sky-500/60 bg-sky-950/70 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-sky-200">
                  Hành quân · Tập trung (Miễn CC &amp; Giảm ST)
                </span>
              )}
              {activeHero.templateId === 'char_omega' && (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                    activeHero.omegaMode === 'DEFENSE'
                      ? 'border-cyan-400/70 bg-cyan-950/75 text-cyan-200'
                      : 'border-amber-400/60 bg-amber-950/60 text-amber-200'
                  }`}
                >
                  {activeHero.omegaMode === 'DEFENSE'
                    ? 'Trụ Súng Phòng Thủ (Tầm 3 ô · 2× Giáp)'
                    : 'Chế độ Hủy Diệt (Càn quét & Hất tung)'}
                </span>
              )}
              {activeHero.templateId === 'char_skai' && (
                <span className="rounded border border-sky-400/70 bg-sky-950/75 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-sky-200">
                  Mưa Đạn tiếp theo: {((activeHero.s1CastCount ?? 0) % 3) + 1} ST (Chuỗi {((activeHero.s1CastCount ?? 0) % 3) + 1}/3)
                </span>
              )}
              {activeHero.templateId === 'char_upmax' && activeHero.upmaxTurretPos && (
                <span className="rounded border border-cyan-400/70 bg-cyan-950/75 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-cyan-200">
                  Xe Robot neo tại {formatGridLabel(activeHero.upmaxTurretPos.row, activeHero.upmaxTurretPos.col)}
                </span>
              )}
              {activeHero.templateId === 'char_violet' && (
                <span className="rounded border border-purple-400/70 bg-purple-950/75 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-purple-200">
                  Bí Kíp tiếp theo: {((activeHero.s1CastCount ?? 0) % 3) + 1} ST (Chuỗi {((activeHero.s1CastCount ?? 0) % 3) + 1}/3)
                </span>
              )}
              {activeHero.templateId === 'char_windy' && (
                <span className="rounded border border-emerald-400/70 bg-emerald-950/75 px-1.5 py-0.5 text-[10px] font-bold text-emerald-200">
                  Thì Thầm Của Gió: ≤2 ô Đẩy lùi · ≥3 ô Kéo lại
                </span>
              )}
              {activeHero.templateId === 'char_sakura' && (
                <span className="rounded border border-rose-400/70 bg-rose-950/75 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-rose-200">
                  Ý Chí Thép: +
                  {(activeHero.maxHp - activeHero.currentHp) / Math.max(1, activeHero.maxHp) >= 0.55
                    ? 2
                    : (activeHero.maxHp - activeHero.currentHp) / Math.max(1, activeHero.maxHp) >= 0.25
                      ? 1
                      : 0}{' '}
                  ST (Máu thấp tăng uy lực)
                </span>
              )}
              {activeHero.templateId === 'char_mico' && (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                    activeHero.micoForm === 'FOX'
                      ? 'border-fuchsia-400/70 bg-fuchsia-950/75 text-fuchsia-200'
                      : 'border-pink-400/70 bg-pink-950/75 text-pink-200'
                  }`}
                >
                  {activeHero.micoForm === 'FOX'
                    ? `Dạng Cáo (Đánh gần) · Hồ Ảnh Táp Kích · ${(activeHero.micoSkillCount ?? 0)}/3`
                    : `Dạng Người (Đánh xa) · Tinh Cầu Sương Mai · ${(activeHero.micoSkillCount ?? 0)}/3`}
                </span>
              )}
              {activeHero.templateId === 'char_dolia' && (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                    activeHero.doliaForm === 'MERMAID'
                      ? 'border-cyan-400/80 bg-cyan-950/80 text-cyan-200'
                      : 'border-teal-400/75 bg-teal-950/75 text-teal-200'
                  }`}
                >
                  {activeHero.doliaForm === 'MERMAID'
                    ? 'Dạng Cá (<50% HP) · Sóng Thần Cuồng Nộ (Toàn sân)'
                    : 'Dạng Người (≥50% HP) · Sóng Nước Sắc Bén (Cận chiến)'}
                </span>
              )}
              {activeHero.templateId === 'char_lunala' && (
                <span className="rounded border border-indigo-300/80 bg-slate-900/85 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-indigo-100">
                  Ánh Trăng: Rừng +2 Giáp vĩnh viễn ({(activeHero.lunalaTurnCount ?? 0) % 2}/2) · Khác ×2 hồi HP
                </span>
              )}
              {activeHero.templateId === 'char_teannas' && (
                <span
                  className={`rounded border px-1.5 py-0.5 font-mono-num text-[10px] font-bold ${
                    (activeHero.teannasStacks ?? 0) >= 3
                      ? 'border-amber-300/90 bg-emerald-950/90 text-amber-200'
                      : 'border-emerald-400/75 bg-emerald-950/75 text-emerald-200'
                  }`}
                >
                  {(activeHero.teannasStacks ?? 0) >= 3
                    ? 'Nhất Tiễn Sẵn Sàng! (6 ST Chuẩn · Choáng · Đẩy lùi)'
                    : `Nhất Tiễn Xuyên Tâm: ${activeHero.teannasStacks ?? 0}/3`}
                </span>
              )}
              {activeHero.templateId === 'char_tienquan' && (
                <span className="rounded border border-sky-300/80 bg-slate-900/90 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-200">
                  Kiếm Tiên: {activeHero.tienquanGuardianSwords ?? 0}/3
                  {(activeHero.tienquanAscensionTurns ?? 0) > 0
                    ? ` · Phi Thăng (${activeHero.tienquanAscensionTurns} lượt)`
                    : ''}
                  {activeHero.tienquanBichNguyetActive ? ' · Bích Nguyệt' : ''}
                  {activeHero.tienquanHaiNhatActive ? ' · Hải Nhật' : ''}
                </span>
              )}
              {(activeHero.ravenEyeMarks ?? 0) > 0 && (
                <span className="rounded border border-purple-400/75 bg-purple-950/80 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-purple-200">
                  Mắt Quạ: {activeHero.ravenEyeMarks}/2
                </span>
              )}
              {(activeHero.buddhaSealStacks ?? 0) > 0 && (
                <span className="rounded border border-amber-400/85 bg-amber-950/90 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-200">
                  Ấn Phật Quang: {activeHero.buddhaSealStacks}/5 (-{activeHero.buddhaSealStacks} ST/lượt)
                </span>
              )}
              {activeHero.templateId === 'char_daitien' && (
                <span className="rounded border border-teal-300/85 bg-teal-950/90 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-teal-100">
                  Chữ Cổ: {activeHero.daitienScriptStacks ?? 0}/3
                </span>
              )}
              {(activeHero.daitienDoubleCastCharges ?? 0) > 0 && (
                <span className="rounded border border-amber-300/90 bg-teal-950/90 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-200">
                  Nét Cọ Ban Phúc: ×2 Kỹ năng
                </span>
              )}
              {activeHero.templateId === 'char_vuonglam' && (
                <span className="rounded border border-amber-300/85 bg-slate-900/90 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-200">
                  Kiếm Khí: {activeHero.vuonglamSwordQi ?? 0}/3
                </span>
              )}
              {activeHero.statuses.some((s) => s.type === 'HEAL_BLOCK') && (
                <span className="rounded border border-rose-400/90 bg-rose-950/90 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-rose-200">
                  Cấm hồi máu
                </span>
              )}
              {heroes.some((h) => h.teamId === activeHero.teamId && Boolean(h.taythiBlessedAllyIds?.includes(activeHero.id))) && (
                <span className="rounded border border-teal-300/85 bg-teal-950/90 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-teal-100">
                  Chúc Phúc Mỹ Nhân: +2 HP tối đa
                </span>
              )}
              {(activeHero.cuongChienStacks ?? 0) > 0 && (activeHero.cuongChienTurns ?? 0) > 0 && (
                <span className="rounded border border-emerald-400/80 bg-emerald-950/85 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-emerald-200">
                  Cuồng Chiến +{Math.min(4, (activeHero.cuongChienStacks ?? 0) + 1)} ST ({activeHero.cuongChienTurns} lượt)
                </span>
              )}
              {activeHero.templateId === 'char_payna' && (
                <span className="rounded border border-emerald-400/80 bg-emerald-950/85 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-emerald-200">
                  {(activeHero.passiveIcdTurns ?? 0) > 0
                    ? `Thanh Cao hồi: ${activeHero.passiveIcdTurns} lượt`
                    : 'Thanh Cao sẵn sàng'}
                </span>
              )}
              {activeHero.statuses.some((s) => s.type === 'TIME_REVERSAL_MARK') && (
                <span className="rounded border border-amber-300/85 bg-amber-950/85 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-amber-200">
                  Can Thiệp ×2 ST · +35% KC
                </span>
              )}
              {isShadowCagedActive && (
                <span className="rounded border border-fuchsia-400/80 bg-fuchsia-950/85 px-1.5 py-0.5 font-mono-num text-[10px] font-bold text-fuchsia-200">
                  Quả Cầu Bóng Đêm · Cấm di chuyển
                </span>
              )}
              {activeBadge && (
                <span
                  data-testid="active-hero-badge-tag"
                  className={`inline-flex items-center gap-1 rounded border border-slate-700 bg-slate-900 px-1.5 py-0.5 text-[10px] font-bold ${
                    activeHero.badgePermanentlyDisabled ? 'opacity-50 line-through' : ''
                  }`}
                  style={{ color: activeBadge.accentHex }}
                  title={activeBadge.effectDetail}
                >
                  <Award className="h-3 w-3" />
                  {activeBadge.name}
                  {activeHero.badgeId === 'badge_nhat_ky_ma_phap' ? ` (${activeHero.spellStacks}/3)` : ''}
                </span>
              )}
            </div>

            <div className="text-[11px] text-slate-300">
              {isImmobilizedActive ? (
                <span className="text-amber-300">Đang Bất động (Bất tử) · Nhấn Xong lượt [Space]</span>
              ) : actionMode === 'MOVE' && isParalyzedActive ? (
                <span className="text-yellow-300">Đang Tê liệt · Không thể di chuyển · Chọn Đánh [2] hoặc Kỹ năng [3]</span>
              ) : actionMode === 'MOVE' && !activeHero.hasMovedThisTurn ? (
                movePreview ? (
                  <span className="text-sky-300 font-mono-num">
                    Click để tới ô {formatGridLabel(movePreview.row, movePreview.col)} ({movePreview.distanceTiles} ô)
                  </span>
                ) : (
                  <span>Click ô xanh trên bàn cờ để di chuyển</span>
                )
              ) : actionMode === 'MOVE' && isShadowCagedActive ? (
                <span className="text-fuchsia-300">
                  Bị giam trong Quả Cầu Bóng Đêm · Đòn &gt; 2 ST phá ngục (phản phệ 2 ST)
                </span>
              ) : actionMode === 'PASSIVE' && !pasUsed && pasCd <= 0 ? (
                <span className="text-purple-300">
                  {activeHero.templateId === 'char_ayumi'
                    ? 'Click đồng đội để Hoán đổi vị trí & Hồi +2HP'
                    : activeHero.templateId === 'char_koichi'
                      ? 'Click ô tím để đặt Bom Bẫy chiến thuật'
                      : activeHero.templateId === 'char_omega'
                        ? 'Click ô bất kỳ để Biến Đổi chế độ chiến đấu'
                        : activeHero.templateId === 'char_upmax'
                          ? 'Click ô tím để Nhảy cơ động giữa 2 xe robot (+1 MOV, +40% Né)'
                          : activeHero.templateId === 'char_fishal'
                            ? 'Click hướng thẳng để phóng Nương Hồn Thuật (3 ST + ấn Mắt Quạ)'
                            : activeHero.templateId === 'char_anna'
                              ? 'Click ô bất kỳ để Đảo ngược thời gian (Đầy HP & ×2 ST địch)'
                              : activeHero.umbrellaPos
                              ? 'Click ô Chiếc Ô để Hoán đổi & Bộc phát Anh Đào'
                              : 'Click ô tím để đặt Chiếc Ô Anh Đào'}
                </span>
              ) : !activeHero.hasActedThisTurn ? (
                <span className="text-amber-200">Click mục tiêu hoặc ô vàng để tung kỹ năng</span>
              ) : (
                <span className="text-emerald-300">Đã hành động · Nhấn Xong lượt [Space]</span>
              )}
            </div>
          </div>

          {taythiControlTarget && onTayThiControlDirection && (
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-teal-400/75 bg-teal-950/90 px-2.5 py-1.5 text-xs text-teal-100">
              <span className="font-bold">
                Tuyệt Tình Mỹ Nhân Thủ → {taythiControlTarget.name}: chọn hướng ép đi 2 ô (hoặc bấm ô đích)
              </span>
              <div className="flex flex-wrap items-center gap-1">
                <button
                  type="button"
                  onClick={() => onTayThiControlDirection(-1, 0)}
                  className="cursor-pointer rounded border border-teal-300/80 bg-teal-900 px-2 py-1 font-bold hover:bg-teal-700"
                >
                  ↑ Lên
                </button>
                <button
                  type="button"
                  onClick={() => onTayThiControlDirection(1, 0)}
                  className="cursor-pointer rounded border border-teal-300/80 bg-teal-900 px-2 py-1 font-bold hover:bg-teal-700"
                >
                  ↓ Xuống
                </button>
                <button
                  type="button"
                  onClick={() => onTayThiControlDirection(0, -1)}
                  className="cursor-pointer rounded border border-teal-300/80 bg-teal-900 px-2 py-1 font-bold hover:bg-teal-700"
                >
                  ← Trái
                </button>
                <button
                  type="button"
                  onClick={() => onTayThiControlDirection(0, 1)}
                  className="cursor-pointer rounded border border-teal-300/80 bg-teal-900 px-2 py-1 font-bold hover:bg-teal-700"
                >
                  → Phải
                </button>
                {onCancelTayThiControl && (
                  <button
                    type="button"
                    onClick={onCancelTayThiControl}
                    className="cursor-pointer rounded border border-slate-500 bg-slate-800 px-2 py-1 font-bold text-slate-200 hover:bg-slate-700"
                  >
                    Hủy
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center sm:justify-between sm:gap-2">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <button
                type="button"
                disabled={
                  Boolean(activeHero.hasMovedThisTurn) ||
                  isImmobilizedActive ||
                  isParalyzedActive ||
                  isShadowCagedActive
                }
                onClick={() => onSelectActionMode('MOVE')}
                className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeHero.hasMovedThisTurn || isImmobilizedActive || isParalyzedActive
                    ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                    : actionMode === 'MOVE'
                      ? 'border-sky-300 bg-sky-500 text-slate-950'
                      : 'border-slate-700 bg-slate-900 text-sky-300 hover:border-sky-400'
                }`}
              >
                <Footprints className="h-3.5 w-3.5 shrink-0" />
                <span>Di chuyển [1]</span>
              </button>

              <button
                type="button"
                disabled={Boolean(activeHero.hasActedThisTurn) || isImmobilizedActive}
                onClick={() => onSelectActionMode('BASIC')}
                className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeHero.hasActedThisTurn || isImmobilizedActive
                    ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                    : actionMode === 'BASIC'
                      ? 'border-rose-300 bg-rose-500 text-white'
                      : 'border-slate-700 bg-slate-900 text-rose-300 hover:border-rose-400'
                }`}
              >
                <Swords className="h-3.5 w-3.5 shrink-0" />
                <span>Đánh [2]</span>
              </button>

              <button
                type="button"
                disabled={Boolean(activeHero.hasActedThisTurn) || s1Cd > 0 || isKoichiOutOfAmmo || isImmobilizedActive}
                title={s1Def?.name}
                onClick={() => onSelectActionMode('SKILL_1')}
                className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors ${
                  activeHero.hasActedThisTurn || s1Cd > 0 || isKoichiOutOfAmmo || isImmobilizedActive
                    ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                    : actionMode === 'SKILL_1'
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-slate-700 bg-slate-900 text-amber-300 hover:border-amber-400'
                }`}
              >
                <Shield className="h-3.5 w-3.5 shrink-0" />
                <span>
                  {isKoichiOutOfAmmo
                    ? 'Hết đạn (0/3)'
                    : s1Cd > 0
                      ? `Kỹ năng (${s1Cd})`
                      : 'Kỹ năng [3]'}
                </span>
              </button>

              {hasActivePassive && pasDef && (
                <button
                  type="button"
                  data-testid="active-passive-btn"
                  disabled={pasUsed || pasCd > 0 || isImmobilizedActive}
                  title={pasDef.description}
                  onClick={() => onSelectActionMode('PASSIVE')}
                  className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors ${
                    pasUsed || pasCd > 0 || isImmobilizedActive
                      ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                      : actionMode === 'PASSIVE'
                        ? 'border-purple-300 bg-purple-500 text-white'
                        : 'border-slate-700 bg-slate-900 text-purple-300 hover:border-purple-400'
                  }`}
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {pasCd > 0 ? `Nội tại (${pasCd})` : pasUsed ? 'Nội tại (Đã dùng)' : activePassiveBtnLabel}
                  </span>
                </button>
              )}

              {isActiveBadgeButtonShown && activeBadge && (
                <button
                  type="button"
                  data-testid="active-badge-btn"
                  disabled={!canUseActiveBadge}
                  title={activeBadge.effectDetail}
                  onClick={onActivateActiveBadge}
                  className={`inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border px-2.5 sm:px-3 py-1.5 text-xs font-bold transition-colors ${
                    !canUseActiveBadge
                      ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                      : activeBadge.id === 'badge_sao_doi_ngoi'
                        ? 'border-amber-300 bg-amber-500/20 text-amber-200 hover:bg-amber-400 hover:text-slate-950'
                        : 'border-rose-400 bg-rose-500/20 text-rose-200 hover:bg-rose-500 hover:text-white'
                  }`}
                >
                  <Award className="h-3.5 w-3.5 shrink-0" />
                  <span>
                    {activeHero.badgeUsed
                      ? `${activeBadge.name} (Đã dùng)`
                      : `${activeBadge.name} [${hasActivePassive ? '5' : '4'}]`}
                  </span>
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onEndTurn}
              className="inline-flex min-h-[40px] w-full sm:w-auto cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-emerald-400 bg-emerald-500 px-3 sm:px-4 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-400"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Xong lượt [Space]</span>
            </button>
          </div>
        </div>
      )}

      {/* Pause & Gameover Modal */}
      {(screenState === 'paused' || screenState === 'gameover') && (
        <div className="pointer-events-auto fixed inset-0 z-30 flex items-center justify-center bg-slate-950/82 p-4">
          <div className="w-full max-w-xl rounded-xl border border-slate-700 bg-slate-900 p-5 shadow-2xl">
            <div className="text-center">
              <h2
                className={`font-display text-2xl sm:text-3xl font-extrabold ${
                  screenState === 'paused'
                    ? 'text-white'
                    : winnerTeam === 'TEAM_A'
                      ? 'text-sky-300'
                      : 'text-rose-400'
                }`}
              >
                {screenState === 'paused'
                  ? 'TRẬN ĐẤU TẠM DỪNG'
                  : winnerTeam === 'TEAM_A'
                    ? 'CHIẾN THẮNG — ĐỘI A'
                    : 'THẤT BẠI — ĐỘI B THẮNG'}
              </h2>
              <p className="mt-1 font-mono-num text-xs text-slate-300">
                Vòng {roundNumber} ·{' '}
                {matchFormat === 'TRAINING'
                  ? 'Phòng Luyện Tập (Không tính điểm)'
                  : matchFormat === '1V1'
                    ? 'Quyết đấu 1v1'
                    : matchFormat === 'RANKED_3V3'
                      ? 'Đấu Rank 3v3'
                      : 'Đấu 3v3 Thường'}
              </p>
              {screenState === 'gameover' && matchFormat === 'RANKED_3V3' && (() => {
                const tier = computeRankTier(playerRankPoints);
                const won = winnerTeam === 'TEAM_A';
                return (
                  <div className="mt-2 inline-flex items-center gap-2 rounded-lg border border-amber-400/50 bg-slate-950 px-3 py-1 font-mono-num text-xs font-bold">
                    <span style={{ color: tier.colorHex }}>Hạng {tier.tierName}</span>
                    <span className="text-slate-400">·</span>
                    <span className="text-white">{tier.points} RP</span>
                    <span className={won ? 'text-emerald-300' : 'text-rose-400'}>
                      ({won ? `+${RANKED_WIN_RP} RP` : `-${RANKED_LOSS_RP} RP`})
                    </span>
                  </div>
                );
              })()}
            </div>

            {/* 6-Hero Stats Table */}
            <div className="mt-4 overflow-hidden rounded-lg border border-slate-800 bg-slate-950">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-800 text-[11px] text-slate-400">
                  <tr>
                    <th className="px-3 py-2">Tướng</th>
                    <th className="px-2 py-2 text-right">Hạ gục</th>
                    <th className="px-2 py-2 text-right">Sát thương</th>
                    <th className="px-3 py-2 text-right">Hồi phục</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/70 font-mono-num">
                  {heroes.map((h) => (
                    <tr key={h.id} className={h.state === 'Defeated' ? 'opacity-55' : ''}>
                      <td className="px-3 py-1.5 font-sans font-semibold">
                        <span className={h.teamId === 'TEAM_A' ? 'text-sky-300' : 'text-rose-400'}>
                          {h.name}
                        </span>
                        {h.isPlayerControlled && (
                          <span className="ml-1.5 text-[10px] text-amber-300">(Bạn)</span>
                        )}
                      </td>
                      <td className="px-2 py-1.5 text-right text-white">{h.kills}</td>
                      <td className="px-2 py-1.5 text-right text-rose-300">{Math.round(h.damageDealt)}</td>
                      <td className="px-3 py-1.5 text-right text-emerald-300">{Math.round(h.healingDone)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              {screenState === 'paused' && (
                <button
                  type="button"
                  onClick={onTogglePause}
                  className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-sky-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-sky-400"
                >
                  <Play className="h-4 w-4" />
                  Tiếp tục
                </button>
              )}
              <button
                type="button"
                data-start="true"
                onClick={onRematch}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-amber-300"
              >
                <RotateCcw className="h-4 w-4" />
                Đấu lại
              </button>
              <button
                type="button"
                onClick={onReturnLobby}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-5 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
              >
                <Home className="h-4 w-4" />
                Sảnh chọn tướng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
