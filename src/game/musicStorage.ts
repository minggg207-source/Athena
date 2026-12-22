export interface SavedMusicTrack {
  id: string;
  title: string;
  fileName: string;
  mimeType: string;
  byteLength: number;
  durationSec: number;
  addedAt: number;
  buffer: ArrayBuffer;
}

export type MusicLoopMode = 'LOOP_ONE' | 'LOOP_ALL';

export interface MusicPreferences {
  selectedTrackId: string; // 'bgm_auto' | built-in ID | custom track ID
  bgmVolume: number; // 0..1
  sfxVolume: number; // 0..1
  bgmEnabled: boolean;
  loopMode: MusicLoopMode;
}

export const DEFAULT_MUSIC_PREFERENCES: MusicPreferences = {
  selectedTrackId: 'bgm_auto',
  bgmVolume: 0.45,
  sfxVolume: 0.85,
  bgmEnabled: true,
  loopMode: 'LOOP_ONE',
};

const DB_NAME = 'eclipse_music_library_v1';
const DB_VERSION = 1;
const STORE_NAME = 'custom_tracks';
const PREFS_KEY = 'eclipse_music_prefs_v1';
export const MAX_CUSTOM_AUDIO_BYTES = 50 * 1024 * 1024; // 50 MB per track

const SUPPORTED_EXT_RE = /\.(mp3|wav|ogg|m4a|aac|flac|webm|opus)$/i;

export function isSupportedAudioFile(file: { name: string; type?: string; size?: number }): boolean {
  const mime = (file.type ?? '').toLowerCase();
  const hasValidType = mime.startsWith('audio/') || SUPPORTED_EXT_RE.test(file.name);
  if (!hasValidType) return false;
  if (typeof file.size === 'number' && (file.size <= 0 || file.size > MAX_CUSTOM_AUDIO_BYTES)) {
    return false;
  }
  return true;
}

export function stripAudioExtension(fileName: string): string {
  const base = fileName.replace(/^.*[\\/]/, '').replace(SUPPORTED_EXT_RE, '').trim();
  return base || 'Nhạc tùy chỉnh';
}

export function formatTrackDuration(sec: number): string {
  if (!Number.isFinite(sec) || sec <= 0) return '--:--';
  const total = Math.floor(sec);
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatByteSize(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function loadMusicPreferences(): MusicPreferences {
  if (typeof window === 'undefined') return { ...DEFAULT_MUSIC_PREFERENCES };
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return { ...DEFAULT_MUSIC_PREFERENCES };
    const parsed = JSON.parse(raw) as Partial<MusicPreferences>;
    return {
      selectedTrackId:
        typeof parsed.selectedTrackId === 'string' && parsed.selectedTrackId.trim()
          ? parsed.selectedTrackId
          : DEFAULT_MUSIC_PREFERENCES.selectedTrackId,
      bgmVolume:
        typeof parsed.bgmVolume === 'number' && Number.isFinite(parsed.bgmVolume)
          ? Math.max(0, Math.min(1, parsed.bgmVolume))
          : DEFAULT_MUSIC_PREFERENCES.bgmVolume,
      sfxVolume:
        typeof parsed.sfxVolume === 'number' && Number.isFinite(parsed.sfxVolume)
          ? Math.max(0, Math.min(1, parsed.sfxVolume))
          : DEFAULT_MUSIC_PREFERENCES.sfxVolume,
      bgmEnabled:
        typeof parsed.bgmEnabled === 'boolean'
          ? parsed.bgmEnabled
          : DEFAULT_MUSIC_PREFERENCES.bgmEnabled,
      loopMode: parsed.loopMode === 'LOOP_ALL' ? 'LOOP_ALL' : 'LOOP_ONE',
    };
  } catch {
    return { ...DEFAULT_MUSIC_PREFERENCES };
  }
}

export function saveMusicPreferences(prefs: MusicPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage quota errors
  }
}

export interface MusicStorageAdapter {
  getAll(): Promise<SavedMusicTrack[]>;
  put(track: SavedMusicTrack): Promise<void>;
  delete(id: string): Promise<void>;
  clear(): Promise<void>;
}

function openMusicDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open music IndexedDB.'));
  });
}

export const indexedDbMusicAdapter: MusicStorageAdapter = {
  async getAll(): Promise<SavedMusicTrack[]> {
    const db = await openMusicDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        const valid = rows
          .filter(
            (r): r is SavedMusicTrack =>
              Boolean(r) &&
              typeof r.id === 'string' &&
              typeof r.title === 'string' &&
              typeof r.fileName === 'string' &&
              r.buffer instanceof ArrayBuffer &&
              r.buffer.byteLength > 0
          )
          .sort((a, b) => a.addedAt - b.addedAt);
        resolve(valid);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to load music tracks.'));
      tx.oncomplete = () => db.close();
    });
  },

  async put(track: SavedMusicTrack): Promise<void> {
    const db = await openMusicDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const safeRecord: SavedMusicTrack = {
        ...track,
        byteLength: track.buffer.byteLength,
        buffer: track.buffer.slice(0),
      };
      const req = store.put(safeRecord);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to save music track.'));
      tx.oncomplete = () => db.close();
    });
  },

  async delete(id: string): Promise<void> {
    const db = await openMusicDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to delete music track.'));
      tx.oncomplete = () => db.close();
    });
  },

  async clear(): Promise<void> {
    const db = await openMusicDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to clear music tracks.'));
      tx.oncomplete = () => db.close();
    });
  },
};

export function createMemoryMusicAdapter(): MusicStorageAdapter {
  const map = new Map<string, SavedMusicTrack>();
  return {
    async getAll() {
      return [...map.values()]
        .sort((a, b) => a.addedAt - b.addedAt)
        .map((r) => ({ ...r, buffer: r.buffer.slice(0) }));
    },
    async put(track) {
      map.set(track.id, {
        ...track,
        byteLength: track.buffer.byteLength,
        buffer: track.buffer.slice(0),
      });
    },
    async delete(id) {
      map.delete(id);
    },
    async clear() {
      map.clear();
    },
  };
}

export async function saveMusicTrack(
  track: SavedMusicTrack,
  adapter: MusicStorageAdapter = indexedDbMusicAdapter
): Promise<boolean> {
  if (
    !track.id ||
    !track.fileName ||
    track.buffer.byteLength <= 0 ||
    track.buffer.byteLength > MAX_CUSTOM_AUDIO_BYTES
  ) {
    return false;
  }
  try {
    await adapter.put(track);
    return true;
  } catch {
    return false;
  }
}

export async function loadAllMusicTracks(
  adapter: MusicStorageAdapter = indexedDbMusicAdapter
): Promise<SavedMusicTrack[]> {
  try {
    return await adapter.getAll();
  } catch {
    return [];
  }
}

export async function deleteMusicTrack(
  id: string,
  adapter: MusicStorageAdapter = indexedDbMusicAdapter
): Promise<boolean> {
  if (!id) return false;
  try {
    await adapter.delete(id);
    return true;
  } catch {
    return false;
  }
}

export async function probeAudioDurationSec(buffer: ArrayBuffer, mimeType: string): Promise<number> {
  if (typeof window === 'undefined' || typeof Audio === 'undefined' || typeof URL === 'undefined') {
    return 0;
  }
  const url = URL.createObjectURL(new Blob([buffer], { type: mimeType || 'audio/mpeg' }));
  return new Promise((resolve) => {
    const audio = new Audio();
    const finish = (sec: number) => {
      audio.src = '';
      URL.revokeObjectURL(url);
      resolve(Number.isFinite(sec) && sec > 0 ? sec : 0);
    };
    const timer = window.setTimeout(() => finish(0), 2500);
    audio.preload = 'metadata';
    audio.onloadedmetadata = () => {
      window.clearTimeout(timer);
      finish(audio.duration);
    };
    audio.onerror = () => {
      window.clearTimeout(timer);
      finish(0);
    };
    audio.src = url;
  });
}
