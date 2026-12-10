import { useSyncExternalStore } from 'react';

/**
 * ハッシュルーティング（#/repos など）。
 * GitHub Pages はサーバー側の書き換えができないため、パスではなくハッシュで画面を切り替える。
 * これでリロードしても常に index.html が返り、リポジトリ名（ベースパス）にも依存しない。
 */
export const ROUTES = {
  dashboard: '/',
  repos: '/repos',
  data: '/data',
  settings: '/settings',
  help: '/help',
} as const;

export type RoutePath = (typeof ROUTES)[keyof typeof ROUTES];

export interface Location {
  path: string;
  query: URLSearchParams;
  /** 再マウントの key などに使う生の値 */
  raw: string;
}

function readHash(): string {
  return window.location.hash.replace(/^#/, '') || '/';
}

function subscribe(cb: () => void): () => void {
  window.addEventListener('hashchange', cb);
  return () => window.removeEventListener('hashchange', cb);
}

export function useLocation(): Location {
  const raw = useSyncExternalStore(subscribe, readHash, () => '/');
  const [path = '/', search = ''] = raw.split('?');
  return { path, query: new URLSearchParams(search), raw };
}

/** href 属性に入れる値 */
export function href(path: RoutePath, query?: Record<string, string>): string {
  const qs = query ? `?${new URLSearchParams(query).toString()}` : '';
  return `#${path}${qs}`;
}
