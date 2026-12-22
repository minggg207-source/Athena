import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Box,
  ChevronLeft,
  ChevronRight,
  Crosshair,
  HeartHandshake,
  Image as ImageIcon,
  Maximize2,
  Search,
  Shield,
  Sparkles,
  Star,
  Swords,
  Upload,
  X,
  Zap,
} from 'lucide-react';
import { CHARACTER_DATABASE, HERO_LIST, SKILL_DATABASE } from '../../game/characterDatabase';
import { computeHeroMoveTiles } from '../../game/tacticalEngine';
import type { HeroRole } from '../../game/types';
import { Hero3DStage } from './Hero3DStage';

function hexColorCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

function metersToTiles(meters: number): number {
  if (meters <= 2.5) return 1;
  if (meters <= 4.8) return 2;
  if (meters <= 7.2) return 3;
  if (meters <= 9.2) return 4;
  return 5;
}

const ROLE_FILTERS: Array<{ id: 'ALL' | HeroRole; label: string }> = [
  { id: 'ALL', label: 'Tất cả' },
  { id: 'TANKER', label: 'Đỡ đòn' },
  { id: 'FIGHTER', label: 'Đấu sĩ' },
  { id: 'ASSASSIN', label: 'Sát thủ' },
  { id: 'MAGE', label: 'Pháp sư' },
  { id: 'MARKSMAN', label: 'Xạ thủ' },
  { id: 'SUPPORT', label: 'Trợ thủ' },
];

function RoleEmblemIcon({ role, className }: { role: HeroRole; className?: string }) {
  switch (role) {
    case 'TANKER':
      return <Shield className={className} />;
    case 'FIGHTER':
      return <Swords className={className} />;
    case 'ASSASSIN':
      return <Zap className={className} />;
    case 'MAGE':
      return <Sparkles className={className} />;
    case 'MARKSMAN':
      return <Crosshair className={className} />;
    case 'SUPPORT':
      return <HeartHandshake className={className} />;
  }
}

export interface HeroesRosterViewProps {
  initialHeroId: string | null;
  representativeHeroId: string;
  customGlbNames: Record<string, string>;
  onSetRepresentative: (heroId: string) => void;
  onUploadGlb: (templateId: string, file: File) => Promise<void>;
  onClearGlb: (templateId: string) => void;
  onClose: () => void;
}

