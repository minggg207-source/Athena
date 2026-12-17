import React, { useState } from 'react';
import { Box, Eye, RefreshCw, Sparkles } from 'lucide-react';
import { CHARACTER_DATABASE, HERO_LIST } from '../../game/characterDatabase';
import { computeHeroMoveTiles } from '../../game/tacticalEngine';
import type { HeroDisplayMode } from '../../game/types';

export interface LobbyHeroStageProps {
  representativeHeroId: string;
  heroDisplayMode: HeroDisplayMode;
  onSelectHero: (heroId: string) => void;
  onToggleDisplayMode: (mode: HeroDisplayMode) => void;
  onInspectHero: (heroId: string) => void;
}

export const LobbyHeroStage: React.FC<LobbyHeroStageProps> = ({
  representativeHeroId,
  heroDisplayMode,
  onSelectHero,
  onToggleDisplayMode,
  onInspectHero,
}) => {
  const [pickerOpen, setPickerOpen] = useState(false);
  const hero = CHARACTER_DATABASE[representativeHeroId] ?? HERO_LIST[0];
  const accent = `#${hero.palette.primaryHex.toString(16).padStart(6, '0')}`;
  const moveTiles = computeHeroMoveTiles(hero.baseStats.moveSpeed);

  return (
    <section
      aria-label="Tướng đại diện tại sảnh"
      className="relative flex flex-col items-center justify-end lg:h-full lg:items-start lg:justify-end"
    >
      {/* Visual Hero Stage (2.5D Framed Idle Showcase OR Clear Pedestal for Live 3D Hero) */}
      <div className="relative flex w-full max-w-[300px] sm:max-w-[330px] lg:max-w-[340px] flex-col items-center lg:items-start">
        {heroDisplayMode === '2D' ? (
          <div className="eclipse-hero-idle relative w-[210px] sm:w-[250px] lg:w-[275px]">
            {/* Ground Contact Pedestal Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-3 left-1/2 h-5 w-4/5 -translate-x-1/2 rounded-full blur-md"
              style={{ backgroundColor: `${accent}66` }}
            />

            <button
              type="button"
              onClick={() => onInspectHero(hero.id)}
              aria-label={`Xem hồ sơ tướng đại diện ${hero.name}`}
              className="group relative block w-full cursor-pointer rounded-2xl p-[3px] shadow-[0_20px_50px_rgba(0,0,0,0.65)] transition-transform duration-300 hover:scale-[1.02]"
              style={{
                background: `linear-gradient(155deg, #FDE68A 0%, ${accent} 48%, #B45309 85%, #FDE68A 100%)`,
              }}
            >
              <div
                className={`relative aspect-[2/3] w-full overflow-hidden rounded-[13px] ${
                  hero.portraitBgLight ? 'bg-slate-100' : 'bg-slate-950'
                }`}
              >
                {hero.portraitUrl ? (
                  <img
                    src={hero.portraitUrl}
                    alt={`Tướng đại diện ${hero.name}`}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-display text-2xl font-extrabold text-white">
                    {hero.name}
                  </div>
                )}

                <div className="pointer-events-none absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950 via-slate-950/85 to-transparent px-3 pt-12 pb-2.5 text-left">
                  <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200">
                    {hero.roleLabelVi} · HP {hero.baseStats.hpUnits} · MOV {moveTiles} ô
                  </div>
                  <div
                    className="mt-0.5 font-display text-xl sm:text-2xl font-extrabold leading-none drop-shadow"
                    style={{ color: accent }}
                  >
                    {hero.name}
                  </div>
                </div>
              </div>
            </button>
          </div>
        ) : (
          /* 3D Hero Pedestal Caption Overlay (3D Rig renders cleanly above this compact nameplate!) */
          <div className="flex h-[290px] sm:h-[340px] lg:h-[400px] w-full flex-col justify-end pb-1">
            <div className="w-fit rounded-xl border border-slate-600/80 bg-slate-950/88 px-3.5 py-1.5 shadow-xl">
              <div className="text-[10px] font-bold uppercase tracking-wider text-sky-300">
                Mô hình 3D Thời gian thực · {hero.roleLabelVi}
              </div>
              <div className="flex items-baseline gap-2.5">
                <span
                  className="font-display text-lg font-extrabold leading-tight"
                  style={{ color: accent }}
                >
                  {hero.name}
                </span>
                <span className="font-mono-num text-[11px] text-slate-300">
                  HP {hero.baseStats.hpUnits} · MOV {moveTiles} ô
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Quick Controls below Hero (Swap Hero + 2.5D/3D Mode + Full Dossier) */}
        <div className="mt-2.5 flex flex-wrap items-center justify-center lg:justify-start gap-1.5">
          <button
            type="button"
            onClick={() => setPickerOpen((o) => !o)}
            aria-expanded={pickerOpen}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-600/85 bg-slate-950/90 px-3 py-1.5 text-xs font-bold text-slate-100 shadow hover:border-amber-400 hover:text-amber-200 transition-colors"
          >
            <RefreshCw className="h-3.5 w-3.5 text-amber-300" />
            Đổi Tướng
          </button>

          <button
            type="button"
            onClick={() => onToggleDisplayMode(heroDisplayMode === '2D' ? '3D' : '2D')}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-600/85 bg-slate-950/90 px-3 py-1.5 text-xs font-bold text-slate-100 shadow hover:border-sky-400 hover:text-sky-200 transition-colors"
          >
            {heroDisplayMode === '2D' ? (
              <>
                <Box className="h-3.5 w-3.5 text-sky-300" />
                Xem 3D
              </>
            ) : (
              <>
                <Sparkles className="h-3.5 w-3.5 text-amber-300" />
                Xem 2.5D
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => onInspectHero(hero.id)}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-600/85 bg-slate-950/90 px-3 py-1.5 text-xs font-bold text-slate-100 shadow hover:border-sky-400 hover:text-white transition-colors"
          >
            <Eye className="h-3.5 w-3.5 text-slate-300" />
            Chi tiết
          </button>
        </div>

        {/* Inline Quick Hero Selector Popover */}
        {pickerOpen && (
          <div
            role="region"
            aria-label="Chọn nhanh tướng đại diện"
            className="mt-2 w-full max-w-[330px] rounded-xl border border-slate-600/90 bg-slate-950/95 p-2.5 shadow-2xl"
          >
            <div className="mb-2 flex items-center justify-between text-[11px] font-bold text-slate-300">
              <span>CHỌN TƯỚNG ĐẠI DIỆN</span>
              <span className="text-sky-300">Độc lập với bối cảnh</span>
            </div>
            <div className="grid grid-cols-5 gap-1.5">
              {HERO_LIST.map((item) => {
                const selected = item.id === hero.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      onSelectHero(item.id);
                      setPickerOpen(false);
                    }}
                    title={`${item.name} · ${item.roleLabelVi}`}
                    aria-label={`Chọn ${item.name} làm tướng đại diện`}
                    className={`group relative aspect-[2/3] cursor-pointer overflow-hidden rounded-md border-2 transition-transform ${
                      selected
                        ? 'border-amber-400 scale-[1.04]'
                        : 'border-slate-700 hover:border-sky-400'
                    }`}
                  >
                    {item.portraitUrl && (
                      <img
                        src={item.portraitUrl}
                        alt={item.name}
                        className="h-full w-full object-cover"
                        style={{ objectPosition: item.portraitThumbPos ?? '50% 25%' }}
                      />
                    )}
                    <div className="absolute inset-x-0 bottom-0 bg-slate-950/88 px-0.5 py-0.5 text-center text-[9px] font-bold text-white truncate">
                      {item.name}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
};
