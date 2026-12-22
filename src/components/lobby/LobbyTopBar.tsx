import React from 'react';
import { Bell, Image as ImageIcon, Music, Settings, Users, Volume2, VolumeX } from 'lucide-react';
import { CHARACTER_DATABASE, HERO_LIST } from '../../game/characterDatabase';
import { LOBBY_BACKGROUNDS } from '../../lobby/backgroundRegistry';
import { computePlayerProgression, computeRankTier, type PlayerProfile } from '../../lobby/playerProfile';

export interface LobbyTopBarProps {
  profile: PlayerProfile;
  muted: boolean;
  onToggleMute: () => void;
  onOpenProfile: () => void;
  onOpenBackgroundPicker: () => void;
  onOpenSettings: () => void;
  onOpenNotifications: () => void;
  onOpenFriends: () => void;
  onOpenMusic: () => void;
}

export const LobbyTopBar: React.FC<LobbyTopBarProps> = ({
  profile,
  muted,
  onToggleMute,
  onOpenProfile,
  onOpenBackgroundPicker,
  onOpenSettings,
  onOpenNotifications,
  onOpenFriends,
  onOpenMusic,
}) => {
  const repHero = CHARACTER_DATABASE[profile.representativeHeroId] ?? HERO_LIST[0];
  const prog = computePlayerProgression(profile);
  const rankTier = computeRankTier(profile.rankPoints ?? 1000);
  const bgTheme = LOBBY_BACKGROUNDS[profile.backgroundId] ?? LOBBY_BACKGROUNDS.fantasy_city_day;

  return (
    <header className="relative z-20 mx-auto flex w-full max-w-[1440px] flex-wrap items-center justify-between gap-2 px-3 pt-2.5 sm:px-6 sm:pt-3">
      {/* Left: Real Player Identity + Brand Emblem */}
      <div className="flex items-center gap-2.5 sm:gap-3.5">
        <button
          type="button"
          onClick={onOpenProfile}
          aria-label={`Hồ sơ người chơi ${profile.name}`}
          className="group flex min-h-[44px] cursor-pointer items-center gap-2.5 rounded-xl border border-slate-600/80 bg-slate-950/88 pr-3.5 pl-1.5 py-1 text-left shadow-lg hover:border-amber-400 transition-colors"
        >
          <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-amber-400/75 bg-slate-900">
            {repHero.portraitUrl ? (
              <img
                src={repHero.portraitUrl}
                alt={repHero.name}
                className="h-full w-full object-cover"
                style={{ objectPosition: repHero.portraitThumbPos ?? '50% 25%' }}
              />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-xs font-extrabold text-amber-300">
                {repHero.name.slice(0, 2)}
              </div>
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="max-w-[130px] sm:max-w-[190px] truncate font-display text-sm font-extrabold text-white group-hover:text-amber-300">
                {profile.name}
              </span>
              <span className="font-mono-num text-[11px] font-bold text-amber-300">
                Lv.{prog.level}
              </span>
            </div>
            <div className="text-[11px] text-slate-300 truncate">
              <span className="font-bold" style={{ color: rankTier.colorHex }}>
                {rankTier.tierName} ({rankTier.points} RP)
              </span>{' '}
              · <span className="text-sky-300 font-mono-num">{HERO_LIST.length}/{HERO_LIST.length} Tướng</span>
            </div>
          </div>
        </button>

        {/* ECLIPSE Wordmark (Compact) */}
        <div className="hidden md:flex items-center gap-2 pl-1">
          <svg width="26" height="26" viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <circle cx="24" cy="24" r="20" stroke="#38BDF8" strokeWidth="2.5" />
            <circle cx="24" cy="24" r="14" fill="#0F172A" stroke="#FACC15" strokeWidth="2" />
            <path d="M29 13A12 12 0 1 0 29 35A9.5 9.5 0 1 1 29 13Z" fill="#FACC15" />
            <circle cx="32" cy="24" r="2.6" fill="#38BDF8" />
          </svg>
          <div>
            <div className="font-display text-sm font-extrabold tracking-widest text-white leading-none">
              ECLIPSE
            </div>
            <div className="text-[10px] font-medium text-slate-300">
              Chiến Trường 4×10
            </div>
          </div>
        </div>
      </div>

      {/* Right: Functional Utility Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2">
        <button
          type="button"
          onClick={onOpenBackgroundPicker}
          aria-label="Đổi bối cảnh sảnh"
          title="Chuyển đổi bối cảnh thế giới"
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-600/80 bg-slate-950/88 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-slate-100 shadow hover:border-sky-400 hover:text-sky-200 transition-colors"
        >
          <ImageIcon className="h-4 w-4 text-sky-300 shrink-0" />
          <span className="hidden sm:inline">{bgTheme.name}</span>
          <span className="sm:hidden">Bối cảnh</span>
        </button>

        <button
          type="button"
          onClick={onOpenFriends}
          aria-label="Bạn bè và Tổ đội"
          title="Bạn bè & Tổ đội"
          className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-slate-600/80 bg-slate-950/88 px-2.5 text-slate-200 shadow hover:border-sky-400 hover:text-white transition-colors"
        >
          <Users className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onOpenNotifications}
          aria-label="Thông báo"
          title="Thông báo"
          className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-slate-600/80 bg-slate-950/88 px-2.5 text-slate-200 shadow hover:border-amber-400 hover:text-white transition-colors"
        >
          <Bell className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={onOpenMusic}
          aria-label="Mở thư viện nhạc nền và chèn nhạc"
          title="Nhạc nền & Chèn nhạc riêng"
          data-testid="lobby-music-btn"
          className="inline-flex min-h-[40px] cursor-pointer items-center gap-1.5 rounded-lg border border-teal-500/60 bg-slate-950/88 px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-teal-200 shadow hover:border-amber-400 hover:text-amber-200 transition-colors"
        >
          <Music className="h-4 w-4 text-teal-300 shrink-0" />
          <span className="hidden sm:inline">Nhạc</span>
        </button>

        <button
          type="button"
          onClick={onToggleMute}
          aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
          className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-slate-600/80 bg-slate-950/88 px-2.5 text-slate-200 shadow hover:border-sky-400 hover:text-white transition-colors"
        >
          {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-sky-300" />}
        </button>

        <button
          type="button"
          onClick={onOpenSettings}
          aria-label="Cài đặt sảnh chờ"
          title="Cài đặt"
          className="inline-flex min-h-[40px] min-w-[40px] cursor-pointer items-center justify-center rounded-lg border border-slate-600/80 bg-slate-950/88 px-2.5 text-slate-200 shadow hover:border-amber-400 hover:text-white transition-colors"
        >
          <Settings className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
};
