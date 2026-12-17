import type { LobbyBackgroundId } from '../game/types';

export type BackgroundRenderKind = '2D_PAINTED' | '3D_WORLD';
export type AmbientEffectType = 'SUNBEAMS' | 'FIREFLIES' | 'GOLD_DUST' | 'PETALS' | 'EMBERS' | 'SNOW';

export interface LobbyBackgroundTheme {
  id: LobbyBackgroundId;
  name: string;
  subtitle: string;
  tag: string;
  renderKind: BackgroundRenderKind;
  ambientEffect: AmbientEffectType;
  skyTopCss: string;
  skyBottomCss: string;
  accentHex: string;
  groundTintCss: string;
  sceneClearHex: number;
  fogHex: number;
  sunLightHex: number;
  rimLightHex: number;
}

export const LOBBY_BACKGROUNDS: Record<LobbyBackgroundId, LobbyBackgroundTheme> = {
  fantasy_city_day: {
    id: 'fantasy_city_day',
    name: 'Thành Phố Giả Tưởng',
    subtitle: 'Ban ngày · Ban công đá & tháp pha lê',
    tag: 'Mặc định',
    renderKind: '2D_PAINTED',
    ambientEffect: 'SUNBEAMS',
    skyTopCss: '#38bdf8',
    skyBottomCss: '#bae6fd',
    accentHex: '#FACC15',
    groundTintCss: 'rgba(15, 23, 42, 0.35)',
    sceneClearHex: 0x60a5fa,
    fogHex: 0xbae6fd,
    sunLightHex: 0xfff7ed,
    rimLightHex: 0x38bdf8,
  },
  fantasy_city_night: {
    id: 'fantasy_city_night',
    name: 'Thành Phố Về Đêm',
    subtitle: 'Ánh trăng & đèn lồng phố cổ',
    tag: 'Ban đêm',
    renderKind: '2D_PAINTED',
    ambientEffect: 'FIREFLIES',
    skyTopCss: '#0f172a',
    skyBottomCss: '#1e3a8a',
    accentHex: '#FBBF24',
    groundTintCss: 'rgba(8, 12, 26, 0.45)',
    sceneClearHex: 0x0f172a,
    fogHex: 0x1e293b,
    sunLightHex: 0x93c5fd,
    rimLightHex: 0xf59e0b,
  },
  royal_castle: {
    id: 'royal_castle',
    name: 'Lâu Đài Hoàng Gia',
    subtitle: 'Hoàng hôn sân thượng cẩm thạch',
    tag: 'Hoàng gia',
    renderKind: '2D_PAINTED',
    ambientEffect: 'GOLD_DUST',
    skyTopCss: '#3b82f6',
    skyBottomCss: '#fde68a',
    accentHex: '#F59E0B',
    groundTintCss: 'rgba(24, 18, 12, 0.38)',
    sceneClearHex: 0xf59e0b,
    fogHex: 0xfef3c7,
    sunLightHex: 0xfde68a,
    rimLightHex: 0x60a5fa,
  },
  magic_garden: {
    id: 'magic_garden',
    name: 'Khu Vườn Ma Thuật',
    subtitle: 'Anh đào phát sáng & thác pha lê',
    tag: 'Ma thuật',
    renderKind: '2D_PAINTED',
    ambientEffect: 'PETALS',
    skyTopCss: '#312e81',
    skyBottomCss: '#fbcfe8',
    accentHex: '#F472B6',
    groundTintCss: 'rgba(24, 12, 34, 0.36)',
    sceneClearHex: 0x4c1d95,
    fogHex: 0x701a75,
    sunLightHex: 0xfce7f3,
    rimLightHex: 0x67e8f9,
  },
  ancient_arena: {
    id: 'ancient_arena',
    name: 'Đấu Trường Cổ Đại',
    subtitle: 'Chiến địa Nhật Thực rực lửa',
    tag: 'Đấu trường',
    renderKind: '2D_PAINTED',
    ambientEffect: 'EMBERS',
    skyTopCss: '#1e1b4b',
    skyBottomCss: '#7c2d12',
    accentHex: '#FB923C',
    groundTintCss: 'rgba(12, 10, 24, 0.42)',
    sceneClearHex: 0x1e1b4b,
    fogHex: 0x431407,
    sunLightHex: 0xfdba74,
    rimLightHex: 0x38bdf8,
  },
  winter_city: {
    id: 'winter_city',
    name: 'Thành Phố Mùa Đông',
    subtitle: 'Tuyết rơi thời gian thực · Tháp băng 3D',
    tag: '3D Tuyết',
    renderKind: '3D_WORLD',
    ambientEffect: 'SNOW',
    skyTopCss: '#1e3a5f',
    skyBottomCss: '#cbd5e1',
    accentHex: '#7DD3FC',
    groundTintCss: 'rgba(15, 23, 42, 0.3)',
    sceneClearHex: 0x94b8d8,
    fogHex: 0xdbeafe,
    sunLightHex: 0xe0f2fe,
    rimLightHex: 0x38bdf8,
  },
  live_3d_citadel: {
    id: 'live_3d_citadel',
    name: 'Thế Giới Thành Cổ 3D',
    subtitle: 'Ban công đá & tháp kỳ ảo 3D thời gian thực',
    tag: '3D Live',
    renderKind: '3D_WORLD',
    ambientEffect: 'SUNBEAMS',
    skyTopCss: '#2563eb',
    skyBottomCss: '#bae6fd',
    accentHex: '#38BDF8',
    groundTintCss: 'rgba(15, 23, 42, 0.25)',
    sceneClearHex: 0x7dd3fc,
    fogHex: 0xbae6fd,
    sunLightHex: 0xfff7ed,
    rimLightHex: 0x38bdf8,
  },
};

export const LOBBY_BACKGROUND_LIST: LobbyBackgroundTheme[] = Object.values(LOBBY_BACKGROUNDS);
