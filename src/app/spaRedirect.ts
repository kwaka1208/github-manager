import { resolveBasePath } from '../lib/storage/namespace';

/**
 * SPA の 404 フォールバック。
 * GitHub Pages で存在しないパス（例：/github-manager/repos）を開くと 404.html（= index.html の複製）が返る。
 * そのとき、パス部分をハッシュに付け替えてアプリのトップに移動する（例：/github-manager/#/repos）。
 * 戻り値が true なら移動中なので描画しない。
 */
export function redirectFromFallback(): boolean {
  // 相対ベース（ローカルビルド）では 404.html を使わないので何もしない
  if (!import.meta.env.BASE_URL.startsWith('/')) return false;

  const base = resolveBasePath();
  const { pathname, search, hash } = window.location;
  if (pathname === base || pathname === `${base}index.html`) return false;
  if (!pathname.startsWith(base)) return false;

  const rest = pathname
    .slice(base.length)
    .replace(/\/$/, '')
    .replace(/^index\.html$/, '');
  const target = hash || (rest ? `#/${rest}${search}` : '');
  window.location.replace(`${base}${target}`);
  return true;
}
