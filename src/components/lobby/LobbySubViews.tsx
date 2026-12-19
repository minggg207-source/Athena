import React, { useState } from 'react';
import {
  Award,
  Check,
  Edit3,
  Image as ImageIcon,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  Users,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import { ARENA_BADGE_CATALOG, getArenaBadgeById } from '../../game/badgeDatabase';
import { CHARACTER_DATABASE, HERO_LIST } from '../../game/characterDatabase';
import type { ArenaBadgeId, ArenaBadgeTriggerType, HeroDisplayMode, LobbyBackgroundId } from '../../game/types';
import { LOBBY_BACKGROUND_IMAGES } from '../../lobby/backgroundAssets';
import { LOBBY_BACKGROUND_LIST } from '../../lobby/backgroundRegistry';
import {
  computePlayerProgression,
  computeRankTier,
  EMBLEM_CATALOG,
  type PlayerProfile,
  type SquadFormationPreset,
} from '../../lobby/playerProfile';

export const EmblemView: React.FC<{
  equippedEmblemId: string;
  onSelectEmblem: (id: string) => void;
  heroArenaBadges: Record<string, ArenaBadgeId | null>;
  initialHeroId: string;
  onAssignHeroArenaBadge: (heroId: string, badgeId: ArenaBadgeId | null) => void;
  onClose: () => void;
}> = ({
  equippedEmblemId,
  onSelectEmblem,
  heroArenaBadges,
  initialHeroId,
  onAssignHeroArenaBadge,
  onClose,
}) => {
  const [subTab, setSubTab] = useState<'ARENA' | 'COMMANDER'>('ARENA');
  const [triggerFilter, setTriggerFilter] = useState<'ALL' | ArenaBadgeTriggerType>('ALL');
  const [selectedHeroId, setSelectedHeroId] = useState<string>(initialHeroId);

  const activeHero = CHARACTER_DATABASE[selectedHeroId] ?? HERO_LIST[0];
  const equippedArenaBadgeId = heroArenaBadges[activeHero.id] ?? null;
  const equippedArenaBadge = getArenaBadgeById(equippedArenaBadgeId);

  const filteredBadges = ARENA_BADGE_CATALOG.filter(
    (b) => triggerFilter === 'ALL' || b.triggerType === triggerFilter
  );

  return (
    <section
      aria-label="Hệ thống Huy hiệu"
      data-testid="emblem-view"
      className="mx-auto flex max-h-[calc(100vh-140px)] w-full max-w-5xl flex-col rounded-2xl border border-slate-700/80 bg-slate-950/94 p-4 sm:p-5 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-amber-300">
            {subTab === 'ARENA'
              ? 'Kho Huy Hiệu Đấu Trường Atherna (13 Mẫu)'
              : 'Huy Hiệu Chỉ Huy ECLIPSE'}
          </h2>
          <p className="text-xs text-slate-300">
            {subTab === 'ARENA'
              ? 'Chỉ có hiệu lực trong Đấu Trường (3v3 · 1v1 · Luyện tập). Tuyệt đối không áp dụng vào Cốt Truyện. Tối đa 01 Huy Hiệu/tướng.'
              : 'Chọn huy hiệu đại diện phong cách điều phối đội hình của bạn trên hồ sơ cá nhân.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1">
            <button
              type="button"
              onClick={() => setSubTab('ARENA')}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-bold ${
                subTab === 'ARENA'
                  ? 'bg-amber-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Đấu Trường (13)
            </button>
            <button
              type="button"
              onClick={() => setSubTab('COMMANDER')}
              className={`cursor-pointer rounded-md px-3 py-1 text-xs font-bold ${
                subTab === 'COMMANDER'
                  ? 'bg-sky-400 text-slate-950'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Chỉ Huy (4)
            </button>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-sky-400"
          >
            Sảnh chính
          </button>
        </div>
      </div>

      {subTab === 'ARENA' ? (
        <div className="mt-3 flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto pr-1">
          {/* Hero Target Strip + Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-900/90 p-3">
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="font-bold text-sky-300">Đang trang bị cho:</span>
                <span className="font-display font-extrabold text-white">{activeHero.name}</span>
                <span className="text-slate-400">({activeHero.roleLabelVi})</span>
                {equippedArenaBadge ? (
                  <span
                    className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-bold"
                    style={{
                      borderColor: `${equippedArenaBadge.accentHex}88`,
                      color: equippedArenaBadge.accentHex,
                    }}
                  >
                    #{equippedArenaBadge.orderNumber} {equippedArenaBadge.name}
                  </span>
                ) : (
                  <span className="text-[11px] text-slate-400">Chưa gắn Huy Hiệu</span>
                )}
                {equippedArenaBadge && (
                  <button
                    type="button"
                    onClick={() => onAssignHeroArenaBadge(activeHero.id, null)}
                    className="cursor-pointer rounded border border-rose-500/60 bg-rose-950/50 px-2 py-0.5 text-[11px] font-bold text-rose-200 hover:bg-rose-900/70"
                  >
                    Tháo
                  </button>
                )}
              </div>

              <div className="mt-2 flex flex-wrap gap-1.5">
                {HERO_LIST.map((h) => {
                  const badge = getArenaBadgeById(heroArenaBadges[h.id]);
                  const isSel = h.id === activeHero.id;
                  return (
                    <button
                      key={h.id}
                      type="button"
                      onClick={() => setSelectedHeroId(h.id)}
                      className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-[11px] font-bold transition-colors ${
                        isSel
                          ? 'border-amber-400 bg-amber-400/15 text-amber-200'
                          : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-sky-400'
                      }`}
                    >
                      <span>{h.name}</span>
                      {badge && (
                        <span
                          className="font-mono-num text-[10px]"
                          style={{ color: badge.accentHex }}
                        >
                          #{badge.orderNumber}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1">
              {(
                [
                  { id: 'ALL', label: 'Tất cả (13)' },
                  { id: 'PASSIVE', label: 'Bị động (11)' },
                  { id: 'ACTIVE', label: 'Chủ động (2)' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setTriggerFilter(tab.id)}
                  className={`cursor-pointer rounded-md px-2.5 py-1 text-[11px] font-bold ${
                    triggerFilter === tab.id
                      ? 'bg-sky-500 text-slate-950'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* 13 Arena Badges Grid */}
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filteredBadges.map((badge) => {
              const isEquipped = equippedArenaBadgeId === badge.id;
              return (
                <button
                  key={badge.id}
                  type="button"
                  data-arena-badge={badge.id}
                  onClick={() =>
                    onAssignHeroArenaBadge(activeHero.id, isEquipped ? null : badge.id)
                  }
                  className={`flex cursor-pointer flex-col justify-between gap-2 rounded-xl border p-3.5 text-left transition-colors ${
                    isEquipped
                      ? 'border-amber-400 bg-slate-900 ring-1 ring-amber-400/50'
                      : 'border-slate-800 bg-slate-900/75 hover:border-slate-500'
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className="font-mono-num rounded-md border border-white/15 bg-slate-950 px-2 py-0.5 text-xs font-extrabold"
                          style={{ color: badge.accentHex }}
                        >
                          {badge.orderNumber}
                        </span>
                        <span className="truncate font-display text-sm font-extrabold text-white">
                          {badge.name}
                        </span>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-bold ${
                            badge.triggerType === 'ACTIVE'
                              ? 'border-rose-400/60 bg-rose-500/15 text-rose-200'
                              : 'border-sky-400/50 bg-sky-500/10 text-sky-200'
                          }`}
                        >
                          {badge.triggerLabelVi}
                        </span>
                        {isEquipped && (
                          <span className="inline-flex items-center gap-0.5 rounded-md bg-amber-400 px-1.5 py-0.5 text-[10px] font-extrabold text-slate-950">
                            <Check className="h-3 w-3" />
                            Đã gắn
                          </span>
                        )}
                      </div>
                    </div>

                    <div
                      className="mt-1 text-[11px] font-bold"
                      style={{ color: badge.accentHex }}
                    >
                      {badge.shortTag}
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-slate-300">
                      {badge.effectDetail}
                    </p>
                  </div>

                  <div className="flex items-center justify-between border-t border-slate-800/80 pt-1.5 text-[10px] text-slate-400">
                    <span>Phù hợp: {badge.recommendedRoles}</span>
                    <span className="font-bold text-amber-300">
                      {isEquipped ? 'Nhấn để tháo' : `Gắn cho ${activeHero.name}`}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 overflow-y-auto">
          {EMBLEM_CATALOG.map((em) => {
            const active = em.id === equippedEmblemId;
            return (
              <button
                key={em.id}
                type="button"
                onClick={() => onSelectEmblem(em.id)}
                className={`flex cursor-pointer items-start gap-3.5 rounded-xl border p-4 text-left transition-all ${
                  active
                    ? 'border-amber-400 bg-slate-900 ring-1 ring-amber-400/50'
                    : 'border-slate-700/80 bg-slate-900/70 hover:border-slate-500'
                }`}
              >
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/20 bg-slate-950"
                  style={{ color: em.accentHex }}
                >
                  {em.crestShape === 'SUN' && <Sparkles className="h-6 w-6" />}
                  {em.crestShape === 'BLADE' && <Swords className="h-6 w-6" />}
                  {em.crestShape === 'AEGIS' && <Shield className="h-6 w-6" />}
                  {em.crestShape === 'ARCANA' && <Award className="h-6 w-6" />}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-display text-base font-extrabold text-white">
                      {em.name}
                    </span>
                    {active && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-300">
                        <Check className="h-3.5 w-3.5" />
                        Đang trang bị
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold" style={{ color: em.accentHex }}>
                    {em.subtitle}
                  </div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{em.description}</p>
                </div>
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};

export const FormationView: React.FC<{
  formations: SquadFormationPreset[];
  activeTeamA: [string, string, string];
  onApplyFormation: (ids: [string, string, string]) => void;
  onSaveCurrentAsFormation: () => void;
  onStartWithFormation: (ids: [string, string, string]) => void;
  onClose: () => void;
}> = ({
  formations,
  activeTeamA,
  onApplyFormation,
  onSaveCurrentAsFormation,
  onStartWithFormation,
  onClose,
}) => {
  return (
    <section
      aria-label="Trận phái đội hình"
      className="mx-auto w-full max-w-5xl rounded-2xl border border-slate-700/80 bg-slate-950/92 p-5 shadow-2xl"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-sky-300">
            Trận Phái 3v3 · Đội Hình Mẫu
          </h2>
          <p className="text-xs text-slate-300">
            Áp dụng nhanh tổ đội 3 tướng vào hàng chờ 3v3 hoặc lưu đội hình hiện tại của bạn.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSaveCurrentAsFormation}
            className="cursor-pointer rounded-lg border border-sky-400/70 bg-sky-500/15 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-sky-500/25"
          >
            Lưu Đội A hiện tại
          </button>
          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-sky-400"
          >
            Sảnh chính
          </button>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-3">
        {formations.map((form) => {
          const isCurrent =
            form.teamIds[0] === activeTeamA[0] &&
            form.teamIds[1] === activeTeamA[1] &&
            form.teamIds[2] === activeTeamA[2];
          return (
            <div
              key={form.id}
              className={`flex flex-col justify-between gap-3 rounded-xl border p-3.5 ${
                isCurrent
                  ? 'border-amber-400 bg-slate-900'
                  : 'border-slate-700/80 bg-slate-900/75'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h3 className="font-display text-base font-extrabold text-white">{form.name}</h3>
                  {isCurrent && (
                    <span className="text-[11px] font-bold text-amber-300">Đang chọn</span>
                  )}
                </div>
                <p className="mt-1 text-[11px] text-slate-300 leading-snug">{form.note}</p>
                <div className="mt-3 grid grid-cols-3 gap-1.5">
                  {form.teamIds.map((id, i) => {
                    const h = CHARACTER_DATABASE[id] ?? HERO_LIST[0];
                    return (
                      <div
                        key={`${form.id}_${i}`}
                        className="relative aspect-[2/3] overflow-hidden rounded-lg border border-slate-700 bg-slate-950"
                      >
                        {h.portraitUrl && (
                          <img
                            src={h.portraitUrl}
                            alt={h.name}
                            className="h-full w-full object-cover"
                            style={{ objectPosition: h.portraitThumbPos ?? '50% 30%' }}
                          />
                        )}
                        <div className="absolute inset-x-0 bottom-0 bg-slate-950/90 px-1 py-0.5 text-center text-[10px] font-bold text-white truncate">
                          {h.name}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onApplyFormation(form.teamIds)}
                  className="flex-1 cursor-pointer rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-2 text-xs font-bold text-slate-100 hover:border-sky-400"
                >
                  Nạp đội hình
                </button>
                <button
                  type="button"
                  onClick={() => onStartWithFormation(form.teamIds)}
                  className="flex-1 cursor-pointer rounded-lg bg-amber-400 px-2.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
                >
                  Đấu 3v3 ngay
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const ProfileView: React.FC<{
  profile: PlayerProfile;
  onUpdateName: (name: string) => void;
  onSelectHero: (heroId: string) => void;
  onSelectBackground: (bgId: LobbyBackgroundId) => void;
  onClose: () => void;
}> = ({ profile, onUpdateName, onSelectHero, onSelectBackground, onClose }) => {
  const [draftName, setDraftName] = useState(profile.name);
  const prog = computePlayerProgression(profile);
  const rankTier = computeRankTier(profile.rankPoints ?? 1000);
  const repHero = CHARACTER_DATABASE[profile.representativeHeroId] ?? HERO_LIST[0];
  const emblem = EMBLEM_CATALOG.find((e) => e.id === profile.equippedEmblemId) ?? EMBLEM_CATALOG[0];

  const handleSaveName = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draftName.trim();
    if (trimmed) onUpdateName(trimmed.slice(0, 24));
  };

  return (
    <section
      aria-label="Hồ sơ người chơi"
      className="mx-auto w-full max-w-4xl rounded-2xl border border-slate-700/80 bg-slate-950/92 p-5 shadow-2xl"
    >
      <div className="flex items-center justify-between border-b border-slate-800 pb-3">
        <div className="flex items-center gap-3">
          <div className="h-14 w-14 overflow-hidden rounded-xl border-2 border-amber-400 bg-slate-900">
            {repHero.portraitUrl && (
              <img
                src={repHero.portraitUrl}
                alt={repHero.name}
                className="h-full w-full object-cover"
                style={{ objectPosition: repHero.portraitThumbPos ?? '50% 25%' }}
              />
            )}
          </div>
          <div>
            <h2 className="font-display text-xl font-extrabold text-white">{profile.name}</h2>
            <p className="text-xs text-slate-300">
              <span className="font-mono-num font-bold text-amber-300">Lv.{prog.level}</span> ·{' '}
              <span className="font-bold" style={{ color: rankTier.colorHex }}>
                Rank {rankTier.tierName} ({rankTier.points} RP)
              </span>{' '}
              · Huy hiệu: <span style={{ color: emblem.accentHex }}>{emblem.name}</span>
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="cursor-pointer rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-sky-400"
        >
          Sảnh chính
        </button>
      </div>

      {/* Real Stats Grid */}
      <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
        <div className="rounded-xl border border-orange-500/40 bg-slate-900/90 p-3">
          <div className="text-[11px] text-orange-300">Rank 3v3</div>
          <div className="mt-1 font-mono-num text-lg font-extrabold" style={{ color: rankTier.colorHex }}>
            {rankTier.tierName} · {rankTier.points}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
          <div className="text-[11px] text-slate-400">Trận đã đấu</div>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-white">
            {profile.matchesPlayed}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
          <div className="text-[11px] text-slate-400">Số trận thắng</div>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-emerald-300">
            {profile.wins}
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
          <div className="text-[11px] text-slate-400">Tỉ lệ thắng</div>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-sky-300">
            {prog.winRatePct}%
          </div>
        </div>
        <div className="rounded-xl border border-slate-800 bg-slate-900/90 p-3">
          <div className="text-[11px] text-slate-400">Thắng Rank</div>
          <div className="mt-1 font-mono-num text-xl font-extrabold text-amber-300">
            {profile.rankedWins ?? 0}/{profile.rankedMatches ?? 0}
          </div>
        </div>
      </div>

      {/* Rename Form */}
      <form onSubmit={handleSaveName} className="mt-4 flex flex-wrap items-center gap-2">
        <label htmlFor="eclipse-player-name" className="text-xs font-bold text-slate-300">
          Tên chỉ huy:
        </label>
        <input
          id="eclipse-player-name"
          type="text"
          maxLength={24}
          value={draftName}
          onChange={(e) => setDraftName(e.target.value)}
          className="min-w-[200px] flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-sm text-white focus:border-amber-400 focus:outline-none"
        />
        <button
          type="submit"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-amber-400 px-4 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
        >
          <Edit3 className="h-3.5 w-3.5" />
          Lưu tên
        </button>
      </form>

      {/* Quick Hero & World Pickers */}
      <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2">
        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
            Tướng đại diện sảnh
          </div>
          <div className="grid grid-cols-5 gap-1.5">
            {HERO_LIST.map((h) => (
              <button
                key={h.id}
                type="button"
                onClick={() => onSelectHero(h.id)}
                className={`relative aspect-[2/3] cursor-pointer overflow-hidden rounded-lg border-2 ${
                  profile.representativeHeroId === h.id
                    ? 'border-amber-400'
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
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-300">
            Bối cảnh thế giới sảnh
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {LOBBY_BACKGROUND_LIST.map((bg) => (
              <button
                key={bg.id}
                type="button"
                onClick={() => onSelectBackground(bg.id)}
                className={`flex cursor-pointer items-center justify-between rounded-lg border px-3 py-2 text-left text-xs ${
                  profile.backgroundId === bg.id
                    ? 'border-sky-400 bg-sky-500/15 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-600'
                }`}
              >
                <span className="font-bold">{bg.name}</span>
                <span className="text-[11px] text-slate-400">{bg.tag}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

export type LobbyModalKind = 'BACKGROUNDS' | 'SETTINGS' | 'NOTIFICATIONS' | 'FRIENDS' | null;

export const LobbyUtilityModal: React.FC<{
  kind: LobbyModalKind;
  profile: PlayerProfile;
  muted: boolean;
  onToggleMute: () => void;
  onSelectBackground: (id: LobbyBackgroundId) => void;
  onSelectHeroDisplayMode: (mode: HeroDisplayMode) => void;
  onUpdateName: (name: string) => void;
  onCreateRoom3v3: () => void;
  onClose: () => void;
}> = ({
  kind,
  profile,
  muted,
  onToggleMute,
  onSelectBackground,
  onSelectHeroDisplayMode,
  onUpdateName,
  onCreateRoom3v3,
  onClose,
}) => {
  const [nameInput, setNameInput] = useState(profile.name);
  if (!kind) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Tùy chỉnh sảnh chờ"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/88 p-4"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl rounded-2xl border border-slate-600/85 bg-slate-900 p-5 shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-700/80 pb-3">
          <div className="flex items-center gap-2 font-display text-lg font-extrabold text-white">
            <ImageIcon className="h-5 w-5 text-sky-300" />
            <span>
              {kind === 'BACKGROUNDS'
                ? 'Chọn Bối Cảnh Thế Giới Sảnh'
                : kind === 'SETTINGS'
                  ? 'Cài Đặt Sảnh Chờ'
                  : kind === 'NOTIFICATIONS'
                    ? 'Thông Báo Cập Nhật ECLIPSE'
                    : 'Tổ Đội & Phòng Đấu'}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-slate-600 bg-slate-800 text-slate-200 hover:border-amber-400"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {kind === 'BACKGROUNDS' && (
          <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {LOBBY_BACKGROUND_LIST.map((bg) => {
              const active = profile.backgroundId === bg.id;
              const imgUrl = LOBBY_BACKGROUND_IMAGES[bg.id];
              return (
                <button
                  key={bg.id}
                  type="button"
                  data-bg-option={bg.id}
                  onClick={() => onSelectBackground(bg.id)}
                  className={`group relative flex min-h-[94px] cursor-pointer items-end overflow-hidden rounded-xl border-2 p-3 text-left transition-all ${
                    active
                      ? 'border-amber-400 ring-1 ring-amber-400/50'
                      : 'border-slate-700 hover:border-sky-400'
                  }`}
                  style={{
                    background: `linear-gradient(135deg, ${bg.skyTopCss}, ${bg.skyBottomCss})`,
                  }}
                >
                  {imgUrl && (
                    <img
                      src={imgUrl}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0 h-full w-full object-cover opacity-85 transition-transform duration-300 group-hover:scale-105"
                    />
                  )}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/60 to-transparent"
                  />
                  <div className="relative z-10 flex w-full items-end justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                        {bg.tag}
                      </div>
                      <div className="font-display text-sm font-extrabold text-white">{bg.name}</div>
                      <div className="text-[11px] text-slate-300">{bg.subtitle}</div>
                    </div>
                    {active && (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-extrabold text-slate-950">
                        <Check className="h-3 w-3" />
                        Đang dùng
                      </span>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {kind === 'SETTINGS' && (
          <div className="mt-4 space-y-4">
            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-3.5">
              <div>
                <div className="text-sm font-bold text-white">Hiển thị Tướng đại diện</div>
                <div className="text-xs text-slate-400">
                  Chuyển giữa minh họa 2.5D độ nét cao và mô hình 3D thời gian thực
                </div>
              </div>
              <div className="flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 p-1">
                <button
                  type="button"
                  onClick={() => onSelectHeroDisplayMode('2D')}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-bold ${
                    profile.heroDisplayMode === '2D' ? 'bg-amber-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  2.5D
                </button>
                <button
                  type="button"
                  onClick={() => onSelectHeroDisplayMode('3D')}
                  className={`cursor-pointer rounded-md px-3 py-1 text-xs font-bold ${
                    profile.heroDisplayMode === '3D' ? 'bg-sky-400 text-slate-950' : 'text-slate-300'
                  }`}
                >
                  3D Live
                </button>
              </div>
            </div>

            <div className="flex items-center justify-between rounded-xl border border-slate-800 bg-slate-950 p-3.5">
              <div>
                <div className="text-sm font-bold text-white">Âm thanh giao diện & chiến đấu</div>
                <div className="text-xs text-slate-400">Bật hoặc tắt hiệu ứng âm thanh ECLIPSE</div>
              </div>
              <button
                type="button"
                onClick={onToggleMute}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-600 bg-slate-800 px-3.5 py-2 text-xs font-bold text-white hover:border-sky-400"
              >
                {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-sky-300" />}
                {muted ? 'Đang tắt' : 'Đang bật'}
              </button>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
              <input
                type="text"
                maxLength={24}
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                aria-label="Tên người chơi"
                className="flex-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-sm text-white"
              />
              <button
                type="button"
                onClick={() => {
                  if (nameInput.trim()) onUpdateName(nameInput.trim());
                }}
                className="cursor-pointer rounded-lg bg-amber-400 px-4 py-1.5 text-xs font-extrabold text-slate-950"
              >
                Đổi tên
              </button>
            </div>
          </div>
        )}

        {kind === 'NOTIFICATIONS' && (
          <div className="mt-4 space-y-2.5 text-xs text-slate-200">
            <div className="rounded-xl border border-amber-400/40 bg-slate-950 p-3.5">
              <div className="flex items-center gap-1.5 font-bold text-amber-300">
                <Trophy className="h-4 w-4" />
                Sảnh Chờ Thế Giới Giả Tưởng ECLIPSE
              </div>
              <p className="mt-1 text-slate-300 leading-relaxed">
                Hệ thống bối cảnh độc lập cho phép chuyển đổi tự do giữa Thành Phố Ngày, Thành Phố Đêm, Lâu Đài Hoàng Gia, Khu Vườn Ma Thuật và Thế Giới 3D Live.
              </p>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-950 p-3.5">
              <div className="font-bold text-sky-300">Cân bằng chiến đấu 4×10 & Ngày/Đêm thời gian thực</div>
              <p className="mt-1 text-slate-300 leading-relaxed">
                {HERO_LIST.length} tướng sở hữu bộ 3 phần (Đánh thường, Nội tại, 1 Kỹ năng gốc) cùng máu gốc theo vai trò 13 / 14 / 15 và 4 bản đồ chiến thuật Ngày / Đêm.
              </p>
            </div>
          </div>
        )}

        {kind === 'FRIENDS' && (
          <div className="mt-4 space-y-3 text-xs text-slate-300">
            <div className="flex items-center gap-3 rounded-xl border border-slate-800 bg-slate-950 p-3.5">
              <Users className="h-8 w-8 text-sky-300 shrink-0" />
              <div className="flex-1">
                <div className="font-bold text-white">Tạo phòng chia sẻ mã trận</div>
                <p className="mt-0.5 text-slate-300">
                  Mở phòng 3v3 hoặc 1v1 để lấy mã phòng chiến thuật và sắp xếp đội hình ngay lập tức.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onCreateRoom3v3();
                }}
                className="cursor-pointer rounded-lg bg-amber-400 px-3.5 py-2 text-xs font-extrabold text-slate-950 hover:bg-amber-300"
              >
                Tạo phòng 3v3
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
