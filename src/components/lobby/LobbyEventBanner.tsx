import React, { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import { MODE_CARD_ARTWORK } from '../../lobby/backgroundAssets';
import { LOBBY_BANNERS, type LobbyBannerTarget } from '../../lobby/bannerRegistry';

export interface LobbyEventBannerProps {
  onSelectBannerTarget: (target: LobbyBannerTarget) => void;
}

export const LobbyEventBanner: React.FC<LobbyEventBannerProps> = ({
  onSelectBannerTarget,
}) => {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % LOBBY_BANNERS.length);
    }, 6000);
    return () => window.clearInterval(timer);
  }, []);

  const banner = LOBBY_BANNERS[index];
  const artwork = MODE_CARD_ARTWORK[banner.artKey];

  const handlePrev = () => {
    setIndex((prev) => (prev - 1 + LOBBY_BANNERS.length) % LOBBY_BANNERS.length);
  };

  const handleNext = () => {
    setIndex((prev) => (prev + 1) % LOBBY_BANNERS.length);
  };

  return (
    <section
      aria-label="Banner sự kiện"
      className="relative overflow-hidden rounded-xl border border-slate-600/80 bg-slate-950/90 shadow-xl"
    >
      <div className="relative flex min-h-[108px] sm:min-h-[120px] items-center justify-between gap-3 px-4 py-3 sm:px-5">
        {/* Background Artwork with WCAG Contrast Scrim */}
        <img
          src={artwork}
          alt=""
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center opacity-45 transition-opacity duration-500"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/85 to-slate-950/55"
        />

        {/* Banner Copy */}
        <div className="relative z-10 min-w-0 flex-1 pr-2">
          <div
            className="text-[10px] font-extrabold uppercase tracking-widest"
            style={{ color: banner.accentHex }}
          >
            {banner.kicker}
          </div>
          <h2 className="mt-0.5 truncate font-display text-base sm:text-lg font-extrabold text-white">
            {banner.title}
          </h2>
          <p className="mt-0.5 line-clamp-2 text-xs text-slate-200 max-w-xl">
            {banner.description}
          </p>
        </div>

        {/* CTA & Carousel Controls */}
        <div className="relative z-10 flex shrink-0 flex-col items-end gap-2">
          <button
            type="button"
            onClick={() => onSelectBannerTarget(banner.target)}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg px-3.5 py-1.5 font-display text-xs font-extrabold text-slate-950 shadow-md transition-transform hover:brightness-110 active:scale-[0.98]"
            style={{ backgroundColor: banner.accentHex }}
          >
            <span>{banner.ctaLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Banner trước"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-600/80 bg-slate-900/90 text-slate-200 hover:border-sky-400 hover:text-white"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <div className="flex items-center gap-1">
              {LOBBY_BANNERS.map((b, i) => (
                <button
                  key={b.id}
                  type="button"
                  onClick={() => setIndex(i)}
                  aria-label={`Chọn banner ${i + 1}`}
                  className={`h-1.5 cursor-pointer rounded-full transition-all ${
                    i === index ? 'w-5 bg-amber-300' : 'w-1.5 bg-slate-500 hover:bg-slate-300'
                  }`}
                />
              ))}
            </div>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Banner tiếp theo"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-md border border-slate-600/80 bg-slate-900/90 text-slate-200 hover:border-sky-400 hover:text-white"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
