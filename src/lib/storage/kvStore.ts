import { NAMESPACE } from './namespace';
import { readJson, removeItem, writeJson } from './localStore';

/**
 * 非同期のキー・バリューストア。
 * リポジトリ一覧のように件数が増えるデータは IndexedDB に保存する（localStorage の容量 5MB 前後を避けるため）。
 * IndexedDB が使えない環境では localStorage に切り替える。
 */
export interface KvStore {
  readonly backend: 'indexeddb' | 'localstorage';
  get(key: string): Promise<unknown>;
  set(key: string, value: unknown): Promise<void>;
  delete(key: string): Promise<void>;
  destroy(): Promise<void>;
}

const STORE = 'kv';
/** DB 名にも名前空間を入れる（IndexedDB もオリジン単位で共有されるため） */
export const DB_NAME = NAMESPACE;

function promisify<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB の操作に失敗しました'));
  });
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB を開けませんでした'));
    req.onblocked = () => reject(new Error('IndexedDB が他のタブで使用中です'));
  });
}

function createIndexedDbStore(dbPromise: Promise<IDBDatabase>): KvStore {
  const run = async <T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> => {
    const db = await dbPromise;
    return promisify(fn(db.transaction(STORE, mode).objectStore(STORE)));
  };
  return {
    backend: 'indexeddb',
    get: (key) => run('readonly', (s) => s.get(key)) as Promise<unknown>,
    set: async (key, value) => {
      await run('readwrite', (s) => s.put(value, key));
    },
    delete: async (key) => {
      await run('readwrite', (s) => s.delete(key));
    },
    destroy: async () => {
      (await dbPromise).close();
      await promisify(indexedDB.deleteDatabase(DB_NAME));
    },
  };
}

function createLocalStorageStore(): KvStore {
  const keys = new Set<string>();
  return {
    backend: 'localstorage',
    get: async (key) => readJson(`kv:${key}`),
    set: async (key, value) => {
      keys.add(key);
      writeJson(`kv:${key}`, value);
    },
    delete: async (key) => removeItem(`kv:${key}`),
    destroy: async () => keys.forEach((k) => removeItem(`kv:${k}`)),
  };
}

let instance: Promise<KvStore> | null = null;

/** ストアを取得する（初回に IndexedDB を開き、失敗したら localStorage にする） */
export function getKvStore(): Promise<KvStore> {
  instance ??= (async () => {
    if (typeof indexedDB === 'undefined') return createLocalStorageStore();
    try {
      const db = openDb();
      await db;
      return createIndexedDbStore(db);
    } catch (e) {
      console.warn('IndexedDB が使えないため localStorage に保存します', e);
      return createLocalStorageStore();
    }
  })();
  return instance;
}

/** destroy 後に再度開けるよう、キャッシュを捨てる */
export function resetKvStore(): void {
  instance = null;
}
