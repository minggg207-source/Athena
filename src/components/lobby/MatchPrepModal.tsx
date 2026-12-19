import React, { useState } from 'react';
import { Award, Clock, Copy, MapPin, Moon, Play, Shuffle, Sparkles, Sun, Swords, X } from 'lucide-react';
import { ARENA_BADGE_CATALOG, getArenaBadgeById } from '../../game/badgeDatabase';
import { CHARACTER_DATABASE, HERO_LIST, SKILL_DATABASE } from '../../game/characterDatabase';
import { BATTLE_MAPS, resolveMapTimeOfDay } from '../../game/mapDatabase';
import {
  isThreeVsThreeFormat,
  type ArenaBadgeId,
  type MapTimePreference,
  type MatchFormat,
  type TacticalMatchMode,
} from '../../game/types';
import { computeRankTier, type SquadFormationPreset } from '../../lobby/playerProfile';

export interface MatchPrepModalProps {
  format: MatchFormat;
  intent: 'FIND_MATCH' | 'CREATE_ROOM';
  mode: TacticalMatchMode;
  teamA: [string, string, string];
  teamB: [string, string, string];
  playerControlSlot: 0 | 1 | 2;
  rankPoints?: number;
  duelHeroA: string;
  duelHeroB: string;
  heroArenaBadges: Record<string, ArenaBadgeId | null>;
  teamBBadges: [ArenaBadgeId | null, ArenaBadgeId | null, ArenaBadgeId | null];
  duelBadgeB: ArenaBadgeId | null;
  selectedMapId: string;
  mapTimePref: MapTimePreference;
  formations: SquadFormationPreset[];
  onChangeMode: (next: TacticalMatchMode) => void;
  onChangeTeamA: (next: [string, string, string]) => void;
  onChangeTeamB: (next: [string, string, string]) => void;
  onChangePlayerControlSlot: (slot: 0 | 1 | 2) => void;
  onChangeDuelHeroes: (heroA: string, heroB: string) => void;
  onChangeHeroArenaBadge: (heroId: string, badgeId: ArenaBadgeId | null) => void;
  onChangeTeamBBadge: (index: 0 | 1 | 2, badgeId: ArenaBadgeId | null) => void;
  onChangeDuelBadgeB: (badgeId: ArenaBadgeId | null) => void;
  onChangeMapId: (mapId: string) => void;
  onChangeMapTimePref: (pref: MapTimePreference) => void;
  onLaunchMatch: () => void;
  onClose: () => void;
}

type ActiveSlot = { team: 'A' | 'B'; index: 0 | 1 | 2 };

