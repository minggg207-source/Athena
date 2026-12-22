import type { MusicLoopMode, SavedMusicTrack } from './musicStorage';

export type BuiltInTrackId = 'bgm_auto' | 'bgm_citadel' | 'bgm_forest' | 'bgm_celestial' | 'bgm_battle';
export type PlayableBuiltInId = Exclude<BuiltInTrackId, 'bgm_auto'>;
export type MusicSceneMode = 'LOBBY' | 'BATTLE';

export interface BuiltInTrackMeta {
  id: BuiltInTrackId;
  title: string;
  subtitle: string;
  mood: string;
  bpm: number | null;
  accentHex: string;
}

export const BUILT_IN_TRACKS: BuiltInTrackMeta[] = [
  {
    id: 'bgm_auto',
    title: 'Tự động theo cảnh',
    subtitle: 'Sảnh: Hoàng Thành · Trận: Nhật Thực',
    mood: 'Tự động',
    bpm: null,
    accentHex: '#38bdf8',
  },
  {
    id: 'bgm_citadel',
    title: 'Hoàng Thành Tinh Tú',
    subtitle: 'Đàn harp & sáo bầu trời đêm',
    mood: 'Sảnh chờ',
    bpm: 92,
    accentHex: '#60a5fa',
  },
  {
    id: 'bgm_forest',
    title: 'Rừng Bí Ẩn',
    subtitle: 'Chuông gió tinh linh & sáo trúc',
    mood: 'Thư giãn',
    bpm: 84,
    accentHex: '#34d399',
  },
  {
    id: 'bgm_celestial',
    title: 'Thiên Giới Tiên Phủ',
    subtitle: 'Đàn tranh cổ cầm ngũ cung',
    mood: 'Tiên hiệp',
    bpm: 96,
    accentHex: '#fbbf24',
  },
  {
    id: 'bgm_battle',
    title: 'Chiến Trường Nhật Thực',
    subtitle: 'Trống trận kịch tính & giai điệu anh hùng',
    mood: 'Chiến đấu',
    bpm: 124,
    accentHex: '#f87171',
  },
];

interface SynthPattern {
  bpm: number;
  stepsPerBeat: number;
  totalSteps: number;
  padChords: number[][];
  bassNotes: (number | null)[];
  arpNotes: (number | null)[];
  melodyNotes: (number | null)[];
  leadType: OscillatorType;
  arpType: OscillatorType;
  hasPercussion: boolean;
  kickSteps: number[];
  hatSteps: number[];
}

