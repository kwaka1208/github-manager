/**
 * ストレージの名前空間。
 *
 * GitHub Pages では `https://<user>.github.io/<repo>/` のように、同じオリジンに複数のリポジトリが並ぶ。
 * localStorage と IndexedDB はオリジン単位で共有されるため、そのままだと別リポジトリのアプリとキーが衝突する。
 * そこで「アプリ ID ＋ 公開パス」をキーの頭に付けて分離する。公開パスは実行時に求めるので、
 * Fork やテンプレートからコピーしてリポジトリ名が変わっても、ソースを書き換えずに自動で別の名前空間になる。
 *
 * 例：https://alice.github.io/github-manager/ → `github-manager@/github-manager/`
 *
 * ※ index.html の先頭スクリプト（テーマのちらつき防止）も同じ規則でキーを組み立てている。変えるときは両方を直すこと。
 */
export const APP_ID = 'github-manager';

/** 公開ベースパス（例：`/github-manager/`、ローカルでは `/`） */
export function resolveBasePath(baseUrl: string = import.meta.env.BASE_URL, href: string = window.location.href): string {
  return new URL(baseUrl, href).pathname;
}

export function resolveNamespace(basePath: string = resolveBasePath()): string {
  return `${APP_ID}@${basePath}`;
}

export const NAMESPACE = resolveNamespace();

/** 名前空間付きのキー（例：`github-manager@/github-manager/:theme`） */
export function storageKey(name: string): string {
  return `${NAMESPACE}:${name}`;
}
