import React from 'react';
import { Crosshair, Lock, PlusCircle, Search, ShieldAlert, Sparkles, Swords } from 'lucide-react';
import { MODE_CARD_ARTWORK } from '../../lobby/backgroundAssets';
import { LOBBY_MODES, type LobbyModeCardConfig, type LobbyModeId } from '../../lobby/modeRegistry';

export interface LobbyModeGridProps {
  selectedModeId: LobbyModeId;
  onHoverOrSelect: (modeId: LobbyModeId) => void;
  onStart3v3Flow: (intent: 'FIND_MATCH' | 'CREATE_ROOM') => void;
  onStart1v1Flow: (intent: 'FIND_MATCH' | 'CREATE_ROOM') => void;
  onStartTrainingFlow: () => void;
  onLockedModeClick: (mode: LobbyModeCardConfig) => void;
}

export const LobbyModeGrid: React.FC<LobbyModeGridProps> = ({
  selectedModeId,
  onHoverOrSelect,
  onStart3v3Flow,
  onStart1v1Flow,
  onStartTrainingFlow,
  onLockedModeClick,
}) => {
  const featured = LOBBY_MODES.find((m) => m.id === 'MODE_3V3')!;
  const secondaryActive = LOBBY_MODES.filter((m) => m.id === 'MODE_1V1' || m.id === 'MODE_TRAINING');
  const comingSoon = LOBBY_MODES.filter((m) => m.status === 'COMING_SOON');

  const isFeaturedSelected = selectedModeId === featured.id;

  return (
    <section aria-label="Chế độ chơi ECLIPSE" className="flex flex-col gap-3">
      {/* Primary Featured Card: ĐẤU 3V3 */}
      <div
        onMouseEnter={() => onHoverOrSelect(featured.id)}
        className={`group relative overflow-hidden rounded-2xl border-2 bg-slate-950/92 shadow-2xl transition-all duration-200 ${
          isFeaturedSelected
            ? 'border-amber-400 shadow-[0_0_28px_rgba(250,204,21,0.28)]'
            : 'border-amber-400/75 hover:border-amber-300'
        }`}
      >
        <img
          src={MODE_CARD_ARTWORK[featured.artKey]}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-55 transition-transform duration-500 group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/82 to-slate-950/45"
        />

        <div className="relative z-10 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0 max-w-lg">
            <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-widest text-amber-300">
              <Swords className="h-3.5 w-3.5" />
              <span>Chế độ chủ đạo · 3v3 Chiến Thuật</span>
            </div>
            <h2 className="mt-1 font-display text-2xl sm:text-3xl font-extrabold tracking-wide text-white">
              {featured.title}
            </h2>
            <p className="mt-1 text-xs sm:text-sm text-slate-200 leading-relaxed">
              {featured.description}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            <button
              type="button"
              data-mode-action="3v3-find"
              onClick={() => {
                onHoverOrSelect(featured.id);
                onStart3v3Flow('FIND_MATCH');
              }}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl bg-amber-400 px-5 py-2.5 font-display text-sm font-extrabold text-slate-950 shadow-lg hover:bg-amber-300 active:scale-[0.98] transition-all"
            >
              <Search className="h-4 w-4" />
              {featured.primaryActionLabel}
            </button>
            <button
              type="button"
              data-mode-action="3v3-room"
              onClick={() => {
                onHoverOrSelect(featured.id);
                onStart3v3Flow('CREATE_ROOM');
              }}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-amber-300/80 bg-slate-950/85 px-4 py-2.5 font-display text-sm font-bold text-amber-200 hover:bg-slate-900 hover:text-white transition-colors"
            >
              <PlusCircle className="h-4 w-4" />
              {featured.secondaryActionLabel}
            </button>
          </div>
        </div>
      </div>

      {/* Row 2: Active Secondary Modes (ĐẤU 1V1 & PHÒNG LUYỆN TẬP) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {secondaryActive.map((mode) => {
          const isSelected = selectedModeId === mode.id;
          const isDuel = mode.id === 'MODE_1V1';
          return (
            <div
              key={mode.id}
              onMouseEnter={() => onHoverOrSelect(mode.id)}
              className={`group relative overflow-hidden rounded-xl border bg-slate-950/92 p-3.5 shadow-xl transition-all duration-200 hover:-translate-y-0.5 ${
                isSelected
                  ? 'border-sky-400 ring-1 ring-sky-400/50'
                  : 'border-slate-600/80 hover:border-sky-400/80'
              }`}
            >
              <img
                src={MODE_CARD_ARTWORK[mode.artKey]}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-35 transition-transform duration-500 group-hover:scale-[1.04]"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-slate-950/60"
              />

              <div className="relative z-10 flex h-full flex-col justify-between gap-3">
                <div>
                  <div
                    className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                    style={{ color: mode.accentHex }}
                  >
                    {isDuel ? <Crosshair className="h-3.5 w-3.5" /> : <Sparkles className="h-3.5 w-3.5" />}
                    <span>{mode.subtitle}</span>
                  </div>
                  <h3 className="mt-0.5 font-display text-lg font-extrabold text-white">
                    {mode.title}
                  </h3>
                  <p className="mt-0.5 text-xs text-slate-300 leading-snug">{mode.description}</p>
                </div>

                {isDuel ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      data-mode-action="1v1-find"
                      onClick={() => {
                        onHoverOrSelect(mode.id);
                        onStart1v1Flow('FIND_MATCH');
                      }}
                      className="inline-flex min-h-[40px] flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-sky-400 px-3 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-sky-300 transition-colors"
                    >
                      <Search className="h-3.5 w-3.5" />
                      {mode.primaryActionLabel}
                    </button>
                    <button
                      type="button"
                      data-mode-action="1v1-room"
                      onClick={() => {
                        onHoverOrSelect(mode.id);
                        onStart1v1Flow('CREATE_ROOM');
                      }}
                      className="inline-flex min-h-[40px] cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-sky-400/70 bg-slate-900/90 px-3 py-1.5 text-xs font-bold text-sky-200 hover:bg-slate-800 transition-colors"
                    >
                      <PlusCircle className="h-3.5 w-3.5" />
                      {mode.secondaryActionLabel}
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    data-mode-action="training-enter"
                    onClick={() => {
                      onHoverOrSelect(mode.id);
                      onStartTrainingFlow();
                    }}
                    className="inline-flex min-h-[40px] w-full cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-emerald-400 px-3.5 py-1.5 text-xs font-extrabold text-slate-950 hover:bg-emerald-300 transition-colors"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {mode.primaryActionLabel}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 3: Locked Coming Soon Modes (BOSS THẾ GIỚI & ĐẤU TRƯỜNG ATHENA) */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        {comingSoon.map((mode) => (
          <button
            key={mode.id}
            type="button"
            data-mode-coming-soon={mode.id}
            onClick={() => onLockedModeClick(mode)}
            className="group relative flex min-h-[96px] cursor-not-allowed items-center justify-between gap-3 overflow-hidden rounded-xl border border-slate-700/80 bg-slate-950/90 p-3.5 text-left opacity-90 hover:border-slate-500 transition-colors"
          >
            <img
              src={MODE_CARD_ARTWORK[mode.artKey]}
              alt=""
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-40 grayscale-[25%]"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/82 to-slate-950/65"
            />

            <div className="relative z-10 min-w-0 flex-1">
              <div
                className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"
                style={{ color: mode.accentHex }}
              >
                <ShieldAlert className="h-3 w-3" />
                <span>{mode.subtitle}</span>
              </div>
              <div className="mt-0.5 truncate font-display text-base font-extrabold text-slate-100">
                {mode.title}
              </div>
              <div className="mt-0.5 line-clamp-1 text-[11px] text-slate-300">
                {mode.description}
              </div>
            </div>

            <div className="relative z-10 flex shrink-0 items-center gap-1.5 rounded-lg border border-slate-600/90 bg-slate-900/95 px-2.5 py-1.5 text-[11px] font-extrabold tracking-wider text-slate-300">
              <Lock className="h-3.5 w-3.5 text-amber-300" />
              <span>COMING SOON</span>
            </div>
          </button>
        ))}
      </div>
    </section>
  );
};
