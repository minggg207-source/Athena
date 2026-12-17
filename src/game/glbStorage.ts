export interface SavedGlbRecord {
  templateId: string;
  fileName: string;
  byteLength: number;
  updatedAt: number;
  buffer: ArrayBuffer;
}

const DB_NAME = 'eclipse_3d_models_v1';
const DB_VERSION = 1;
const STORE_NAME = 'hero_glbs';

export interface GlbStorageAdapter {
  getAll(): Promise<SavedGlbRecord[]>;
  put(record: SavedGlbRecord): Promise<void>;
  delete(templateId: string): Promise<void>;
  clear(): Promise<void>;
}

function openGlbDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is unavailable in this environment.'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'templateId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Failed to open IndexedDB.'));
  });
}

export const indexedDbGlbAdapter: GlbStorageAdapter = {
  async getAll(): Promise<SavedGlbRecord[]> {
    const db = await openGlbDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAll();
      req.onsuccess = () => {
        const rows = Array.isArray(req.result) ? req.result : [];
        const valid = rows.filter(
          (r): r is SavedGlbRecord =>
            Boolean(r) &&
            typeof r.templateId === 'string' &&
            typeof r.fileName === 'string' &&
            r.buffer instanceof ArrayBuffer &&
            r.buffer.byteLength > 0
        );
        resolve(valid);
      };
      req.onerror = () => reject(req.error ?? new Error('Failed to read GLB records.'));
      tx.oncomplete = () => db.close();
    });
  },

  async put(record: SavedGlbRecord): Promise<void> {
    const db = await openGlbDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      // Clone buffer so callers retaining/parsing another copy remain safe
      const safeRecord: SavedGlbRecord = {
        templateId: record.templateId,
        fileName: record.fileName,
        byteLength: record.buffer.byteLength,
        updatedAt: record.updatedAt,
        buffer: record.buffer.slice(0),
      };
      const req = store.put(safeRecord);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to save GLB record.'));
      tx.oncomplete = () => db.close();
    });
  },

  async delete(templateId: string): Promise<void> {
    const db = await openGlbDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.delete(templateId);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to delete GLB record.'));
      tx.oncomplete = () => db.close();
    });
  },

  async clear(): Promise<void> {
    const db = await openGlbDatabase();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.clear();
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error ?? new Error('Failed to clear GLB records.'));
      tx.oncomplete = () => db.close();
    });
  },
};

export function createMemoryGlbAdapter(): GlbStorageAdapter {
  const map = new Map<string, SavedGlbRecord>();
  return {
    async getAll() {
      return [...map.values()].map((r) => ({ ...r, buffer: r.buffer.slice(0) }));
    },
    async put(record) {
      map.set(record.templateId, {
        ...record,
        byteLength: record.buffer.byteLength,
        buffer: record.buffer.slice(0),
      });
    },
    async delete(templateId) {
      map.delete(templateId);
    },
    async clear() {
      map.clear();
    },
  };
}

export async function saveGlbModel(
  record: SavedGlbRecord,
  adapter: GlbStorageAdapter = indexedDbGlbAdapter
): Promise<boolean> {
  if (!record.templateId || !record.fileName || record.buffer.byteLength <= 0) {
    return false;
  }
  try {
    await adapter.put(record);
    return true;
  } catch {
    return false;
  }
}

export async function loadAllGlbModels(
  adapter: GlbStorageAdapter = indexedDbGlbAdapter
): Promise<SavedGlbRecord[]> {
  try {
    return await adapter.getAll();
  } catch {
    return [];
  }
}

export async function deleteGlbModel(
  templateId: string,
  adapter: GlbStorageAdapter = indexedDbGlbAdapter
): Promise<boolean> {
  if (!templateId) return false;
  try {
    await adapter.delete(templateId);
    return true;
  } catch {
    return false;
  }
}

export async function clearAllGlbModels(
  adapter: GlbStorageAdapter = indexedDbGlbAdapter
): Promise<boolean> {
  try {
    await adapter.clear();
    return true;
  } catch {
    return false;
  }
}
