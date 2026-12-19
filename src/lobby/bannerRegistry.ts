export type LobbyBannerTarget = 'RANKED_3V3' | '3V3' | '1V1' | 'TRAINING' | 'HEROES' | 'WORLDS';

export interface LobbyBannerItem {
  id: string;
  kicker: string;
  title: string;
  description: string;
  ctaLabel: string;
  target: LobbyBannerTarget;
  accentHex: string;
  artKey: 'MODE_3V3' | 'BANNER_DAY_CITADEL' | 'BANNER_GARDEN' | 'WORLD_BOSS';
}

export const LOBBY_BANNERS: LobbyBannerItem[] = [
  {
    id: 'banner_ranked_3v3',
    kicker: 'MÙA GIẢI XẾP HẠNG',
    title: 'Đấu Rank 3v3 · Leo Hạng Chiến Thuật 4×10',
    description: 'Điều khiển 1 tướng chủ lực, phối hợp cùng 2 đồng đội AI thông minh đối đầu 3 AI đối thủ.',
    ctaLabel: 'Đấu Rank 3v3',
    target: 'RANKED_3V3',
    accentHex: '#F97316',
    artKey: 'MODE_3V3',
  },
  {
    id: 'banner_3v3_season',
    kicker: 'CHẾ ĐỘ CHỦ ĐẠO',
    title: 'Đấu Trường 3v3 Thường · Bàn Cờ 4×10',
    description: 'Cơ chế chuẩn 3v3 với đồng đội AI thông minh và 4 bản đồ 4×10 Ngày/Đêm.',
    ctaLabel: 'Vào Đấu 3v3',
    target: '3V3',
    accentHex: '#FACC15',
    artKey: 'MODE_3V3',
  },
  {
    id: 'banner_hero_showcase',
    kicker: 'BỘ SƯU TẬP TƯỚNG',
    title: '15 Chiến Binh Nhật Thực · Hồ Sơ Độc Bản',
    description: 'Khám phá tạo hình mới nhất, kỹ năng chuẩn 3 phần và chọn tướng đại diện tại sảnh.',
    ctaLabel: 'Xem Tướng',
    target: 'HEROES',
    accentHex: '#38BDF8',
    artKey: 'BANNER_DAY_CITADEL',
  },
  {
    id: 'banner_training_grounds',
    kicker: 'RÈN LUYỆN KỸ NĂNG',
    title: 'Phòng Luyện Tập Chiến Thuật Tự Do',
    description: 'Thử nghiệm Đánh thường, Nội tại, Kỹ năng gốc và hồi đầy chỉ số bất kỳ lúc nào.',
    ctaLabel: 'Mở Luyện Tập',
    target: 'TRAINING',
    accentHex: '#F472B6',
    artKey: 'BANNER_GARDEN',
  },
  {
    id: 'banner_world_worlds',
    kicker: 'BỐI CẢNH ĐA THẾ GIỚI',
    title: 'Đổi Bối Cảnh Sảnh Ngày · Đêm · Lâu Đài · 3D',
    description: 'Chuyển đổi tức thì giữa các thế giới giả tưởng mà vẫn giữ nguyên tướng đại diện.',
    ctaLabel: 'Đổi Bối Cảnh',
    target: 'WORLDS',
    accentHex: '#C084FC',
    artKey: 'WORLD_BOSS',
  },
];
