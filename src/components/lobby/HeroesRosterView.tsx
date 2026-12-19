import React, { useEffect, useRef, useState } from 'react';
import {
  Box,
  Crosshair,
  HeartHandshake,
  Maximize2,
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
import { Hero3DInspectorModal } from './Hero3DInspectorModal';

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
  initialHeroId: string;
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
  const [inspectedId, setInspectedId] = useState<string>(initialHeroId);
  const [isPortraitModalOpen, setIsPortraitModalOpen] = useState(false);
  const [is3DModalOpen, setIs3DModalOpen] = useState(false);
  const [uploadStatus, setUploadStatus] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setInspectedId(initialHeroId);
    setUploadStatus(null);
  }, [initialHeroId]);

  useEffect(() => {
    if (!isPortraitModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setIsPortraitModalOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    return () => window.removeEventListener('keydown', onKeyDown, true);
  }, [isPortraitModalOpen]);

  const hero = CHARACTER_DATABASE[inspectedId] ?? HERO_LIST[0];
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
      setUploadStatus(`Đã lưu vĩnh viễn ${file.name} cho ${hero.name} (giữ lại khi tải lại trang).`);
    } catch {
      setUploadStatus('Tệp .GLB không hợp lệ hoặc bị lỗi.');
    }
  };

  return (
    <div className="mx-auto grid w-full max-w-[1400px] grid-cols-1 gap-3 lg:grid-cols-[410px_minmax(0,1fr)] items-start">
      {/* Left: 10-Hero Roster Grid */}
      <section className="rounded-2xl border border-slate-700/80 bg-slate-950/92 p-3.5 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <div>
            <h2 className="font-display text-base font-extrabold uppercase tracking-wider text-white">
              Kho Tướng Nhật Thực ({HERO_LIST.length})
            </h2>
            <p className="text-[11px] text-slate-300">
              Chọn tướng để xem hồ sơ lớn, bộ kỹ năng và đặt đại diện sảnh
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Quay lại sảnh chính"
            className="cursor-pointer rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:border-sky-400"
          >
            Sảnh chính
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2">
          {HERO_LIST.map((item) => {
            const selected = item.id === hero.id;
            const rep = item.id === representativeHeroId;
            const itemAccent = hexColorCss(item.palette.primaryHex);
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setInspectedId(item.id)}
                className={`flex cursor-pointer items-center gap-2.5 rounded-xl border p-1.5 text-left transition-colors ${
                  selected
                    ? 'border-amber-400 bg-slate-800/95 ring-1 ring-amber-400/50'
                    : 'border-slate-700/80 bg-slate-900/85 hover:border-slate-500'
                }`}
              >
                <div
                  className={`relative w-12 aspect-[2/3] shrink-0 overflow-hidden rounded-md border flex items-center justify-center text-xs font-extrabold text-slate-950 ${
                    item.portraitBgLight ? 'bg-slate-100' : 'bg-slate-950'
                  }`}
                  style={{
                    backgroundColor: item.portraitUrl ? undefined : itemAccent,
                    borderColor: selected ? '#FBBF24' : '#ffffff38',
                  }}
                >
                  {item.portraitUrl && (
                    <img
                      src={item.portraitUrl}
                      alt={item.name}
                      className="h-full w-full object-cover"
                      style={{ objectPosition: item.portraitThumbPos ?? '50% 35%' }}
                    />
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="truncate text-sm font-bold text-white">{item.name}</span>
                    {rep && <Star className="h-3.5 w-3.5 shrink-0 fill-amber-400 text-amber-400" />}
                  </div>
                  <div className="truncate text-[11px] text-slate-300">{item.roleLabelVi}</div>
                  <div className="font-mono-num text-[11px] text-amber-300">
                    {item.baseStats.hpUnits} HP
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Right: Large Framed Profile Card + 3-Part Kit + Representative Trigger */}
      <section className="rounded-2xl border border-slate-700/80 bg-slate-950/92 p-4 shadow-2xl">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 pb-3">
          <div>
            <h2 className="font-display text-xl font-extrabold" style={{ color: accent }}>
              Hồ sơ Tướng · {hero.name}
            </h2>
            <p className="font-mono-num text-xs text-slate-300">
              {hero.roleLabelVi} · HP {hero.baseStats.hpUnits} · MOV {moveTiles} ô · Tầm {rangeTiles} ô
              {hero.weaponLabelVi ? ` · Vũ khí: ${hero.weaponLabelVi}` : ''}
            </p>
            {hero.bioVi && (
              <p className="mt-1 text-xs text-slate-400">{hero.bioVi}</p>
            )}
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
              {isRep ? 'Đang làm đại diện' : 'Đặt làm Tướng đại diện'}
            </button>

            <button
              type="button"
              onClick={() => setIs3DModalOpen(true)}
              className="inline-flex min-h-[38px] cursor-pointer items-center gap-1 rounded-lg border border-sky-500/60 bg-sky-950/70 px-3 py-1.5 text-xs font-bold text-sky-200 hover:border-sky-400 hover:text-white"
            >
              <Box className="h-3.5 w-3.5" />
              Xem mô hình 3D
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
              .GLB
            </button>
            {customGlbNames[hero.id] && (
              <>
                <span
                  data-testid="saved-glb-badge"
                  title={customGlbNames[hero.id]}
                  className="inline-flex max-w-[160px] items-center gap-1 truncate rounded-lg border border-emerald-500/50 bg-emerald-950/70 px-2.5 py-1.5 text-[11px] font-semibold text-emerald-200"
                >
                  Đã lưu: {customGlbNames[hero.id]}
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
          </div>
        </div>

        {uploadStatus && <div className="mt-2 text-xs text-sky-300">{uploadStatus}</div>}

        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-12 sm:items-start">
          {/* Large Framed Character Card */}
          <div className="sm:col-span-5 mx-auto w-full max-w-[300px]">
            <div
              className="relative rounded-2xl p-[3px] shadow-2xl"
              style={{
                background: `linear-gradient(155deg, #FDE68A 0%, ${accent} 45%, #B45309 78%, #FDE68A 100%)`,
              }}
            >
              {hero.portraitUrl && (
                <button
                  type="button"
                  data-portrait-preview="true"
                  onClick={() => setIsPortraitModalOpen(true)}
                  aria-label={`Xem toàn ảnh hồ sơ ${hero.name}`}
                  className={`group relative block w-full aspect-[2/3] cursor-pointer overflow-hidden rounded-[13px] text-left ${
                    hero.portraitBgLight ? 'bg-slate-100' : 'bg-slate-950'
                  }`}
                >
                  <img
                    src={hero.portraitUrl}
                    alt={`Hồ sơ nhân vật ${hero.name}`}
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-1.5 rounded-[10px] border border-amber-200/45"
                  />
                  <div className="pointer-events-none absolute top-3 right-3 z-10 flex items-center gap-1.5 rounded-lg border border-amber-300/75 bg-slate-950/90 px-2 py-1 shadow-md">
                    <RoleEmblemIcon role={hero.role} className="h-3.5 w-3.5 text-amber-300" />
                    <span className="font-mono-num text-[11px] font-bold text-white">
                      {hero.baseStats.hpUnits} HP
                    </span>
                  </div>
                  <div className="pointer-events-none absolute top-3 left-3 z-10 flex items-center gap-1 rounded-md border border-slate-600/80 bg-slate-950/85 px-2 py-1 text-[10px] font-semibold text-amber-200 opacity-90 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity">
                    <Maximize2 className="h-3 w-3" />
                    Phóng to
                  </div>
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-gradient-to-t from-slate-950 via-slate-950/92 to-transparent px-3 pt-14 pb-2.5 text-center">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-amber-200">
                      {hero.roleLabelVi} · Tầm {rangeTiles} ô · MOV {moveTiles} ô
                    </div>
                    <div
                      className="mt-0.5 font-display text-2xl font-extrabold leading-none"
                      style={{ color: accent }}
                    >
                      {hero.name}
                    </div>
                  </div>
                </button>
              )}
            </div>
          </div>

          {/* 3-Part Skill Kit + Hidden Passive */}
          <div className="sm:col-span-7 space-y-2.5">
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

              return (
                <div
                  key={sk.id}
                  className="rounded-xl border border-slate-800 bg-slate-900/90 p-3.5"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-white">{sk.name}</span>
                    <span className="shrink-0 font-mono-num text-[11px] text-slate-400">
                      {cdTurns > 0
                        ? `Hồi ${cdTurns} lượt`
                        : sk.slot === 'PASSIVE'
                          ? sk.isActivePassive
                            ? 'Chủ động'
                            : 'Bị động'
                          : 'Mỗi lượt'}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] font-semibold text-sky-300">{slotLabel}</div>
                  <p className="mt-1 text-xs text-slate-300 leading-relaxed">{sk.description}</p>
                </div>
              );
            })}

            {hero.hiddenPassive && (
              <div className="rounded-xl border border-amber-500/45 bg-amber-950/25 p-3.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-bold text-amber-200">{hero.hiddenPassive.name}</span>
                  <span className="shrink-0 font-mono-num text-[11px] text-amber-300">Khi bị hạ gục</span>
                </div>
                <div className="mt-1 text-[11px] font-semibold text-amber-300">Nội tại ẩn</div>
                <p className="mt-1 text-xs text-slate-200 leading-relaxed">
                  {hero.hiddenPassive.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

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
      {is3DModalOpen && (
        <Hero3DInspectorModal
          heroId={hero.id}
          onSelectHero={setInspectedId}
          onClose={() => setIs3DModalOpen(false)}
        />
      )}
    </div>
  );
};