export const MatchPrepModal: React.FC<MatchPrepModalProps> = ({
  format,
  intent,
  mode,
  teamA,
  teamB,
  playerControlSlot,
  rankPoints = 1000,
  duelHeroA,
  duelHeroB,
  heroArenaBadges,
  teamBBadges,
  duelBadgeB,
  selectedMapId,
  mapTimePref,
  formations,
  onChangeMode,
  onChangeTeamA,
  onChangeTeamB,
  onChangePlayerControlSlot,
  onChangeDuelHeroes,
  onChangeHeroArenaBadge,
  onChangeTeamBBadge,
  onChangeDuelBadgeB,
  onChangeMapId,
  onChangeMapTimePref,
  onLaunchMatch,
  onClose,
}) => {
  const [activeSlot, setActiveSlot] = useState<ActiveSlot>({ team: 'A', index: playerControlSlot });
  const [duelTargetSide, setDuelTargetSide] = useState<'A' | 'B'>('A');
  const [roomCode] = useState(() => `ECL-${Math.floor(1000 + Math.random() * 9000)}`);
  const [copiedCode, setCopiedCode] = useState(false);

  const is3v3 = isThreeVsThreeFormat(format);
  const isRanked = format === 'RANKED_3V3';
  const rankTier = computeRankTier(rankPoints);

  const inspectedHeroId = is3v3
    ? activeSlot.team === 'A'
      ? teamA[activeSlot.index]
      : teamB[activeSlot.index]
    : duelTargetSide === 'A'
      ? duelHeroA
      : duelHeroB;
  const inspectedHero = CHARACTER_DATABASE[inspectedHeroId] ?? HERO_LIST[0];
  const inspectedPassive = SKILL_DATABASE[inspectedHero.skillIds.passive];
  const inspectedSkill = SKILL_DATABASE[inspectedHero.skillIds.skill1];

  const inspectedBadgeId: ArenaBadgeId | null = is3v3
    ? activeSlot.team === 'A'
      ? (heroArenaBadges[inspectedHero.id] ?? null)
      : (teamBBadges[activeSlot.index] ?? null)
    : duelTargetSide === 'A'
      ? (heroArenaBadges[inspectedHero.id] ?? null)
      : duelBadgeB;
  const inspectedBadge = getArenaBadgeById(inspectedBadgeId);

  const handleSetCurrentSlotBadge = (badgeId: ArenaBadgeId | null) => {
    if (is3v3) {
      if (activeSlot.team === 'A') {
        onChangeHeroArenaBadge(inspectedHero.id, badgeId);
      } else {
        onChangeTeamBBadge(activeSlot.index, badgeId);
      }
    } else if (duelTargetSide === 'A') {
      onChangeHeroArenaBadge(inspectedHero.id, badgeId);
    } else {
      onChangeDuelBadgeB(badgeId);
    }
  };

  const handleAssignHero = (heroId: string) => {
    if (!is3v3) {
      if (duelTargetSide === 'A') {
        onChangeDuelHeroes(heroId, duelHeroB);
      } else {
        onChangeDuelHeroes(duelHeroA, heroId);
      }
      return;
    }

    if (activeSlot.team === 'A') {
      const next: [string, string, string] = [...teamA] as [string, string, string];
      const existing = next.indexOf(heroId);
      if (existing !== -1 && existing !== activeSlot.index) {
        next[existing] = next[activeSlot.index];
      }
      next[activeSlot.index] = heroId;
      onChangeTeamA(next);
    } else {
      const next: [string, string, string] = [...teamB] as [string, string, string];
      const existing = next.indexOf(heroId);
      if (existing !== -1 && existing !== activeSlot.index) {
        next[existing] = next[activeSlot.index];
      }
      next[activeSlot.index] = heroId;
      onChangeTeamB(next);
    }
  };

  const handleRandomize = () => {
    const pool = [...HERO_LIST].sort(() => Math.random() - 0.5);
    if (is3v3) {
      onChangeTeamA([pool[0].id, pool[1].id, pool[2].id]);
      onChangeTeamB([pool[3].id, pool[4].id, pool[5].id]);
    } else {
      onChangeDuelHeroes(pool[0].id, pool[1].id);
    }
  };

  const handleCopyCode = () => {
    void navigator.clipboard?.writeText(roomCode).catch(() => undefined);
    setCopiedCode(true);
    window.setTimeout(() => setCopiedCode(false), 1800);
  };

  const titleText =
    format === 'RANKED_3V3'
      ? intent === 'CREATE_ROOM'
        ? 'Phòng Đấu Rank 3v3 · Bàn Cờ 4×10'
        : 'Đấu Rank 3v3 · Xếp Hạng 4×10'
      : format === '3V3'
        ? intent === 'CREATE_ROOM'
          ? 'Tạo Phòng Đấu 3v3 Thường · Bàn Cờ 4×10'
          : 'Tìm Trận 3v3 Thường · Bàn Cờ 4×10'
        : format === '1V1'
          ? intent === 'CREATE_ROOM'
            ? 'Tạo Phòng Đấu 1v1 · Bàn Cờ 4×10'
            : 'Tìm Trận Đấu 1v1 · Bàn Cờ 4×10'
          : 'Phòng Luyện Tập Tự Do · Bàn Cờ 4×10';

  const resolvedRealtimeLabel =
    resolveMapTimeOfDay('REALTIME') === 'DAY' ? 'Ban Ngày' : 'Ban Đêm';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={titleText}
      onClick={onClose}
      className="fixed inset-0 z-40 flex items-center justify-center overflow-y-auto bg-slate-950/88 p-3 sm:p-5"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="my-auto w-full max-w-5xl rounded-2xl border border-slate-600/85 bg-slate-900 p-4 sm:p-5 shadow-2xl"
      >
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/80 pb-3">
          <div>
            <div className={`text-[11px] font-bold uppercase tracking-wider ${isRanked ? 'text-orange-300' : 'text-amber-300'}`}>
              {format === 'TRAINING'
                ? 'Không tính vào thống kê trận đấu'
                : isRanked
                  ? `Xếp hạng hiện tại: ${rankTier.tierName} (${rankTier.points} RP) · Thắng +25 / Thua -15`
                  : intent === 'CREATE_ROOM'
                    ? 'Phòng đấu riêng · Không tính điểm Rank'
                    : 'Đấu 3v3 Thường · Cùng cơ chế Rank 3v3'}
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white">
              {titleText}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {intent === 'CREATE_ROOM' && format !== 'TRAINING' && (
              <button
                type="button"
                onClick={handleCopyCode}
                className="inline-flex min-h-[38px] cursor-pointer items-center gap-2 rounded-lg border border-sky-400/70 bg-slate-950 px-3 py-1.5 font-mono-num text-xs font-bold text-sky-300 hover:bg-slate-800"
              >
                <span>Mã phòng: {roomCode}</span>
                <Copy className="h-3.5 w-3.5" />
                {copiedCode && <span className="text-emerald-300">Đã chép</span>}
              </button>
            )}

            {isRanked ? (
              <div className="rounded-lg border border-orange-400/60 bg-orange-950/50 px-3 py-1.5 text-xs font-bold text-orange-200">
                1 Tướng Điều Khiển + 2 AI vs 3 AI
              </div>
            ) : format !== 'TRAINING' ? (
              <div
                role="radiogroup"
                aria-label="Chế độ điều khiển"
                className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1"
              >
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'PLAYER_VS_AI'}
                  onClick={() => onChangeMode('PLAYER_VS_AI')}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold ${
                    mode === 'PLAYER_VS_AI'
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {is3v3 ? '1 Tướng + 2 AI' : 'Người vs AI'}
                </button>
                <button
                  type="button"
                  role="radio"
                  aria-checked={mode === 'AI_VS_AI'}
                  onClick={() => onChangeMode('AI_VS_AI')}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-xs font-bold ${
                    mode === 'AI_VS_AI'
                      ? 'bg-amber-400 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  AI Tự Đấu
                </button>
              </div>
            ) : null}

            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng chuẩn bị trận"
              className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-rose-400 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-12">
          {/* Left: Selected Team / Duel Slots */}
          <div className="lg:col-span-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-300">
                {is3v3 ? 'Đội hình 3v3' : format === '1V1' ? 'Cặp đấu 1v1' : 'Tướng tập luyện'}
              </span>
              <button
                type="button"
                onClick={handleRandomize}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-xs font-semibold text-slate-200 hover:border-amber-400"
              >
                <Shuffle className="h-3.5 w-3.5" />
                Ngẫu nhiên
              </button>
            </div>

            {is3v3 ? (
              <>
                {formations.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {formations.map((f) => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onChangeTeamA([...f.teamIds] as [string, string, string])}
                        className="cursor-pointer rounded-md border border-slate-700 bg-slate-950 px-2.5 py-1 text-[11px] font-semibold text-slate-200 hover:border-amber-400 hover:text-amber-200"
                      >
                        {f.name}
                      </button>
                    ))}
                  </div>
                )}

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-bold text-sky-400">ĐỘI A (PHE TA · BẠN CHỌN 1 TƯỚNG)</span>
                    <span className="text-slate-400">2 tướng còn lại do AI điều phối</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {teamA.map((heroId, idx) => {
                      const h = CHARACTER_DATABASE[heroId] ?? HERO_LIST[0];
                      const sel = activeSlot.team === 'A' && activeSlot.index === idx;
                      const isMainPilot = (isRanked || mode === 'PLAYER_VS_AI') && playerControlSlot === idx;
                      const slotBadge = getArenaBadgeById(heroArenaBadges[h.id]);
                      return (
                        <div
                          key={`A_${idx}`}
                          onClick={() => {
                            setActiveSlot({ team: 'A', index: idx as 0 | 1 | 2 });
                            if (isRanked || mode === 'PLAYER_VS_AI') {
                              onChangePlayerControlSlot(idx as 0 | 1 | 2);
                            }
                          }}
                          className={`relative aspect-[2/3] cursor-pointer overflow-hidden rounded-lg border-2 text-left transition-all ${
                            sel
                              ? 'border-sky-400 ring-2 ring-sky-400/40'
                              : isMainPilot
                                ? 'border-amber-400/80'
                                : 'border-slate-700 hover:border-sky-400/70'
                          }`}
                        >
                          {h.portraitUrl && (
                            <img
                              src={h.portraitUrl}
                              alt={h.name}
                              className="h-full w-full object-cover"
                              style={{ objectPosition: h.portraitThumbPos ?? '50% 30%' }}
                            />
                          )}
                          <div
                            className={`absolute inset-x-0 top-0 flex items-center justify-between px-1.5 py-0.5 text-[9px] font-extrabold ${
                              isMainPilot
                                ? 'bg-amber-400 text-slate-950'
                                : 'bg-slate-950/90 text-sky-300'
                            }`}
                          >
                            <span>{isMainPilot ? 'BẠN ĐIỀU KHIỂN' : 'ĐỒNG ĐỘI AI'}</span>
                          </div>
                          {slotBadge && (
                            <div
                              className="absolute inset-x-0 top-4 truncate bg-slate-950/88 px-1.5 py-0.5 text-[9px] font-bold"
                              style={{ color: slotBadge.accentHex }}
                            >
                              #{slotBadge.orderNumber} {slotBadge.shortTag}
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-1.5 pt-5 pb-1">
                            <div className="truncate text-xs font-extrabold text-white">{h.name}</div>
                            <div className="truncate text-[10px] text-sky-300">{h.roleLabelVi}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-bold text-rose-400">ĐỘI B (ĐỐI THỦ AI)</span>
                    <span className="text-slate-400">3 AI chiến thuật</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {teamB.map((heroId, idx) => {
                      const h = CHARACTER_DATABASE[heroId] ?? HERO_LIST[0];
                      const sel = activeSlot.team === 'B' && activeSlot.index === idx;
                      const slotBadge = getArenaBadgeById(teamBBadges[idx]);
                      return (
                        <button
                          key={`B_${idx}`}
                          type="button"
                          onClick={() => setActiveSlot({ team: 'B', index: idx as 0 | 1 | 2 })}
                          className={`relative aspect-[2/3] cursor-pointer overflow-hidden rounded-lg border-2 text-left ${
                            sel ? 'border-rose-400 ring-2 ring-rose-400/40' : 'border-slate-700 hover:border-rose-400/70'
                          }`}
                        >
                          {h.portraitUrl && (
                            <img
                              src={h.portraitUrl}
                              alt={h.name}
                              className="h-full w-full object-cover"
                              style={{ objectPosition: h.portraitThumbPos ?? '50% 30%' }}
                            />
                          )}
                          {slotBadge && (
                            <div
                              className="absolute inset-x-0 top-0 truncate bg-slate-950/90 px-1.5 py-0.5 text-[9px] font-bold"
                              style={{ color: slotBadge.accentHex }}
                            >
                              #{slotBadge.orderNumber} {slotBadge.shortTag}
                            </div>
                          )}
                          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-1.5 pt-5 pb-1">
                            <div className="truncate text-xs font-extrabold text-white">{h.name}</div>
                            <div className="truncate text-[10px] text-rose-300">{h.roleLabelVi}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-3">
                {[
                  {
                    side: 'A' as const,
                    label: format === 'TRAINING' ? 'TƯỚNG CỦA BẠN' : 'CHIẾN BINH PHE TA',
                    hero: CHARACTER_DATABASE[duelHeroA] ?? HERO_LIST[0],
                    badge: getArenaBadgeById(heroArenaBadges[duelHeroA]),
                    border: 'border-sky-400',
                  },
                  {
                    side: 'B' as const,
                    label: format === 'TRAINING' ? 'MỤC TIÊU TẬP LUYỆN' : 'ĐỐI THỦ 1V1',
                    hero: CHARACTER_DATABASE[duelHeroB] ?? HERO_LIST[1],
                    badge: getArenaBadgeById(duelBadgeB),
                    border: 'border-rose-400',
                  },
                ].map((slot) => (
                  <button
                    key={slot.side}
                    type="button"
                    onClick={() => setDuelTargetSide(slot.side)}
                    className={`relative aspect-[2/3] cursor-pointer overflow-hidden rounded-xl border-2 text-left ${
                      duelTargetSide === slot.side
                        ? `${slot.border} ring-2 ring-amber-400/40`
                        : 'border-slate-700 hover:border-slate-500'
                    }`}
                  >
                    {slot.hero.portraitUrl && (
                      <img
                        src={slot.hero.portraitUrl}
                        alt={slot.hero.name}
                        className="h-full w-full object-cover"
                        style={{ objectPosition: slot.hero.portraitThumbPos ?? '50% 30%' }}
                      />
                    )}
                    <div className="absolute inset-x-0 top-0 bg-slate-950/88 px-2 py-1 text-[10px] font-bold text-amber-200">
                      <div>{slot.label}</div>
                      {slot.badge && (
                        <div className="truncate text-[9px]" style={{ color: slot.badge.accentHex }}>
                          #{slot.badge.orderNumber} {slot.badge.name}
                        </div>
                      )}
                    </div>
                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-2.5 pt-8 pb-2">
                      <div className="font-display text-base font-extrabold text-white">
                        {slot.hero.name}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {slot.hero.roleLabelVi} · {slot.hero.baseStats.hpUnits} HP
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Selected Hero Quick Skill Summary + Arena Badge Slot (Max 1 per Hero) */}
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3 space-y-2">
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-amber-300">
                  <span>
                    {inspectedHero.name}
                    {inspectedHero.weaponLabelVi ? ` · ${inspectedHero.weaponLabelVi}` : ''}
                  </span>
                  <span className="font-mono-num text-slate-300">{inspectedHero.baseStats.hpUnits} HP</span>
                </div>
                <p className="mt-1 text-[11px] text-slate-300 leading-snug line-clamp-2">
                  <strong className="text-purple-300">
                    {inspectedPassive.isActivePassive ? 'Nội tại (Chủ động)' : 'Nội tại'} · {inspectedPassive.name}:
                  </strong>{' '}
                  {inspectedPassive.description}
                </p>
                <p className="mt-1 text-[11px] text-slate-300 leading-snug line-clamp-2">
                  <strong className="text-amber-200">Kỹ năng · {inspectedSkill.name}:</strong>{' '}
                  {inspectedSkill.description}
                </p>
              </div>

              <div className="border-t border-slate-800 pt-2">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="inline-flex items-center gap-1 font-bold text-amber-300">
                    <Award className="h-3.5 w-3.5" />
                    Huy Hiệu Đấu Trường (01/tướng)
                  </span>
                  <span className="text-[10px] text-slate-400">Chỉ áp dụng Đấu Trường</span>
                </div>
                <select
                  aria-label={`Chọn Huy Hiệu cho ${inspectedHero.name}`}
                  data-testid="matchprep-badge-select"
                  value={inspectedBadgeId ?? ''}
                  onChange={(e) =>
                    handleSetCurrentSlotBadge((e.target.value || null) as ArenaBadgeId | null)
                  }
                  className="mt-1.5 w-full cursor-pointer rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-xs font-semibold text-white focus:border-amber-400 focus:outline-none"
                >
                  <option value="">Không mang Huy Hiệu</option>
                  {ARENA_BADGE_CATALOG.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.orderNumber}. {b.name} [{b.triggerLabelVi}] — {b.shortTag}
                    </option>
                  ))}
                </select>
                {inspectedBadge && (
                  <p
                    className="mt-1 text-[11px] leading-snug"
                    style={{ color: inspectedBadge.accentHex }}
                  >
                    {inspectedBadge.effectDetail}
                  </p>
                )}
              </div>
            </div>
          </div>

          {/* Right: 10-Hero Roster Selector */}
          <div className="lg:col-span-7 flex flex-col justify-between gap-3">
            <div>
              <div className="mb-2 flex items-center justify-between text-xs text-slate-300">
                <span className="font-bold uppercase tracking-wider text-white">
                  Chọn Tướng từ danh sách
                </span>
                <span>
                  Đang chọn cho:{' '}
                  <strong className="text-amber-300">
                    {is3v3
                      ? `Đội ${activeSlot.team} #${activeSlot.index + 1}`
                      : duelTargetSide === 'A'
                        ? 'Phe Ta'
                        : format === 'TRAINING'
                          ? 'Mục tiêu tập luyện'
                          : 'Đối thủ 1v1'}
                  </strong>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                {HERO_LIST.map((h) => {
                  const active = inspectedHeroId === h.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => handleAssignHero(h.id)}
                      className={`group relative aspect-[2/3] cursor-pointer overflow-hidden rounded-lg border-2 text-left transition-transform ${
                        active
                          ? 'border-amber-400 scale-[1.02]'
                          : 'border-slate-700 hover:border-sky-400'
                      }`}
                    >
                      {h.portraitUrl && (
                        <img
                          src={h.portraitUrl}
                          alt={h.name}
                          className="h-full w-full object-cover"
                          style={{ objectPosition: h.portraitThumbPos ?? '50% 25%' }}
                        />
                      )}
                      <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-1.5 pt-6 pb-1">
                        <div className="truncate text-xs font-bold text-white">{h.name}</div>
                        <div className="truncate text-[10px] text-slate-300">
                          {h.roleLabelVi} · {h.baseStats.hpUnits}HP
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Pre-Battle 4x10 Map & Day/Night Selection */}
            <div className="rounded-xl border border-slate-800 bg-slate-950/90 p-3 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-300">
                  <MapPin className="h-3.5 w-3.5" />
                  Chọn Bản Đồ 4×10
                </span>

                <div
                  role="radiogroup"
                  aria-label="Thời gian bản đồ"
                  className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-0.5"
                >
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mapTimePref === 'DAY'}
                    onClick={() => onChangeMapTimePref('DAY')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${
                      mapTimePref === 'DAY'
                        ? 'bg-amber-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Sun className="h-3 w-3" />
                    Ban Ngày
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mapTimePref === 'NIGHT'}
                    onClick={() => onChangeMapTimePref('NIGHT')}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${
                      mapTimePref === 'NIGHT'
                        ? 'bg-indigo-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Moon className="h-3 w-3" />
                    Ban Đêm
                  </button>
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mapTimePref === 'REALTIME'}
                    onClick={() => onChangeMapTimePref('REALTIME')}
                    title={`Tự động theo giờ hệ thống (Hiện tại: ${resolvedRealtimeLabel})`}
                    className={`inline-flex cursor-pointer items-center gap-1 rounded-md px-2 py-1 text-[11px] font-bold ${
                      mapTimePref === 'REALTIME'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'text-slate-300 hover:text-white'
                    }`}
                  >
                    <Clock className="h-3 w-3" />
                    Theo giờ thực
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {BATTLE_MAPS.map((m) => {
                  const selected = selectedMapId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      data-map-option={m.id}
                      onClick={() => onChangeMapId(m.id)}
                      className={`cursor-pointer rounded-lg border px-2.5 py-2 text-left transition-colors ${
                        selected
                          ? 'border-amber-400 bg-slate-900 ring-1 ring-amber-400/50'
                          : 'border-slate-800 bg-slate-900/60 hover:border-slate-600'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ backgroundColor: m.accentCss }}
                          />
                          <span className="truncate text-xs font-extrabold text-white">
                            {m.name}
                          </span>
                        </div>
                        <span className="shrink-0 font-mono-num text-[10px] font-bold text-sky-300">
                          {m.subtitle}
                        </span>
                      </div>
                      <p className="mt-0.5 line-clamp-1 text-[10px] text-slate-400">
                        {m.description}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-800 pt-3">
              <button
                type="button"
                onClick={onClose}
                className="min-h-[44px] cursor-pointer rounded-xl border border-slate-600 bg-slate-800 px-5 py-2 text-sm font-semibold text-slate-200 hover:bg-slate-700"
              >
                Quay lại
              </button>
              <button
                type="button"
                data-start="true"
                onClick={onLaunchMatch}
                className={`inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl px-6 py-2 font-display text-sm font-extrabold text-slate-950 shadow-lg active:scale-[0.98] ${
                  format === 'TRAINING'
                    ? 'bg-emerald-400 hover:bg-emerald-300'
                    : format === '1V1'
                      ? 'bg-sky-400 hover:bg-sky-300'
                      : isRanked
                        ? 'bg-orange-400 hover:bg-orange-300'
                        : 'bg-amber-400 hover:bg-amber-300'
                }`}
              >
                {format === 'TRAINING' ? (
                  <>
                    <Sparkles className="h-4 w-4" />
                    VÀO PHÒNG LUYỆN TẬP
                  </>
                ) : format === '1V1' ? (
                  <>
                    <Play className="h-4 w-4" />
                    BẮT ĐẦU 1V1
                  </>
                ) : isRanked ? (
                  <>
                    <Swords className="h-4 w-4" />
                    BẮT ĐẦU RANK 3V3
                  </>
                ) : (
                  <>
                    <Swords className="h-4 w-4" />
                    BẮT ĐẦU 3V3 THƯỜNG
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
