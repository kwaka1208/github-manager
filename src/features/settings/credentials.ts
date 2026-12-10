import { readJson, removeItem, writeJson } from '../../lib/storage/localStore';

/**
 * GitHub トークンの保存。
 * 既定はタブを閉じると消える sessionStorage。「このブラウザに記憶する」を選んだときだけ localStorage に置く。
 * トークンはバックアップ（JSON / CSV）には決して含めない。
 */
const NAME = 'github-token';

export function loadToken(): { token: string; remember: boolean } {
  const local = readJson(NAME, 'local');
  if (typeof local === 'string' && local) return { token: local, remember: true };
  const session = readJson(NAME, 'session');
  if (typeof session === 'string' && session) return { token: session, remember: false };
  return { token: '', remember: false };
}

export function saveToken(token: string, remember: boolean): void {
  removeItem(NAME, 'local');
  removeItem(NAME, 'session');
  if (token) writeJson(NAME, token, remember ? 'local' : 'session');
}

export function clearToken(): void {
  saveToken('', false);
}
