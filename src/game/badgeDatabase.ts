import type { ArenaBadgeId, ArenaBadgeTriggerType } from './types';

export interface ArenaBadgeDefinition {
  id: ArenaBadgeId;
  orderNumber: string;
  name: string;
  triggerType: ArenaBadgeTriggerType;
  triggerLabelVi: string;
  shortTag: string;
  effectDetail: string;
  recommendedRoles: string;
  accentHex: string;
  maxUsesPerMatch?: number;
}

export const ARENA_BADGE_CATALOG: ArenaBadgeDefinition[] = [
  {
    id: 'badge_truong_sinh',
    orderNumber: '01',
    name: 'Phù Chú Trường Sinh',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động',
    shortTag: '+2 HP Gốc',
    effectDetail:
      'Tăng thêm +2 HP trực tiếp vào lượng Máu cơ bản đầu trận của người trang bị.',
    recommendedRoles: 'Pháp sư / Xạ thủ máu mỏng hoặc Đỡ đòn',
    accentHex: '#34D399',
  },
  {
    id: 'badge_khuc_ca_ngay_cu',
    orderNumber: '02',
    name: 'Khúc Ca Ngày Cũ',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động',
    shortTag: '+10% Tỷ lệ',
    effectDetail:
      'Tăng thêm +10% tỷ lệ trực tiếp vào xác suất kích hoạt của nội tại/kỹ năng (VD: 10%→20%, 35%→45%).',
    recommendedRoles: 'Tướng phụ thuộc xác suất (nội tại/kỹ năng RNG)',
    accentHex: '#FBBF24',
  },
  {
    id: 'badge_mau_lanh',
    orderNumber: '03',
    name: 'Máu Lạnh',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động',
    shortTag: '+1 ST Cơ Bản',
    effectDetail:
      'Cộng trực tiếp +1 Sát Thương (1 ST) vào sát thương cơ bản của người trang bị.',
    recommendedRoles: 'Đấu sĩ / Sát thủ / Chủ lực dồn sát thương',
    accentHex: '#F43F5E',
  },
  {
    id: 'badge_doa_hoa_thieu_nu',
    orderNumber: '04',
    name: 'Đóa Hoa Của Thiếu Nữ',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động',
    shortTag: '+1 HP Hồi Máu',
    effectDetail:
      'Mỗi khi nhân vật nhận bất kỳ hiệu ứng hồi máu (từ bản thân hoặc đồng đội), được cộng thêm +1 HP hồi phục.',
    recommendedRoles: 'Đấu sĩ hút máu / Tướng nhận hỗ trợ hồi phục',
    accentHex: '#FB7185',
  },
  {
    id: 'badge_sao_doi_ngoi',
    orderNumber: '05',
    name: 'Thời Khắc Sao Đổi Ngôi',
    triggerType: 'ACTIVE',
    triggerLabelVi: 'Chủ động',
    shortTag: 'Bất tử 1 lượt',
    effectDetail:
      'Kích hoạt để nhận Bất tử trong 1 lượt (miễn nhiễm mọi nguồn sát thương), đánh đổi bằng Bất động trong 1 lượt (không thể di chuyển hay tung chiêu).',
    recommendedRoles: 'Chủ lực tuyến sau / Tướng cần né đòn kết liễu',
    accentHex: '#FACC15',
    maxUsesPerMatch: 1,
  },
  {
    id: 'badge_hoa_hong_mau',
    orderNumber: '06',
    name: 'Hoa Hồng Máu',
    triggerType: 'ACTIVE',
    triggerLabelVi: 'Chủ động',
    shortTag: 'Hấp huyết 2×',
    effectDetail:
      'Kích hoạt để nhận Hấp Huyết trong 1 lượt, hồi máu gấp 2 lần sát thương gây ra (Gây 1 ST = Hồi 2 HP; Gây 2 ST = Hồi 4 HP).',
    recommendedRoles: 'Đấu sĩ / Sát thủ / Pháp sư dồn sát thương',
    accentHex: '#E11D48',
    maxUsesPerMatch: 1,
  },
  {
    id: 'badge_ngoc_bang',
    orderNumber: '07',
    name: 'Ngọc Băng Tinh Khiết',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động · 1 lần/trận',
    shortTag: 'Kháng CC + Giáp',
    effectDetail:
      'Khi bị trúng hiệu ứng Khống Chế (Choáng, Tê liệt, Trói chân, Hất tung, Mê hoặc...), miễn nhiễm khống chế đó và tự tạo 1 lớp Giáp (tối đa 1 lần/trận).',
    recommendedRoles: 'Tất cả nhóm tướng (đặc biệt Chủ lực sợ bị sốc CC)',
    accentHex: '#38BDF8',
    maxUsesPerMatch: 1,
  },
  {
    id: 'badge_thu_tinh',
    orderNumber: '08',
    name: 'Thư Tình Ở Phương Xa',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động',
    shortTag: '+1 Độ bền Giáp',
    effectDetail:
      'Mỗi khi nhân vật nhận được lớp khiên hoặc lá chắn (từ bản thân hoặc kỹ năng đồng đội), độ bền của lớp lá chắn đó tăng thêm +1.',
    recommendedRoles: 'Tướng tự tạo khiên / Đội hình có Trợ thủ tạo giáp',
    accentHex: '#60A5FA',
  },
  {
    id: 'badge_buoc_chan_than_toc',
    orderNumber: '09',
    name: 'Bước Chân Thần Tốc',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động',
    shortTag: '+1 Tốc độ chạy',
    effectDetail:
      'Cộng trực tiếp +1 bậc tốc độ chạy (+1 ô MOV và tăng tốc độ lượt đánh) cho nhân vật trang bị.',
    recommendedRoles: 'Sát thủ / Đấu sĩ áp sát / Xạ thủ thả diều',
    accentHex: '#2DD4BF',
  },
  {
    id: 'badge_cam_giac_an_toan',
    orderNumber: '10',
    name: 'Cảm Giác An Toàn',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động · Điều kiện',
    shortTag: '50% Chí mạng ×2',
    effectDetail:
      'Khi đồng đội vẫn còn sống sát cánh, sát thương có 50% tỷ lệ Chí mạng (×2 ST). Ngay khi có 1 đồng đội bị hạ gục, hiệu ứng biến mất vĩnh viễn.',
    recommendedRoles: 'Pháp sư / Xạ thủ đánh theo đội hình bảo kê',
    accentHex: '#A3E635',
  },
  {
    id: 'badge_nhat_ky_ma_phap',
    orderNumber: '11',
    name: 'Nhật Ký Ma Pháp',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động · Tích tầng',
    shortTag: '3 tầng → 2 ST',
    effectDetail:
      'Khi chịu hiệu ứng bất lợi (Choáng, Làm chậm, Mê hoặc...) hoặc đòn Chí mạng, tích 1 tầng Thần Chú. Đủ 3 tầng phóng cầu phép vào 1 kẻ địch chỉ định gây 2 ST và reset.',
    recommendedRoles: 'Đỡ đòn / Đấu sĩ tuyến đầu hứng hiệu ứng',
    accentHex: '#C084FC',
  },
  {
    id: 'badge_khien_thep',
    orderNumber: '12',
    name: 'Khiên Thép Chống Đạn',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động',
    shortTag: '-1 ST Vật lý (≥2)',
    effectDetail:
      'Giảm 1 ST (tối thiểu còn 1 ST) đối với các đòn đánh sát thương Vật lý có sát thương cơ bản ≥ 2 ST.',
    recommendedRoles: 'Đỡ đòn / Tuyến sau chống Sát thủ & Xạ thủ',
    accentHex: '#94A3B8',
  },
  {
    id: 'badge_ao_choang_khang_ma',
    orderNumber: '13',
    name: 'Áo Choàng Kháng Ma',
    triggerType: 'PASSIVE',
    triggerLabelVi: 'Bị động',
    shortTag: '-1 ST Phép (≥2)',
    effectDetail:
      'Giảm 1 ST (tối thiểu còn 1 ST) đối với các kỹ năng sát thương Phép thuật có sát thương cơ bản ≥ 2 ST.',
    recommendedRoles: 'Đỡ đòn / Đấu sĩ chống Pháp sư dồn phép',
    accentHex: '#818CF8',
  },
];

export const ARENA_BADGE_MAP: Record<ArenaBadgeId, ArenaBadgeDefinition> = ARENA_BADGE_CATALOG.reduce(
  (acc, badge) => {
    acc[badge.id] = badge;
    return acc;
  },
  {} as Record<ArenaBadgeId, ArenaBadgeDefinition>
);

export function getArenaBadgeById(id?: ArenaBadgeId | null): ArenaBadgeDefinition | null {
  if (!id) return null;
  return ARENA_BADGE_MAP[id] ?? null;
}
