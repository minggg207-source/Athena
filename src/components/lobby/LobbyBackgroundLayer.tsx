import React from 'react';
import { LOBBY_BACKGROUND_IMAGES } from '../../lobby/backgroundAssets';
import { LOBBY_BACKGROUNDS } from '../../lobby/backgroundRegistry';
import type { HeroDisplayMode, LobbyBackgroundId } from '../../game/types';

export interface LobbyBackgroundLayerProps {
  backgroundId: LobbyBackgroundId;
  heroDisplayMode: HeroDisplayMode;
  parallaxOffset: { x: number; y: number };
}

const MOTE_SEEDS = [
  { left: '12%', top: '24%', delay: '0s', size: 6 },
  { left: '28%', top: '64%', delay: '1.2s', size: 8 },
  { left: '44%', top: '34%', delay: '2.4s', size: 5 },
  { left: '58%', top: '52%', delay: '0.8s', size: 7 },
  { left: '74%', top: '26%', delay: '3.1s', size: 6 },
  { left: '84%', top: '60%', delay: '1.9s', size: 9 },
  { left: '66%', top: '76%', delay: '4.0s', size: 5 },
  { left: '36%', top: '78%', delay: '2.9s', size: 7 },
];

export const LobbyBackgroundLayer: React.FC<LobbyBackgroundLayerProps> = ({
  backgroundId,
  heroDisplayMode,
  parallaxOffset,
}) => {
  const theme = LOBBY_BACKGROUNDS[backgroundId] ?? LOBBY_BACKGROUNDS.fantasy_city_day;
  const imageUrl = LOBBY_BACKGROUND_IMAGES[backgroundId];
  const is3DWorld = theme.renderKind === '3D_WORLD';

  const tx = Math.max(-14, Math.min(14, parallaxOffset.x * 12));
  const ty = Math.max(-10, Math.min(10, parallaxOffset.y * 8));

  const moteColor =
    theme.ambientEffect === 'PETALS'
      ? '#fda4af'
      : theme.ambientEffect === 'FIREFLIES' || theme.ambientEffect === 'GOLD_DUST'
        ? '#fde68a'
        : theme.ambientEffect === 'EMBERS'
          ? '#fb923c'
          : '#e0f2fe';

  return (
    <div
      aria-hidden="true"
      data-testid="lobby-background-layer"
      data-background-id={backgroundId}
      data-render-kind={theme.renderKind}
      className="pointer-events-none fixed inset-0 overflow-hidden"
      style={{
        // When 2D backdrop + 3D hero is active: z-[1] sits behind the transparent WebGL canvas (z-[2]).
        // When 3D world is active: transparent vignettes sit at z-[3] above the opaque WebGL world (z-[2]).
        zIndex: is3DWorld ? 3 : 1,
        background: is3DWorld
          ? 'transparent'
          : `linear-gradient(180deg, ${theme.skyTopCss} 0%, ${theme.skyBottomCss} 100%)`,
      }}
    >
      {/* 2D High-Resolution Fantasy World Layer */}
      {!is3DWorld && imageUrl && (
        <div
          className="absolute inset-0 transition-transform duration-300 ease-out"
          style={{
            transform: `translate3d(${tx}px, ${ty}px, 0) scale(1.045)`,
          }}
        >
          <img
            src={imageUrl}
            alt=""
            className="h-full w-full object-cover object-center"
          />
        </div>
      )}

      {/* Subtle Atmospheric Sunbeams / Depth Lighting (never obscures architecture) */}
      {!is3DWorld && theme.ambientEffect === 'SUNBEAMS' && (
        <div
          className="absolute inset-0 opacity-35"
          style={{
            background:
              'radial-gradient(circle at 72% 18%, rgba(254, 249, 195, 0.55) 0%, rgba(254, 249, 195, 0) 52%)',
          }}
        />
      )}

      {/* Floating Environment Motes (Petals, Fireflies, Embers, Sunlight Dust) */}
      {!is3DWorld && (
        <div className="absolute inset-0">
          {MOTE_SEEDS.map((m, idx) => (
            <span
              key={idx}
              className="eclipse-mote absolute rounded-full"
              style={{
                left: m.left,
                top: m.top,
                width: `${m.size}px`,
                height: `${theme.ambientEffect === 'PETALS' ? m.size * 0.65 : m.size}px`,
                backgroundColor: moteColor,
                opacity: 0.65,
                animationDelay: m.delay,
              }}
            />
          ))}
        </div>
      )}

      {/* Edge-only Contrast Vignettes for HUD & Mode Readability (center stays bright and crisp) */}
      <div
        className="absolute inset-x-0 top-0 h-28"
        style={{
          background:
            'linear-gradient(180deg, rgba(6, 10, 22, 0.72) 0%, rgba(6, 10, 22, 0.25) 60%, rgba(6, 10, 22, 0) 100%)',
        }}
      />
      <div
        className="absolute inset-x-0 bottom-0 h-28"
        style={{
          background:
            'linear-gradient(0deg, rgba(6, 10, 22, 0.82) 0%, rgba(6, 10, 22, 0.35) 55%, rgba(6, 10, 22, 0) 100%)',
        }}
      />
      {heroDisplayMode === '3D' && !is3DWorld && (
        <div
          className="hidden lg:block absolute inset-y-0 left-0 w-[34%]"
          style={{
            background:
              'radial-gradient(circle at 26% 74%, rgba(10, 15, 30, 0.42) 0%, rgba(10, 15, 30, 0) 62%)',
          }}
        />
      )}
    </div>
  );
};
