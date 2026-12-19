import React from 'react';
import { Play } from 'lucide-react';

export interface SplashScreenProps {
  onStart: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ onStart }) => {
  return (
    <main className="fixed inset-0 z-30 flex flex-col justify-end overflow-hidden bg-slate-950 select-none">
      {/* Full-bleed Waiting Screen Key Art */}
      <img
        src="/assets/aistudio/Gemini_Generated_Image_jewlhnjewlhnjewl_70bbeb70.webp"
        alt="Đấu trường chiến thuật 3v3"
        className="absolute inset-0 h-full w-full object-cover object-center sm:object-left"
        draggable={false}
      />

      {/* Subtle bottom scrim so Start CTA stays crisp without obscuring top-left emblem or heroes */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-52 bg-gradient-to-t from-slate-950/92 via-slate-950/48 to-transparent"
      />

      {/* Bottom Start Action */}
      <div className="relative z-10 flex flex-col items-center gap-3 px-4 pb-8 sm:pb-11">
        <button
          type="button"
          data-enter-lobby="true"
          onClick={onStart}
          className="inline-flex min-h-[52px] min-w-[220px] cursor-pointer items-center justify-center gap-2.5 rounded-xl border-2 border-amber-200/85 bg-gradient-to-b from-amber-300 via-amber-400 to-amber-500 px-10 py-3.5 font-display text-lg sm:text-xl font-extrabold tracking-wider text-slate-950 shadow-[0_12px_36px_rgba(245,158,11,0.48)] transition-transform hover:brightness-105 active:scale-[0.97] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-300"
        >
          <Play className="h-5 w-5 fill-slate-950" />
          <span>BẮT ĐẦU</span>
        </button>

        <p className="text-center text-xs sm:text-sm font-medium tracking-wide text-slate-200 drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)]">
          Chiến thuật theo lượt 3v3 · Bàn cờ 4×10
        </p>
      </div>
    </main>
  );
};
