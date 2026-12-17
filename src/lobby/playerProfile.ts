import type { ArenaBadgeId, HeroDisplayMode, LobbyBackgroundId, MatchFormat } from '../game/types';

export interface EmblemDefinition {
  id: string;
  name: string;
  subtitle: string;
  description: string;
  accentHex: string;
  crestShape: 'SUN' | 'BLADE' | 'AEGIS' | 'ARCANA';
}

export interface SquadFormationPreset {
  id: string;
  name: string;
  teamIds: [string, string, string];
  note: string;
}

export interface PlayerProfile {
  name: string;
  representativeHeroId: string;
  backgroundId: LobbyBackgroundId;
  heroDisplayMode: HeroDisplayMode;
  equippedEmblemId: string;
  heroArenaBadges: Record<string, ArenaBadgeId | null>;
  formations: SquadFormationPreset[];
  matchesPlayed: number;
  wins: number;
  totalKills: number;
}

export const LOBBY_PROFILE_STORAGE_KEY = 'eclipse_lobby_profile_v1';

export const EMBLEM_CATALOG: EmblemDefinition[] = [
  {
    id: 'emblem_eclipse_vanguard',
    name: 'Ấn Ký Nhật Thực',
    subtitle: 'Cân Bằng Chiến Thuật',
    description: 'Biểu tượng dành cho Chỉ huy dẫn dắt đội hình 4×10 với khả năng công thủ toàn diện.',
    accentHex: '#FACC15',
    crestShape: 'SUN',
  },
  {
    id: 'emblem_crimson_edge',
    name: 'Huy Hiệu Sát Kích',
    subtitle: 'Đột Kích & Dứt Điểm',
    description: 'Ưu tiên nhịp di chuyển linh hoạt để dồn sát thương chủ lực tuyến sau.',
    accentHex: '#FB7185',
    crestShape: 'BLADE',
  },
  {
    id: 'emblem_bastion_guard',
    name: 'Thuẫn Vệ Thành Cổ',
    subtitle: 'Phòng Thủ & Bảo Kê',
    description: 'Giữ vững tuyến trước trên các ô chốt chiến lược cạnh cột đá B4 · C7.',
    accentHex: '#38BDF8',
    crestShape: 'AEGIS',
  },
  {
    id: 'emblem_astral_rune',
    name: 'Phù Văn Tinh Tú',
    subtitle: 'Khống Chế & Hồi Phục',
    description: 'Tối ưu vị trí tầm xa và duy trì nhịp hồi chiêu giữa các lượt đánh.',
    accentHex: '#C084FC',
    crestShape: 'ARCANA',
  },
];

export const DEFAULT_FORMATIONS: SquadFormationPreset[] = [
  {
    id: 'form_vanguard',
    name: 'Trận Phái Nhật Thực',
    teamIds: ['char_alan', 'char_angela', 'char_captain'],
    note: 'Cân bằng: Đấu sĩ tuyến giữa, Trợ thủ hồi phục và Đỡ đòn bọc lót.',
  },
  {
    id: 'form_blitz',
    name: 'Trận Phái Ám Ảnh',
    teamIds: ['char_butterfly', 'char_ayumi', 'char_koichi'],
    note: 'Cơ động cao: Sát thủ áp sát kết hợp Pháp sư hoán đổi và Xạ thủ tầm xa.',
  },
  {
    id: 'form_iron_wall',
    name: 'Trận Phái Thiết Bích',
    teamIds: ['char_akachi', 'char_babara', 'char_minhy'],
    note: 'Kiểm soát khu vực: Tường ô chắn kết hợp khống chế và tạo lá chắn.',
  },
];

export function createDefaultProfile(): PlayerProfile {
  return {
    name: 'Chiến Binh Nhật Thực',
    representativeHeroId: 'char_alan',
    backgroundId: 'fantasy_city_day',
    heroDisplayMode: '2D',
    equippedEmblemId: EMBLEM_CATALOG[0].id,
    heroArenaBadges: {},
    formations: DEFAULT_FORMATIONS.map((f) => ({ ...f, teamIds: [...f.teamIds] as [string, string, string] })),
    matchesPlayed: 0,
    wins: 0,
    totalKills: 0,
  };
}

export function computePlayerProgression(profile: Pick<PlayerProfile, 'matchesPlayed' | 'wins'>): {
  level: number;
  xpCurrent: number;
  xpNext: number;
  title: string;
  winRatePct: number;
} {
  const totalXp = profile.matchesPlayed * 35 + profile.wins * 45;
  const xpPerLevel = 100;
  const level = 1 + Math.floor(totalXp / xpPerLevel);
  const xpCurrent = totalXp % xpPerLevel;
  const winRatePct =
    profile.matchesPlayed > 0 ? Math.round((profile.wins / profile.matchesPlayed) * 100) : 0;

  let title = 'Tân Binh Thành Cổ';
  if (level >= 15) title = 'Thống Soái Nhật Thực';
  else if (level >= 10) title = 'Chiến Tướng Hoàng Kim';
  else if (level >= 5) title = 'Hộ Vệ Chiến Trường';
  else if (level >= 2) title = 'Kỵ Sĩ Ánh Sáng';

  return { level, xpCurrent, xpNext: xpPerLevel, title, winRatePct };
}

export function applyMatchOutcomeToProfile(
  profile: PlayerProfile,
  outcome: { format: MatchFormat; didPlayerWin: boolean; playerKills: number }
): PlayerProfile {
  // Practice room never modifies match or ranked statistics
  if (outcome.format === 'TRAINING') {
    return profile;
  }
  return {
    ...profile,
    matchesPlayed: profile.matchesPlayed + 1,
    wins: profile.wins + (outcome.didPlayerWin ? 1 : 0),
    totalKills: profile.totalKills + Math.max(0, Math.round(outcome.playerKills)),
  };
}

export function loadPlayerProfile(storage?: Pick<Storage, 'getItem'>): PlayerProfile {
  const store =
    storage ?? (typeof window !== 'undefined' && window.localStorage ? window.localStorage : undefined);
  const fallback = createDefaultProfile();
  if (!store) return fallback;
  try {
    const raw = store.getItem(LOBBY_PROFILE_STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerProfile>;
    return {
      ...fallback,
      ...parsed,
      name: typeof parsed.name === 'string' && parsed.name.trim() ? parsed.name.trim().slice(0, 24) : fallback.name,
      heroArenaBadges:
        parsed.heroArenaBadges && typeof parsed.heroArenaBadges === 'object' && !Array.isArray(parsed.heroArenaBadges)
          ? parsed.heroArenaBadges
          : {},
      formations:
        Array.isArray(parsed.formations) && parsed.formations.length > 0
          ? parsed.formations
          : fallback.formations,
      matchesPlayed: Number.isFinite(parsed.matchesPlayed) ? Math.max(0, Number(parsed.matchesPlayed)) : 0,
      wins: Number.isFinite(parsed.wins) ? Math.max(0, Number(parsed.wins)) : 0,
      totalKills: Number.isFinite(parsed.totalKills) ? Math.max(0, Number(parsed.totalKills)) : 0,
    };
  } catch {
    return fallback;
  }
}

export function savePlayerProfile(
  profile: PlayerProfile,
  storage?: Pick<Storage, 'setItem'>
): void {
  const store =
    storage ?? (typeof window !== 'undefined' && window.localStorage ? window.localStorage : undefined);
  if (!store) return;
  try {
    store.setItem(LOBBY_PROFILE_STORAGE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage quota errors
  }
}
