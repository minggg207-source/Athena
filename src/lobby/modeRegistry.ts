export type LobbyModeId =
  | 'MODE_RANKED_3V3'
  | 'MODE_3V3'
  | 'MODE_1V1'
  | 'MODE_TRAINING'
  | 'WORLD_BOSS'
  | 'ATHENA_ARENA';

export interface LobbyModeCardConfig {
  id: LobbyModeId;
  title: string;
  subtitle: string;
  description: string;
  status: 'ACTIVE' | 'COMING_SOON';
  featured?: boolean;
  accentHex: string;
  artKey: 'MODE_RANKED_3V3' | 'MODE_3V3' | 'MODE_1V1' | 'MODE_TRAINING' | 'WORLD_BOSS' | 'ATHENA_ARENA';
  primaryActionLabel: string;
  secondaryActionLabel?: string;
}

export const LOBBY_MODES: LobbyModeCardConfig[] = [
  {
    id: 'MODE_RANKED_3V3',
    title: 'ĐẤU RANK 3V3',
    subtitle: 'Xếp Hạng 4×10 · Cộng/Trừ Điểm Rank',
    description: 'Điều khiển 1 tướng cùng 2 đồng đội AI đấu 3 AI đối thủ. Thắng +25 RP, thua -15 RP.',
    status: 'ACTIVE',
    featured: true,
    accentHex: '#F97316',
    artKey: 'MODE_RANKED_3V3',
    primaryActionLabel: 'Tìm trận Rank',
    secondaryActionLabel: 'Tạo phòng',
  },
  {
    id: 'MODE_3V3',
    title: 'ĐẤU 3V3 THƯỜNG',
    subtitle: 'Bàn Cờ 4×10 · Cơ Chế Chuẩn 3v3',
    description: 'Cơ chế tương tự Đấu Rank 3v3: điều khiển 1 tướng cùng 2 đồng đội AI đấu 3 AI đối thủ.',
    status: 'ACTIVE',
    featured: true,
    accentHex: '#FACC15',
    artKey: 'MODE_3V3',
    primaryActionLabel: 'Tìm trận',
    secondaryActionLabel: 'Tạo phòng',
  },
  {
    id: 'MODE_1V1',
    title: 'ĐẤU 1V1',
    subtitle: 'Quyết Đấu Đơn · Đối Kháng Trực Diện',
    description: 'So tài kỹ năng cá nhân giữa 2 tướng trên bàn cờ chiến thuật 4×10.',
    status: 'ACTIVE',
    accentHex: '#38BDF8',
    artKey: 'MODE_1V1',
    primaryActionLabel: 'Tìm trận',
    secondaryActionLabel: 'Tạo phòng',
  },
  {
    id: 'MODE_TRAINING',
    title: 'PHÒNG LUYỆN TẬP',
    subtitle: 'Thử Tướng · Reset Hồi Chiêu & HP',
    description: 'Tập đánh thường, nội tại, kỹ năng gốc và sát thương mà không ảnh hưởng chỉ số.',
    status: 'ACTIVE',
    accentHex: '#34D399',
    artKey: 'MODE_TRAINING',
    primaryActionLabel: 'Vào luyện tập',
  },
  {
    id: 'WORLD_BOSS',
    title: 'BOSS THẾ GIỚI',
    subtitle: 'Hợp Sức Khổng Lồ · Rồng Tinh Thể',
    description: 'Chinh phục quái thú khổng lồ bảo vệ tháp cổ đại cùng chiến hữu.',
    status: 'COMING_SOON',
    accentHex: '#FB923C',
    artKey: 'WORLD_BOSS',
    primaryActionLabel: 'COMING SOON',
  },
  {
    id: 'ATHENA_ARENA',
    title: 'ĐẤU TRƯỜNG ATHENA',
    subtitle: 'Thí Luyện Đỉnh Cao · Thánh Điện Trên Mây',
    description: 'Chế độ tranh tài xếp hạng đặc biệt tại Thánh điện Athena.',
    status: 'COMING_SOON',
    accentHex: '#C084FC',
    artKey: 'ATHENA_ARENA',
    primaryActionLabel: 'COMING SOON',
  },
];
