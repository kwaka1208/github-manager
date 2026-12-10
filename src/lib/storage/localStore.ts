import { storageKey } from './namespace';

type Area = 'local' | 'session';

function area(kind: Area): Storage | null {
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    // プライベートモードやストレージ無効時は例外になることがある
    return null;
  }
}

/** 名前空間付きで JSON を読む。壊れた値や未保存なら null */
export function readJson(name: string, kind: Area = 'local'): unknown {
  const raw = area(kind)?.getItem(storageKey(name));
  if (raw == null) return null;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return null;
  }
}

export function writeJson(name: string, value: unknown, kind: Area = 'local'): void {
  try {
    area(kind)?.setItem(storageKey(name), JSON.stringify(value));
  } catch (e) {
    console.warn(`ストレージに保存できませんでした: ${name}`, e);
  }
}

export function removeItem(name: string, kind: Area = 'local'): void {
  area(kind)?.removeItem(storageKey(name));
}

/** この名前空間に属するキーをすべて消す（他のアプリのデータには触らない） */
export function clearNamespace(prefix: string): void {
  for (const kind of ['local', 'session'] as const) {
    const s = area(kind);
    if (!s) continue;
    const keys: string[] = [];
    for (let i = 0; i < s.length; i++) {
      const key = s.key(i);
      if (key?.startsWith(`${prefix}:`)) keys.push(key);
    }
    keys.forEach((k) => s.removeItem(k));
  }
}
