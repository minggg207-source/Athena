import React, { useRef, useState } from 'react';
import {
  Disc3,
  Music,
  Pause,
  Play,
  Repeat,
  Repeat1,
  SkipBack,
  SkipForward,
  Trash2,
  Upload,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import {
  BUILT_IN_TRACKS,
  resolveEffectiveTrackId,
  type MusicSceneMode,
} from '../game/musicEngine';
import {
  formatByteSize,
  formatTrackDuration,
  isSupportedAudioFile,
  type MusicPreferences,
  type SavedMusicTrack,
} from '../game/musicStorage';

export interface MusicPlayerModalProps {
  open: boolean;
  onClose: () => void;
  prefs: MusicPreferences;
  muted: boolean;
  sceneMode: MusicSceneMode;
  customTracks: SavedMusicTrack[];
  progressSec: number;
  durationSec: number;
  onToggleMute: () => void;
  onSelectTrack: (trackId: string) => void;
  onToggleBgmEnabled: () => void;
  onChangeBgmVolume: (vol: number) => void;
  onChangeSfxVolume: (vol: number) => void;
  onToggleLoopMode: () => void;
  onSkipTrack: (delta: 1 | -1) => void;
  onSeek: (sec: number) => void;
  onUploadTracks: (files: File[]) => Promise<{ added: number; rejected: number }>;
  onDeleteTrack: (id: string) => void;
}

export const MusicPlayerModal: React.FC<MusicPlayerModalProps> = ({
  open,
  onClose,
  prefs,
  muted,
  sceneMode,
  customTracks,
  progressSec,
  durationSec,
  onToggleMute,
  onSelectTrack,
  onToggleBgmEnabled,
  onChangeBgmVolume,
  onChangeSfxVolume,
  onToggleLoopMode,
  onSkipTrack,
  onSeek,
  onUploadTracks,
  onDeleteTrack,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  if (!open) return null;

  const isPlaying = prefs.bgmEnabled && !muted;
  const effectiveId = resolveEffectiveTrackId(prefs.selectedTrackId, sceneMode);
  const activeBuiltIn = BUILT_IN_TRACKS.find((t) => t.id === effectiveId);
  const activeCustom = customTracks.find((t) => t.id === effectiveId);
  const activeTitle = activeCustom
    ? activeCustom.title
    : activeBuiltIn
      ? activeBuiltIn.title
      : 'Hoàng Thành Tinh Tú';
  const activeSubtitle = activeCustom
    ? `Nhạc của bạn · ${formatTrackDuration(durationSec || activeCustom.durationSec)}`
    : prefs.selectedTrackId === 'bgm_auto'
      ? `Tự động theo cảnh (${sceneMode === 'BATTLE' ? 'Trận đấu' : 'Sảnh chờ'})`
      : activeBuiltIn?.subtitle ?? 'Nhạc nền trò chơi';

  const handleFilesSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    e.target.value = '';
    if (fileList.length === 0) return;

    const valid = fileList.filter((f) => isSupportedAudioFile(f));
    const skipped = fileList.length - valid.length;
    if (valid.length === 0) {
      setNotice('Vui lòng chọn tệp âm thanh hợp lệ (.mp3, .wav, .ogg, .m4a, .flac ≤ 50MB).');
      return;
    }

    setUploading(true);
    setNotice(null);
    try {
      const res = await onUploadTracks(valid);
      if (res.added > 0) {
        setNotice(
          `Đã thêm ${res.added} bài nhạc vào thư viện.${
            res.rejected + skipped > 0 ? ` (Bỏ qua ${res.rejected + skipped} tệp không hợp lệ)` : ''
          }`
        );
      } else {
        setNotice('Không thể lưu tệp âm thanh. Kiểm tra dung lượng hoặc định dạng tệp.');
      }
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Âm nhạc & Nhạc nền tùy chỉnh"
      data-testid="music-player-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/75 p-3 sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative flex max-h-[88vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-amber-400/45 bg-slate-950 shadow-2xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 bg-slate-900/90 px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-400/50 bg-teal-950/70">
              <Music className="h-4.5 w-4.5 text-teal-300" />
            </div>
            <div>
              <h2 className="font-display text-base font-extrabold text-white">
                Nhạc Nền & Thư Viện Riêng
              </h2>
              <p className="text-[11px] text-slate-400">
                Chọn nhạc game có sẵn hoặc chèn bài hát bạn thích (.mp3, .wav, .ogg, .m4a...)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng bảng nhạc"
            className="cursor-pointer rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-slate-300 hover:border-amber-400 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-4 py-4 sm:px-5 space-y-4">
          {/* Now Playing Bar */}
          <div className="rounded-xl border border-teal-500/35 bg-slate-900/95 p-3.5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-amber-400/50 bg-slate-950 ${
                    isPlaying ? 'text-amber-300' : 'text-slate-500'
                  }`}
                >
                  <Disc3 className={`h-6 w-6 ${isPlaying ? 'animate-spin' : ''}`} style={{ animationDuration: '5s' }} />
                </div>
                <div className="min-w-0">
                  <div className="truncate font-display text-sm font-bold text-white">
                    {activeTitle}
                  </div>
                  <div className="truncate text-[11px] text-teal-200/85">{activeSubtitle}</div>
                </div>
              </div>

              {/* Transport Controls */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onSkipTrack(-1)}
                  aria-label="Bài trước"
                  className="cursor-pointer rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-200 hover:border-sky-400 hover:text-white"
                >
                  <SkipBack className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (muted) onToggleMute();
                    else onToggleBgmEnabled();
                  }}
                  aria-label={isPlaying ? 'Tạm dừng nhạc nền' : 'Phát nhạc nền'}
                  className="cursor-pointer rounded-xl border border-amber-400/80 bg-amber-500 px-3 py-2 text-slate-950 font-bold hover:bg-amber-400 transition-colors"
                >
                  {isPlaying ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
                </button>
                <button
                  type="button"
                  onClick={() => onSkipTrack(1)}
                  aria-label="Bài tiếp theo"
                  className="cursor-pointer rounded-lg border border-slate-700 bg-slate-950 p-2 text-slate-200 hover:border-sky-400 hover:text-white"
                >
                  <SkipForward className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onToggleLoopMode}
                  title={prefs.loopMode === 'LOOP_ONE' ? 'Lặp 1 bài' : 'Lặp danh sách'}
                  aria-label={prefs.loopMode === 'LOOP_ONE' ? 'Chế độ lặp 1 bài' : 'Chế độ lặp danh sách'}
                  className={`cursor-pointer rounded-lg border px-2 py-2 transition-colors ${
                    prefs.loopMode === 'LOOP_ALL'
                      ? 'border-teal-400 bg-teal-950/70 text-teal-200'
                      : 'border-slate-700 bg-slate-950 text-slate-300 hover:border-teal-400'
                  }`}
                >
                  {prefs.loopMode === 'LOOP_ONE' ? (
                    <Repeat1 className="h-4 w-4" />
                  ) : (
                    <Repeat className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Progress Scrubber (only for custom uploaded tracks) */}
            {activeCustom && durationSec > 0 && (
              <div className="flex items-center gap-2.5 text-[11px] font-mono-num text-slate-300">
                <span className="w-10 text-right">{formatTrackDuration(progressSec)}</span>
                <input
                  type="range"
                  min={0}
                  max={durationSec}
                  step={0.5}
                  value={Math.min(progressSec, durationSec)}
                  onChange={(e) => onSeek(Number(e.target.value))}
                  aria-label="Tua nhạc"
                  className="flex-1 accent-amber-400 cursor-pointer"
                />
                <span className="w-10">{formatTrackDuration(durationSec)}</span>
              </div>
            )}

            {/* Independent Volume Sliders */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1 border-t border-slate-800">
              <label className="flex items-center gap-2.5 text-xs text-slate-200">
                <button
                  type="button"
                  onClick={onToggleMute}
                  aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
                  className="cursor-pointer shrink-0 text-sky-300 hover:text-white"
                >
                  {muted || !prefs.bgmEnabled ? (
                    <VolumeX className="h-4 w-4 text-rose-400" />
                  ) : (
                    <Volume2 className="h-4 w-4 text-teal-300" />
                  )}
                </button>
                <span className="w-16 shrink-0 font-semibold">Nhạc nền</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={prefs.bgmVolume}
                  onChange={(e) => onChangeBgmVolume(Number(e.target.value))}
                  aria-label="Âm lượng nhạc nền"
                  className="flex-1 accent-teal-400 cursor-pointer"
                />
                <span className="w-9 text-right font-mono-num text-[11px] text-slate-300">
                  {Math.round(prefs.bgmVolume * 100)}%
                </span>
              </label>

              <label className="flex items-center gap-2.5 text-xs text-slate-200">
                <Volume2 className="h-4 w-4 shrink-0 text-amber-300" />
                <span className="w-16 shrink-0 font-semibold">Hiệu ứng</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={prefs.sfxVolume}
                  onChange={(e) => onChangeSfxVolume(Number(e.target.value))}
                  aria-label="Âm lượng hiệu ứng"
                  className="flex-1 accent-amber-400 cursor-pointer"
                />
                <span className="w-9 text-right font-mono-num text-[11px] text-slate-300">
                  {Math.round(prefs.sfxVolume * 100)}%
                </span>
              </label>
            </div>
          </div>

          {/* Built-in Game Soundtracks */}
          <section className="space-y-2">
            <h3 className="text-xs font-extrabold uppercase tracking-wider text-amber-300">
              Nhạc Nền Trò Chơi
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {BUILT_IN_TRACKS.map((track) => {
                const selected = prefs.selectedTrackId === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onClick={() => onSelectTrack(track.id)}
                    className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                      selected
                        ? 'border-amber-400 bg-amber-500/12 text-white'
                        : 'border-slate-800 bg-slate-900/75 text-slate-200 hover:border-slate-600'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-bold">{track.title}</div>
                      <div className="truncate text-[10px] text-slate-400">{track.subtitle}</div>
                    </div>
                    <div className="shrink-0 text-right">
                      <div
                        className="text-[10px] font-bold"
                        style={{ color: selected ? '#fcd34d' : track.accentHex }}
                      >
                        {track.mood}
                      </div>
                      {track.bpm && (
                        <div className="font-mono-num text-[9px] text-slate-500">
                          {track.bpm} BPM
                        </div>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* User Custom Music Library */}
          <section className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-extrabold uppercase tracking-wider text-teal-300">
                Nhạc Của Bạn ({customTracks.length})
              </h3>
              <div>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac,.flac,.webm"
                  multiple
                  onChange={handleFilesSelected}
                  className="hidden"
                />
                <button
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  data-testid="upload-custom-music-btn"
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-teal-400/70 bg-teal-600 px-3 py-1.5 text-xs font-bold text-white shadow hover:bg-teal-500 disabled:opacity-50 transition-colors"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? 'Đang nạp nhạc...' : 'Chèn nhạc từ máy'}
                </button>
              </div>
            </div>

            {notice && (
              <div className="rounded-lg border border-sky-500/40 bg-sky-950/50 px-3 py-1.5 text-[11px] text-sky-200">
                {notice}
              </div>
            )}

            {customTracks.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-6 text-center text-xs text-slate-400">
                Chưa có bài nhạc riêng nào. Nhấn <strong className="text-teal-300">Chèn nhạc từ máy</strong> để thêm bài hát yêu thích — nhạc được lưu ngay trên trình duyệt của bạn.
              </div>
            ) : (
              <div className="space-y-1.5">
                {customTracks.map((track) => {
                  const selected = prefs.selectedTrackId === track.id;
                  return (
                    <div
                      key={track.id}
                      className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 transition-colors ${
                        selected
                          ? 'border-teal-400 bg-teal-950/45 text-white'
                          : 'border-slate-800 bg-slate-900/70 text-slate-200 hover:border-slate-600'
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => onSelectTrack(track.id)}
                        className="flex min-w-0 flex-1 cursor-pointer items-center gap-2.5 text-left"
                      >
                        <span
                          className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border ${
                            selected && isPlaying
                              ? 'border-teal-300 bg-teal-500/20 text-teal-200'
                              : 'border-slate-700 bg-slate-950 text-slate-400'
                          }`}
                        >
                          {selected && isPlaying ? (
                            <Pause className="h-3.5 w-3.5" />
                          ) : (
                            <Play className="h-3.5 w-3.5" />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-xs font-bold">{track.title}</div>
                          <div className="truncate font-mono-num text-[10px] text-slate-400">
                            {formatTrackDuration(track.durationSec)} · {formatByteSize(track.byteLength)}
                          </div>
                        </div>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTrack(track.id)}
                        aria-label={`Xóa ${track.title}`}
                        title="Xóa bài nhạc này"
                        className="cursor-pointer rounded-lg border border-slate-800 bg-slate-950 p-1.5 text-slate-400 hover:border-rose-500/60 hover:text-rose-300 transition-colors"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