// MIDI note -> frequency helper
function midiToHz(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

const SYNTH_PATTERNS: Record<PlayableBuiltInId, SynthPattern> = {
  // Hoàng Thành Tinh Tú — D major / ethereal fantasy harp + warm pad + flute
  bgm_citadel: {
    bpm: 92,
    stepsPerBeat: 2,
    totalSteps: 32,
    padChords: [
      [50, 57, 62, 66], // Dmaj
      [47, 54, 59, 62], // Bm
      [43, 50, 55, 59], // Gmaj
      [45, 52, 57, 61], // A
    ],
    bassNotes: [
      38, null, null, null, 45, null, null, null,
      35, null, null, null, 42, null, null, null,
      31, null, null, null, 38, null, null, null,
      33, null, null, null, 40, null, null, null,
    ],
    arpNotes: [
      62, 66, 69, 74, 69, 66, 62, 66,
      59, 62, 66, 71, 66, 62, 59, 62,
      55, 59, 62, 67, 62, 59, 55, 59,
      57, 61, 64, 69, 64, 61, 57, 64,
    ],
    melodyNotes: [
      74, null, 76, null, 78, null, 74, null,
      71, null, null, null, 73, null, 74, null,
      67, null, 71, null, 74, null, 71, null,
      69, null, null, null, 66, null, null, null,
    ],
    leadType: 'sine',
    arpType: 'triangle',
    hasPercussion: false,
    kickSteps: [],
    hatSteps: [],
  },

  // Rừng Bí Ẩn — G pentatonic gentle bamboo flute & spirit chimes
  bgm_forest: {
    bpm: 84,
    stepsPerBeat: 2,
    totalSteps: 32,
    padChords: [
      [55, 62, 67, 71], // Gmaj
      [52, 59, 64, 67], // Em
      [48, 55, 60, 64], // Cmaj
      [50, 57, 62, 66], // D
    ],
    bassNotes: [
      43, null, null, null, null, null, 50, null,
      40, null, null, null, null, null, 47, null,
      36, null, null, null, null, null, 43, null,
      38, null, null, null, null, null, 45, null,
    ],
    arpNotes: [
      67, null, 71, 74, null, 79, 74, null,
      64, null, 67, 71, null, 76, 71, null,
      60, null, 64, 67, null, 72, 67, null,
      62, null, 66, 69, null, 74, 69, null,
    ],
    melodyNotes: [
      79, null, null, 81, 83, null, 79, null,
      76, null, 74, null, 71, null, null, null,
      72, null, 74, null, 76, null, 79, null,
      74, null, null, null, 71, null, null, null,
    ],
    leadType: 'sine',
    arpType: 'sine',
    hasPercussion: false,
    kickSteps: [],
    hatSteps: [],
  },

  // Thiên Giới Tiên Phủ — C pentatonic Eastern guzheng plucks & jade bell lead
  bgm_celestial: {
    bpm: 96,
    stepsPerBeat: 2,
    totalSteps: 32,
    padChords: [
      [48, 55, 60, 67], // C5
      [45, 52, 57, 64], // Am5
      [41, 48, 53, 60], // F5
      [43, 50, 55, 62], // G5
    ],
    bassNotes: [
      36, null, null, 43, 36, null, null, null,
      33, null, null, 40, 33, null, null, null,
      29, null, null, 36, 29, null, null, null,
      31, null, null, 38, 31, null, null, null,
    ],
    arpNotes: [
      60, 62, 64, 67, 72, 67, 64, 62,
      64, 67, 69, 72, 76, 72, 69, 64,
      60, 65, 67, 69, 72, 69, 65, 60,
      62, 67, 69, 74, 79, 74, 69, 62,
    ],
    melodyNotes: [
      72, null, 74, null, 76, null, 79, null,
      81, null, null, 79, 76, null, 72, null,
      74, null, 72, null, 69, null, 67, null,
      74, null, 76, null, 72, null, null, null,
    ],
    leadType: 'triangle',
    arpType: 'triangle',
    hasPercussion: false,
    kickSteps: [],
    hatSteps: [],
  },

  // Chiến Trường Nhật Thực — D minor heroic driving combat soundtrack
  bgm_battle: {
    bpm: 124,
    stepsPerBeat: 2,
    totalSteps: 32,
    padChords: [
      [50, 53, 57, 62], // Dm
      [46, 50, 53, 58], // Bb
      [48, 52, 55, 60], // C
      [45, 50, 52, 57], // Asus/A
    ],
    bassNotes: [
      38, 38, null, 38, 38, 38, 45, 38,
      34, 34, null, 34, 34, 34, 41, 34,
      36, 36, null, 36, 36, 36, 43, 36,
      33, 33, null, 33, 33, 40, 43, 40,
    ],
    arpNotes: [
      62, 65, 69, 65, 62, 65, 74, 69,
      58, 62, 65, 62, 58, 62, 70, 65,
      60, 64, 67, 64, 60, 64, 72, 67,
      57, 61, 64, 61, 57, 64, 69, 64,
    ],
    melodyNotes: [
      74, null, 74, 76, 77, null, 74, null,
      70, null, 74, null, 77, null, 74, null,
      72, null, 72, 74, 76, null, 79, null,
      76, null, 73, null, 74, null, null, null,
    ],
    leadType: 'sawtooth',
    arpType: 'triangle',
    hasPercussion: true,
    kickSteps: [0, 4, 8, 12, 16, 20, 24, 28, 30],
    hatSteps: [2, 6, 10, 14, 18, 22, 26, 30, 31],
  },
};

export function resolveEffectiveTrackId(
  selectedTrackId: string,
  sceneMode: MusicSceneMode
): PlayableBuiltInId | string {
  if (selectedTrackId === 'bgm_auto') {
    return sceneMode === 'BATTLE' ? 'bgm_battle' : 'bgm_citadel';
  }
  return selectedTrackId;
}

export class EclipseMusicEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private synthTimer: number | null = null;
  private stepIdx = 0;

  private audioEl: HTMLAudioElement | null = null;
  private currentObjectUrl: string | null = null;
  private customTracks: SavedMusicTrack[] = [];

  private selectedTrackId = 'bgm_auto';
  private sceneMode: MusicSceneMode = 'LOBBY';
  private bgmVolume = 0.45;
  private bgmEnabled = true;
  private muted = false;
  private loopMode: MusicLoopMode = 'LOOP_ONE';
  private unlocked = false;

  private onTrackChangeCallback?: (trackId: string) => void;
  private onProgressCallback?: (currentSec: number, durationSec: number) => void;
  private progressTimer: number | null = null;

  public setCallbacks(opts: {
    onTrackChange?: (trackId: string) => void;
    onProgress?: (currentSec: number, durationSec: number) => void;
  }): void {
    this.onTrackChangeCallback = opts.onTrackChange;
    this.onProgressCallback = opts.onProgress;
  }

  public setCustomTracks(tracks: SavedMusicTrack[]): void {
    this.customTracks = tracks;
    // If the currently selected custom track was deleted, fallback to bgm_auto
    if (
      !this.isBuiltIn(this.selectedTrackId) &&
      !this.customTracks.some((t) => t.id === this.selectedTrackId)
    ) {
      this.selectedTrackId = 'bgm_auto';
      this.onTrackChangeCallback?.('bgm_auto');
      this.restartPlayback();
    }
  }

  public isBuiltIn(id: string): id is BuiltInTrackId {
    return BUILT_IN_TRACKS.some((t) => t.id === id);
  }

  public getEffectiveVolume(): number {
    return this.muted || !this.bgmEnabled ? 0 : this.bgmVolume;
  }

  public unlockAndStart(): void {
    if (typeof window === 'undefined') return;
    this.unlocked = true;
    this.ensureContext();
    this.restartPlayback();
  }

  public setSceneMode(mode: MusicSceneMode): void {
    if (this.sceneMode === mode) return;
    this.sceneMode = mode;
    if (this.selectedTrackId === 'bgm_auto' && this.unlocked) {
      this.restartPlayback();
    }
  }

  public setSelectedTrack(trackId: string): void {
    this.selectedTrackId = trackId;
    if (this.unlocked) {
      this.restartPlayback();
    }
  }

  public setBgmEnabled(enabled: boolean): void {
    this.bgmEnabled = enabled;
    this.applyVolume();
    if (!enabled) {
      this.stopAll();
    } else if (this.unlocked) {
      this.restartPlayback();
    }
  }

  public setBgmVolume(vol: number): void {
    this.bgmVolume = Math.max(0, Math.min(1, vol));
    this.applyVolume();
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    this.applyVolume();
    if (muted) {
      this.stopAll();
    } else if (this.unlocked && this.bgmEnabled) {
      this.restartPlayback();
    }
  }

  public setLoopMode(mode: MusicLoopMode): void {
    this.loopMode = mode;
    if (this.audioEl) {
      this.audioEl.loop = mode === 'LOOP_ONE';
    }
  }

  public seekCustomTrack(targetSec: number): void {
    if (!this.audioEl || !Number.isFinite(targetSec)) return;
    const dur = this.audioEl.duration;
    if (Number.isFinite(dur) && dur > 0) {
      this.audioEl.currentTime = Math.max(0, Math.min(dur, targetSec));
      this.onProgressCallback?.(this.audioEl.currentTime, dur);
    }
  }

  public getNextTrackId(delta: 1 | -1): string {
    const playableBuiltIns: string[] = ['bgm_citadel', 'bgm_forest', 'bgm_celestial', 'bgm_battle'];
    const allIds = [...playableBuiltIns, ...this.customTracks.map((t) => t.id)];
    const currentEffective = resolveEffectiveTrackId(this.selectedTrackId, this.sceneMode);
    const idx = allIds.indexOf(currentEffective);
    if (idx === -1) return allIds[0] ?? 'bgm_citadel';
    return allIds[(idx + delta + allIds.length) % allIds.length];
  }

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const Ctx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return null;
      try {
        this.ctx = new Ctx();
        this.masterGain = this.ctx.createGain();
        this.masterGain.gain.value = this.getEffectiveVolume();
        this.masterGain.connect(this.ctx.destination);
      } catch {
        return null;
      }
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume().catch(() => undefined);
    }
    return this.ctx;
  }

  private applyVolume(): void {
    const eff = this.getEffectiveVolume();
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(eff, this.ctx.currentTime, 0.04);
    }
    if (this.audioEl) {
      this.audioEl.volume = eff;
    }
  }

  private stopSynth(): void {
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
  }

  private stopCustomAudio(): void {
    if (this.progressTimer !== null) {
      window.clearInterval(this.progressTimer);
      this.progressTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.onended = null;
      this.audioEl.src = '';
    }
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
    this.onProgressCallback?.(0, 0);
  }

  private stopAll(): void {
    this.stopSynth();
    if (this.audioEl) {
      this.audioEl.pause();
    }
  }

  private restartPlayback(): void {
    this.stopSynth();
    if (!this.bgmEnabled || this.muted || !this.unlocked) {
      if (this.audioEl) this.audioEl.pause();
      return;
    }

    const effectiveId = resolveEffectiveTrackId(this.selectedTrackId, this.sceneMode);
    if (effectiveId in SYNTH_PATTERNS) {
      this.stopCustomAudio();
      this.startSynthPattern(effectiveId as PlayableBuiltInId);
      return;
    }

    const custom = this.customTracks.find((t) => t.id === effectiveId);
    if (custom) {
      this.startCustomTrack(custom);
      return;
    }

    // Fallback to built-in citadel
    this.stopCustomAudio();
    this.startSynthPattern('bgm_citadel');
  }

  private startCustomTrack(track: SavedMusicTrack): void {
    this.stopSynth();
    this.stopCustomAudio();
    if (typeof Audio === 'undefined' || typeof URL === 'undefined') return;

    const blob = new Blob([track.buffer.slice(0)], { type: track.mimeType || 'audio/mpeg' });
    const url = URL.createObjectURL(blob);
    this.currentObjectUrl = url;

    if (!this.audioEl) {
      this.audioEl = new Audio();
    }
    this.audioEl.src = url;
    this.audioEl.volume = this.getEffectiveVolume();
    this.audioEl.loop = this.loopMode === 'LOOP_ONE';
    this.audioEl.onended = () => {
      if (this.loopMode === 'LOOP_ALL') {
        const nextId = this.getNextTrackId(1);
        this.selectedTrackId = nextId;
        this.onTrackChangeCallback?.(nextId);
        this.restartPlayback();
      }
    };

    void this.audioEl.play().catch(() => {
      // Browser autoplay may defer until next interaction
    });

    this.progressTimer = window.setInterval(() => {
      if (!this.audioEl) return;
      const cur = this.audioEl.currentTime || 0;
      const dur = Number.isFinite(this.audioEl.duration) ? this.audioEl.duration : track.durationSec;
      this.onProgressCallback?.(cur, dur);
    }, 250);
  }

  private startSynthPattern(id: PlayableBuiltInId): void {
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain) return;

    const pattern = SYNTH_PATTERNS[id];
    const stepMs = (60 / pattern.bpm / pattern.stepsPerBeat) * 1000;
    const stepSec = stepMs / 1000;
    this.stepIdx = 0;
    this.applyVolume();

    const playStep = () => {
      if (!this.ctx || !this.masterGain || this.muted || !this.bgmEnabled) return;
      const now = this.ctx.currentTime;
      const step = this.stepIdx % pattern.totalSteps;
      const barIdx = Math.floor(step / 8);

      // Warm sustained pad on the downbeat of each bar
      if (step % 8 === 0) {
        const chord = pattern.padChords[barIdx % pattern.padChords.length];
        for (const midi of chord) {
          this.scheduleVoice(midiToHz(midi), now, stepSec * 7.8, 'sine', 0.032, 0.25, 0.45);
        }
      }

      // Bass note
      const bass = pattern.bassNotes[step];
      if (bass !== null) {
        this.scheduleVoice(
          midiToHz(bass),
          now,
          pattern.hasPercussion ? stepSec * 1.4 : stepSec * 3.6,
          'triangle',
          pattern.hasPercussion ? 0.11 : 0.08,
          0.015,
          0.08
        );
      }

      // Harp / Guzheng arpeggio
      const arp = pattern.arpNotes[step];
      if (arp !== null) {
        this.scheduleVoice(
          midiToHz(arp),
          now,
          stepSec * 1.85,
          pattern.arpType,
          pattern.hasPercussion ? 0.042 : 0.052,
          0.01,
          0.12
        );
      }

      // Lead melody
      const mel = pattern.melodyNotes[step];
      if (mel !== null) {
        const filterFreq = pattern.leadType === 'sawtooth' ? 1450 : 2800;
        this.scheduleVoice(
          midiToHz(mel),
          now,
          stepSec * 2.6,
          pattern.leadType,
          pattern.leadType === 'sawtooth' ? 0.036 : 0.068,
          0.025,
          0.18,
          filterFreq
        );
      }

      // Optional combat percussion
      if (pattern.hasPercussion) {
        if (pattern.kickSteps.includes(step)) {
          this.scheduleKick(now);
        }
        if (pattern.hatSteps.includes(step)) {
          this.scheduleHat(now);
        }
      }

      this.stepIdx = (this.stepIdx + 1) % pattern.totalSteps;
    };

    playStep();
    this.synthTimer = window.setInterval(playStep, stepMs);
  }

  private scheduleVoice(
    freq: number,
    startTime: number,
    durationSec: number,
    type: OscillatorType,
    peakGain: number,
    attackSec: number,
    releaseSec: number,
    lowpassHz?: number
  ): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.0001, startTime);
    gain.gain.linearRampToValueAtTime(peakGain, startTime + attackSec);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + Math.max(attackSec + 0.02, durationSec + releaseSec));

    if (lowpassHz) {
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(lowpassHz, startTime);
      osc.connect(filter);
      filter.connect(gain);
    } else {
      osc.connect(gain);
    }
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + durationSec + releaseSec + 0.03);
  }

  private scheduleKick(startTime: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, startTime);
    osc.frequency.exponentialRampToValueAtTime(42, startTime + 0.14);
    gain.gain.setValueAtTime(0.16, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.2);
  }

  private scheduleHat(startTime: number): void {
    if (!this.ctx || !this.masterGain) return;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    const hp = this.ctx.createBiquadFilter();
    osc.type = 'square';
    osc.frequency.setValueAtTime(6200, startTime);
    hp.type = 'highpass';
    hp.frequency.setValueAtTime(5000, startTime);
    gain.gain.setValueAtTime(0.015, startTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + 0.04);
    osc.connect(hp);
    hp.connect(gain);
    gain.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + 0.05);
  }

  public dispose(): void {
    this.stopSynth();
    this.stopCustomAudio();
    if (this.ctx) {
      void this.ctx.close().catch(() => undefined);
      this.ctx = null;
      this.masterGain = null;
    }
  }
}
