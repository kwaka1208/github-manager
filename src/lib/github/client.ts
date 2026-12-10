import { z } from 'zod';

/**
 * GitHub REST API クライアント（ブラウザから直接呼ぶ）。
 * api.github.com は CORS に対応しているので、サーバーを介さずに使える。
 * 旧版の UrlFetchApp（GAS）を fetch に置き換えたもの。
 */
export const GITHUB_API_BASE = 'https://api.github.com';
export const GITHUB_API_VERSION = '2022-11-28';
const PER_PAGE = 100;

/** API レスポンスはここで検証し、アプリ内部には型の保証されたデータだけを渡す */
const repoSchema = z.object({
  id: z.number(),
  full_name: z.string(),
  description: z.string().nullable(),
  private: z.boolean(),
  visibility: z.string().optional(),
  archived: z.boolean(),
  fork: z.boolean(),
  language: z.string().nullable().optional(),
  stargazers_count: z.number().optional(),
  html_url: z.string(),
  pushed_at: z.string().nullable(),
  permissions: z.object({ admin: z.boolean() }).partial().optional(),
});

const userSchema = z.object({ login: z.string() });

export type Visibility = 'public' | 'private' | 'internal';

export interface GitHubRepo {
  id: number;
  fullName: string;
  description: string;
  visibility: Visibility;
  archived: boolean;
  fork: boolean;
  language: string | null;
  stars: number;
  admin: boolean;
  url: string;
  pushedAt: string | null;
}

export class GitHubApiError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.name = 'GitHubApiError';
    this.status = status;
  }
}

const STATUS_HINTS: Record<number, string> = {
  401: 'トークンが無効か期限切れです',
  403: '権限不足、または API の利用上限に達しています',
  404: 'リポジトリが見つからないか、トークンに権限がありません',
  422: '入力内容が GitHub に受け付けられませんでした',
};

async function toError(res: Response): Promise<GitHubApiError> {
  let detail = '';
  try {
    const body: unknown = await res.json();
    if (body && typeof body === 'object' && 'message' in body && typeof body.message === 'string') detail = body.message;
  } catch {
    detail = '';
  }
  let hint = STATUS_HINTS[res.status];
  if (res.status === 403 && res.headers.get('x-ratelimit-remaining') === '0') {
    const reset = Number(res.headers.get('x-ratelimit-reset'));
    hint = 'API の利用上限に達しました' + (reset ? `（${new Date(reset * 1000).toLocaleTimeString('ja-JP')} に回復）` : '');
  }
  const message = `HTTP ${res.status}${hint ? `（${hint}）` : ''}${detail ? `：${detail}` : ''}`;
  return new GitHubApiError(res.status, message);
}

/** Link ヘッダーから次ページの URL を取り出す */
export function nextPageUrl(link: string | null): string | null {
  const m = link?.match(/<([^>]+)>;\s*rel="next"/);
  return m?.[1] ?? null;
}

/** `owner/name` を API の URL に変換する（各部分をエンコード） */
export function repoApiUrl(fullName: string): string {
  const [owner = '', name = ''] = fullName.split('/');
  return `${GITHUB_API_BASE}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(name)}`;
}

function toVisibility(v: string | undefined, isPrivate: boolean): Visibility {
  if (v === 'public' || v === 'private' || v === 'internal') return v;
  return isPrivate ? 'private' : 'public';
}

export function toGitHubRepo(raw: unknown): GitHubRepo {
  const r = repoSchema.parse(raw);
  return {
    id: r.id,
    fullName: r.full_name,
    description: r.description ?? '',
    visibility: toVisibility(r.visibility, r.private),
    archived: r.archived,
    fork: r.fork,
    language: r.language ?? null,
    stars: r.stargazers_count ?? 0,
    admin: r.permissions?.admin ?? false,
    url: r.html_url,
    pushedAt: r.pushed_at,
  };
}

export interface GitHubClient {
  getAuthenticatedLogin(): Promise<string>;
  /** target が空なら自分が所有するリポジトリ、文字列なら Organization のリポジトリ */
  listRepos(target: string, onPage?: (count: number) => void): Promise<GitHubRepo[]>;
  updateRepo(fullName: string, patch: { description?: string; archived?: boolean }): Promise<GitHubRepo>;
  deleteRepo(fullName: string): Promise<void>;
}

export function createGitHubClient(token: string, fetchImpl: typeof fetch = (...args) => fetch(...args)): GitHubClient {
  const request = async (method: string, url: string, body?: unknown): Promise<Response> => {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': GITHUB_API_VERSION,
    };
    const init: RequestInit = { method, headers, cache: 'no-store' };
    if (body !== undefined) {
      headers['Content-Type'] = 'application/json';
      init.body = JSON.stringify(body);
    }
    let res: Response;
    try {
      res = await fetchImpl(url, init);
    } catch (e) {
      throw new GitHubApiError(
        0,
        `GitHub に接続できませんでした（ネットワークを確認してください）${e instanceof Error ? `：${e.message}` : ''}`,
      );
    }
    if (!res.ok) throw await toError(res);
    return res;
  };

  return {
    async getAuthenticatedLogin() {
      const res = await request('GET', `${GITHUB_API_BASE}/user`);
      return userSchema.parse(await res.json()).login;
    },

    async listRepos(target, onPage) {
      let url: string | null = target
        ? `${GITHUB_API_BASE}/orgs/${encodeURIComponent(target)}/repos?type=all&per_page=${PER_PAGE}`
        : `${GITHUB_API_BASE}/user/repos?affiliation=owner&per_page=${PER_PAGE}`;
      const repos: GitHubRepo[] = [];
      while (url) {
        const res = await request('GET', url);
        const page = z.array(z.unknown()).parse(await res.json());
        repos.push(...page.map(toGitHubRepo));
        onPage?.(repos.length);
        url = nextPageUrl(res.headers.get('link'));
      }
      return repos.sort((a, b) => a.fullName.localeCompare(b.fullName));
    },

    async updateRepo(fullName, patch) {
      const res = await request('PATCH', repoApiUrl(fullName), patch);
      return toGitHubRepo(await res.json());
    },

    async deleteRepo(fullName) {
      await request('DELETE', repoApiUrl(fullName));
    },
  };
}