export const HeroesRosterView: React.FC<HeroesRosterViewProps> = ({
  initialHeroId,
  representativeHeroId,
  customGlbNames,
  onSetRepresentative,
  onUploadGlb,
  onClearGlb,
  onClose,
}) => {
  const [selectedHeroId, setSelectedHeroId] = useState<string | null>(initialHeroId);
  const [roleFilter, setRoleFilter] = useState<'ALL' | HeroRole>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [previewMode, setPreviewMode] = useState<'3D' | '2D'>('3D');
  const [isPortraitModalOpen, setIsPortraitModalOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setSelectedHeroId(initialHeroId);
    setUploadStatus(null);
    setPreviewMode('3D');
  }, [initialHeroId]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      if (isPortraitModalOpen) {
        e.stopPropagation();
        setIsPortraitModalOpen(false);
      } else if (selectedHeroId) {
        e.stopPropagation();
        setSelectedHeroId(null);
        setUploadStatus(null);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isPortraitModalOpen, selectedHeroId]);

  const filteredHeroes = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return HERO_LIST.filter((h) => {
      if (roleFilter !== 'ALL' && h.role !== roleFilter) return false;
      if (!q) return true;
      return (
        h.name.toLowerCase().includes(q) ||
        h.roleLabelVi.toLowerCase().includes(q) ||
        (h.weaponLabelVi?.toLowerCase().includes(q) ?? false)
      );
    });
  }, [roleFilter, searchQuery]);

  const handleOpenHero = (heroId: string) => {
    setSelectedHeroId(heroId);
    setPreviewMode('3D');
    setUploadStatus(null);
  };

  // === LIST VIEW (Default when opening Heroes page) ===
  if (!selectedHeroId) {
    return (
      <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-3 rounded-2xl border border-slate-700/80 bg-slate-950/94 p-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-3">
          <div>
            <h2 className="font-display text-xl font-extrabold uppercase tracking-wider text-white">
              Kho Tướng Nhật Thực ({filteredHeroes.length}/{HERO_LIST.length})
            </h2>
            <p className="text-xs text-slate-300">
              Chọn bất kỳ nhân vật nào để xem toàn bộ mô hình 3D tương tác và bộ kỹ năng chi tiết
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên tướng, vai trò..."
                aria-label="Tìm kiếm tướng"
                className="w-48 rounded-lg border border-slate-700 bg-slate-900 py-1.5 pr-3 pl-8 text-xs text-white placeholder-slate-400 focus:border-amber-400 focus:outline-none sm:w-56"
              />
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Quay lại sảnh chính"
              className="cursor-pointer rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-200 hover:border-sky-400"
            >
              Sảnh chính
            </button>
          </div>
        </div>

        {/* Role filter bar */}
        <div className="flex flex-wrap items-center gap-1.5">
          {ROLE_FILTERS.map((rf) => {
            const active = roleFilter === rf.id;
            return (
              <button
                key={rf.id}
                type="button"
                onClick={() => setRoleFilter(rf.id)}
                className={`cursor-pointer rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors ${
                  active
                    ? 'border-amber-400 bg-amber-400 text-slate-950'
                    : 'border-slate-700 bg-slate-900/85 text-slate-300 hover:border-sky-400 hover:text-white'
                }`}
              >
                {rf.label}
              </button>
            );
          })}
        </div>

        {/* Full Responsive Hero Roster Grid */}
        {filteredHeroes.length === 0 ? (
          <div className="rounded-xl border border-slate-800 bg-slate-900/60 py-12 text-center text-sm text-slate-400">
            Không tìm thấy tướng phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
            {filteredHeroes.map((item) => {
              const rep = item.id === representativeHeroId;
              const itemAccent = hexColorCss(item.palette.primaryHex);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenHero(item.id)}
                  className="group relative flex aspect-[2/3] cursor-pointer flex-col overflow-hidden rounded-xl border-2 border-slate-700/85 bg-slate-900 text-left shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:border-amber-400 hover:shadow-amber-500/20"
                >
                  <div
                    className={`relative h-full w-full overflow-hidden ${
                      item.portraitBgLight ? 'bg-slate-100' : 'bg-slate-950'
                    }`}
                    style={{ backgroundColor: item.portraitUrl ? undefined : itemAccent }}
                  >
                    {item.portraitUrl && (
                      <img
                        src={item.portraitUrl}
                        alt={item.name}
                        className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        style={{ objectPosition: item.portraitThumbPos ?? '50% 24%' }}
                      />
                    )}
                  </div>

                  {/* Top badges */}
                  <div className="pointer-events-none absolute top-2 right-2 z-10 flex items-center gap-1 rounded-md border border-slate-600/80 bg-slate-950/90 px-1.5 py-0.5 shadow">
                    <RoleEmblemIcon role={item.role} className="h-3 w-3 text-amber-300" />
                    <span className="font-mono-num text-[10px] font-bold text-white">
                      {item.baseStats.hpUnits}
                    </span>
                  </div>
                  {rep && (
                    <div
                      title="Tướng đại diện sảnh chính"
                      className="pointer-events-none absolute top-2 left-2 z-10 flex items-center justify-center rounded-md border border-amber-300/80 bg-slate-950/90 p-1 shadow"
                    >
                      <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                    </div>
                  )}

                  {/* Bottom Nameplate */}
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-slate-950 via-slate-950/90 to-transparent px-2.5 pt-10 pb-2">
                    <div className="truncate text-[10px] font-semibold uppercase tracking-wide text-slate-300">
                      {item.roleLabelVi}
                    </div>
                    <div
                      className="truncate font-display text-base font-extrabold leading-tight drop-shadow"
                      style={{ color: itemAccent }}
                    >
                      {item.name}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </section>
    );
  }

  // === DETAIL VIEW (Full 3D Model + Skills when a hero is clicked) ===
  const hero = CHARACTER_DATABASE[selectedHeroId] ?? HERO_LIST[0];
  const heroIndex = HERO_LIST.findIndex((h) => h.id === hero.id);
  const prevHero = HERO_LIST[(heroIndex - 1 + HERO_LIST.length) % HERO_LIST.length];
  const nextHero = HERO_LIST[(heroIndex + 1) % HERO_LIST.length];
  const accent = hexColorCss(hero.palette.primaryHex);
  const skills = [
    SKILL_DATABASE[hero.skillIds.basicAttack],
    SKILL_DATABASE[hero.skillIds.passive],
    SKILL_DATABASE[hero.skillIds.skill1],
  ];
  const moveTiles = computeHeroMoveTiles(hero.baseStats.moveSpeed);
  const rangeTiles = metersToTiles(hero.baseStats.attackRange);
  const isRep = representativeHeroId === hero.id;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      setUploadStatus('Đang nạp & lưu mô hình 3D...');
      await onUploadGlb(hero.id, file);
      setUploadStatus(`Đã lưu vĩnh viễn ${file.name} cho ${hero.name}.`);
    } catch {
      setUploadStatus('Tệp .GLB không hợp lệ hoặc bị lỗi.');
    }
  };

  return (
    <section className="mx-auto flex w-full max-w-[1400px] flex-col gap-3 rounded-2xl border border-slate-700/80 bg-slate-950/94 p-4 shadow-2xl">
      {/* Detail Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 border-b border-slate-800 pb-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              setSelectedHeroId(null);
              setUploadStatus(null);
            }}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-100 hover:border-amber-400 hover:text-amber-200 transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Danh sách tướng
          </button>

          <div className="flex items-center gap-1">
            <button
              type="button"
              aria-label="Tướng trước"
              onClick={() => handleOpenHero(prevHero.id)}
              className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-2 text-slate-200 hover:border-amber-400"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Tướng tiếp theo"
              onClick={() => handleOpenHero(nextHero.id)}
              className="inline-flex min-h-[38px] cursor-pointer items-center justify-center rounded-lg border border-slate-700 bg-slate-900 px-2 text-slate-200 hover:border-amber-400"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="pl-1">
            <h2 className="font-display text-xl font-extrabold leading-tight" style={{ color: accent }}>
              {hero.name}
            </h2>
            <p className="font-mono-num text-[11px] text-slate-300">
              {hero.roleLabelVi}
              {hero.weaponLabelVi ? ` · ${hero.weaponLabelVi}` : ''}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSetRepresentative(hero.id)}
            disabled={isRep}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-extrabold transition-colors ${
              isRep
                ? 'cursor-default border border-amber-400/60 bg-amber-400/20 text-amber-200'
                : 'cursor-pointer bg-amber-400 text-slate-950 hover:bg-amber-300'
            }`}
          >
            <Star className={`h-3.5 w-3.5 ${isRep ? 'fill-amber-300' : ''}`} />
            {isRep ? 'Đang làm đại diện' : 'Đặt đại diện'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept=".glb,.gltf"
            onChange={handleFileChange}
            className="hidden"
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-sky-400"
          >
            <Upload className="h-3.5 w-3.5" />
            Nạp .GLB
          </button>

          {customGlbNames[hero.id] && (
            <>
              <span
                data-testid="saved-glb-badge"
                title={customGlbNames[hero.id]}
                className="inline-flex max-w-[140px] items-center gap-1 truncate rounded-lg border border-emerald-500/50 bg-emerald-950/70 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200"
              >
                {customGlbNames[hero.id]}
              </span>
              <button
                type="button"
                onClick={() => {
                  onClearGlb(hero.id);
                  setUploadStatus(`Đã gỡ mô hình 3D đã lưu của ${hero.name}.`);
                }}
                title="Gỡ mô hình .GLB"
                aria-label={`Gỡ mô hình .GLB của ${hero.name}`}
                className="cursor-pointer rounded-lg border border-rose-500/50 bg-rose-950/60 p-2 text-rose-300 hover:text-white"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </>
          )}

          <button
            type="button"
            onClick={onClose}
            aria-label="Quay lại sảnh chính"
            className="inline-flex min-h-[38px] cursor-pointer items-center rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-bold text-slate-300 hover:border-sky-400 hover:text-white"
          >
            Sảnh chính
          </button>
        </div>
      </div>

      {uploadStatus && <div className="text-xs text-sky-300">{uploadStatus}</div>}

      {/* Main Split: Left Full 3D Model Stage (or 2D Portrait) | Right Stats & Full Skill Info */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1.12fr)_minmax(340px,0.88fr)] lg:items-start">
        <div className="flex flex-col gap-2.5">
          {/* 3D Model / 2D Portrait Switcher */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPreviewMode('3D')}
              className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                previewMode === '3D'
                  ? 'border-sky-400 bg-sky-500/20 text-white'
                  : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              Mô hình 3D đầy đủ
            </button>
            {hero.portraitUrl && (
              <button
                type="button"
                onClick={() => setPreviewMode('2D')}
                className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-bold transition-colors ${
                  previewMode === '2D'
                    ? 'border-amber-400 bg-amber-400/20 text-amber-200'
                    : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                }`}
              >
                <ImageIcon className="h-3.5 w-3.5" />
                Tranh hồ sơ 2D
              </button>
            )}
          </div>

          {previewMode === '3D' ? (
            <Hero3DStage heroId={hero.id} />
          ) : (
            <div className="flex justify-center rounded-2xl border border-slate-700/85 bg-slate-950 p-4 shadow-2xl">
              {hero.portraitUrl && (
                <button
                  type="button"
                  data-portrait-preview="true"
                  onClick={() => setIsPortraitModalOpen(true)}
                  aria-label={`Phóng to tranh hồ sơ ${hero.name}`}
                  className={`group relative overflow-hidden rounded-xl border-2 border-amber-400/60 ${
                    hero.portraitBgLight ? 'bg-slate-100' : 'bg-slate-950'
                  }`}
                >
                  <img
                    src={hero.portraitUrl}
                    alt={`Hồ sơ nhân vật ${hero.name}`}
                    className="max-h-[540px] w-auto object-contain transition-transform duration-300 group-hover:scale-[1.02]"
                  />
                  <div className="pointer-events-none absolute top-3 left-3 inline-flex items-center gap-1 rounded-md border border-slate-600/80 bg-slate-950/88 px-2 py-1 text-[11px] font-semibold text-amber-200">
                    <Maximize2 className="h-3 w-3" />
                    Nhấn để phóng to
                  </div>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Right: Hero Stats + Lore + 3-Part Skill Kit */}
        <div className="flex flex-col gap-3">
          {/* Compact Stat Strip */}
          <div className="grid grid-cols-4 gap-2">
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-400">Sinh lực</div>
              <div className="font-mono-num text-base font-extrabold text-amber-300">
                {hero.baseStats.hpUnits} HP
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-400">Di chuyển</div>
              <div className="font-mono-num text-base font-extrabold text-sky-300">
                {moveTiles} ô
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-400">Tầm đánh</div>
              <div className="font-mono-num text-base font-extrabold text-emerald-300">
                {rangeTiles} ô
              </div>
            </div>
            <div className="rounded-xl border border-slate-800 bg-slate-900/90 px-2.5 py-2 text-center">
              <div className="text-[10px] font-bold uppercase text-slate-400">Giáp / KP</div>
              <div className="font-mono-num text-base font-extrabold text-slate-200">
                {hero.baseStats.def}/{hero.baseStats.mdef}
              </div>
            </div>
          </div>

          {hero.bioVi && (
            <div className="rounded-xl border border-slate-800 bg-slate-900/75 px-3.5 py-2.5 text-xs leading-relaxed text-slate-300">
              {hero.bioVi}
            </div>
          )}

          {/* 3-Part Skill Cards */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Bộ kỹ năng chiến đấu
            </h3>
            {skills.map((sk) => {
              const slotLabel =
                sk.slot === 'BASIC_ATTACK'
                  ? 'Đánh thường'
                  : sk.slot === 'PASSIVE'
                    ? sk.isActivePassive
                      ? 'Nội tại (Chủ động kích hoạt)'
                      : 'Nội tại'
                    : 'Kỹ năng';
              const cdTurns =
                typeof sk.cooldownTurns === 'number'
                  ? sk.cooldownTurns
                  : sk.slot === 'SKILL_1'
                    ? Math.max(1, Math.round(sk.cooldownSec / 3.2))
                    : 0;
              const badgeColor =
                sk.slot === 'BASIC_ATTACK'
                  ? 'border-slate-600/80 bg-slate-800 text-slate-200'
                  : sk.slot === 'PASSIVE'
                    ? 'border-amber-400/50 bg-amber-950/50 text-amber-200'
                    : 'border-sky-400/50 bg-sky-950/60 text-sky-200';

              return (
                <div
                  key={sk.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/92 p-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-bold text-white">{sk.name}</div>
                      <span
                        className={`mt-1 inline-block rounded border px-1.5 py-0.5 text-[10px] font-bold ${badgeColor}`}
                      >
                        {slotLabel}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono-num text-[11px] font-semibold text-slate-400">
                      {cdTurns > 0
                        ? `Hồi ${cdTurns} lượt`
                        : sk.slot === 'PASSIVE'
                          ? sk.isActivePassive
                            ? 'Chủ động'
                            : 'Bị động'
                          : 'Mỗi lượt'}
                    </span>
                  </div>
                  <p className="mt-2 text-xs leading-relaxed text-slate-200">{sk.description}</p>
                </div>
              );
            })}

            {hero.hiddenPassive && (
              <div className="rounded-xl border border-amber-500/45 bg-amber-950/25 p-3.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-amber-200">
                      {hero.hiddenPassive.name}
                    </div>
                    <span className="mt-1 inline-block rounded border border-amber-400/60 bg-amber-950/70 px-1.5 py-0.5 text-[10px] font-bold text-amber-200">
                      Nội tại ẩn
                    </span>
                  </div>
                  <span className="shrink-0 font-mono-num text-[11px] font-semibold text-amber-300">
                    Khi bị hạ gục
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-200">
                  {hero.hiddenPassive.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </div>

      {isPortraitModalOpen && hero.portraitUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Ảnh hồ sơ ${hero.name}`}
          onClick={() => setIsPortraitModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/92 p-4"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative flex max-h-[92vh] flex-col items-center gap-3 rounded-2xl border border-slate-700 bg-slate-900 p-4 shadow-2xl"
          >
            <div className="flex w-full items-center justify-between gap-4">
              <div>
                <h3 className="font-display text-lg font-extrabold" style={{ color: accent }}>
                  {hero.name}
                </h3>
                <p className="font-mono-num text-xs text-slate-300">
                  {hero.roleLabelVi} · HP {hero.baseStats.hpUnits} · MOV {moveTiles} ô · Tầm {rangeTiles} ô
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsPortraitModalOpen(false)}
                className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-600 bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:border-amber-400"
              >
                <X className="h-4 w-4" />
                Đóng
              </button>
            </div>
            <div
              className={`overflow-hidden rounded-xl border border-slate-700 ${
                hero.portraitBgLight ? 'bg-slate-100' : 'bg-slate-950'
              }`}
            >
              <img
                src={hero.portraitUrl}
                alt={`Ảnh hồ sơ đầy đủ của ${hero.name}`}
                className="max-h-[76vh] w-auto max-w-[86vw] object-contain"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
