import type { PeriodConfig, ShiftInput } from '../types/courier';

const DB_NAME = 'courier_pro_idb';
const DB_VERSION = 2;
const STORE_NAME = 'periods_cache';
const SYNC_QUEUE_STORE = 'sync_queue';

export type SyncOperation =
  | {
      id: string;
      userId: string;
      type: 'upsert_shift';
      shift: ShiftInput;
      createdAt: number;
    }
  | {
      id: string;
      userId: string;
      type: 'delete_shift';
      shiftId: string;
      periodId: string;
      createdAt: number;
    }
  | {
      id: string;
      userId: string;
      type: 'update_period_rates';
      periodId: string;
      patch: Partial<Pick<PeriodConfig, 'bonus1Rate' | 'bonus2Rate' | 'bonus3Rate' | 'depositPerDay'>>;
      createdAt: number;
    };

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'userId' });
      }
      if (!db.objectStoreNames.contains(SYNC_QUEUE_STORE)) {
        const queueStore = db.createObjectStore(SYNC_QUEUE_STORE, {
          keyPath: 'id',
        });
        queueStore.createIndex('by_user', 'userId', { unique: false });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function readCachedPeriods(userId: string): Promise<PeriodConfig[] | null> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(userId);
      req.onsuccess = () => {
        const result = req.result as { userId: string; periods: PeriodConfig[] } | undefined;
        resolve(result?.periods ?? null);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

export async function writeCachedPeriods(
  userId: string,
  periods: PeriodConfig[]
): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put({ userId, periods, updatedAt: Date.now() });
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore IndexedDB errors
  }
}

export async function readSyncQueue(userId: string): Promise<SyncOperation[]> {
  try {
    const db = await openDb();
    return await new Promise((resolve, reject) => {
      const tx = db.transaction(SYNC_QUEUE_STORE, 'readonly');
      const store = tx.objectStore(SYNC_QUEUE_STORE);
      const idx = store.index('by_user');
      const req = idx.getAll(userId);
      req.onsuccess = () => {
        const items = (req.result ?? []) as SyncOperation[];
        items.sort((a, b) => a.createdAt - b.createdAt);
        resolve(items);
      };
      req.onerror = () => reject(req.error);
    });
  } catch {
    return [];
  }
}

export async function enqueueSyncOp(op: SyncOperation): Promise<number> {
  try {
    const existing = await readSyncQueue(op.userId);
    const db = await openDb();

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SYNC_QUEUE_STORE, 'readwrite');
      const store = tx.objectStore(SYNC_QUEUE_STORE);

      let skipAdd = false;

      for (const prev of existing) {
        if (
          op.type === 'upsert_shift' &&
          prev.type === 'upsert_shift' &&
          prev.shift.id === op.shift.id
        ) {
          store.delete(prev.id);
        } else if (op.type === 'delete_shift') {
          if (prev.type === 'upsert_shift' && prev.shift.id === op.shiftId) {
            store.delete(prev.id);
            if (op.shiftId.startsWith('custom-')) {
              skipAdd = true;
            }
          }
        } else if (
          op.type === 'update_period_rates' &&
          prev.type === 'update_period_rates' &&
          prev.periodId === op.periodId
        ) {
          store.delete(prev.id);
          op = {
            ...op,
            patch: { ...prev.patch, ...op.patch },
          };
        }
      }

      if (!skipAdd) {
        store.put(op);
      }

      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });

    const updated = await readSyncQueue(op.userId);
    return updated.length;
  } catch {
    return 0;
  }
}

export async function removeSyncOp(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SYNC_QUEUE_STORE, 'readwrite');
      const store = tx.objectStore(SYNC_QUEUE_STORE);
      const req = store.delete(id);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });
  } catch {
    // ignore
  }
}

export async function clearSyncQueue(userId: string): Promise<void> {
  try {
    const existing = await readSyncQueue(userId);
    if (existing.length === 0) return;
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(SYNC_QUEUE_STORE, 'readwrite');
      const store = tx.objectStore(SYNC_QUEUE_STORE);
      for (const op of existing) {
        store.delete(op.id);
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
  } catch {
    // ignore
  }
}
