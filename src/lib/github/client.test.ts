import { describe, expect, it, vi } from 'vitest';
import { createGitHubClient, GitHubApiError, nextPageUrl, repoApiUrl } from './client';

const apiRepo = (id: number, name: string) => ({
  id,
  full_name: name,
  description: null,
  private: false,
  visibility: 'public',
  archived: false,
  fork: false,
  language: null,
  stargazers_count: 1,
  html_url: `https://github.com/${name}`,
  pushed_at: null,
  permissions: { admin: true },
});

describe('GitHub client', () => {
  it('Link ヘッダーをたどって全ページ取得し、名前順に並べる', async () => {
    const fetchImpl = vi.fn(async (url: string | URL | Request) => {
      const u = String(url);
      if (u.includes('page=2')) return new Response(JSON.stringify([apiRepo(1, 'me/a')]));
      return new Response(JSON.stringify([apiRepo(2, 'me/b')]), {
        headers: { link: '<https://api.github.com/user/repos?page=2>; rel="next"' },
      });
    });
    const repos = await createGitHubClient('t', fetchImpl as typeof fetch).listRepos('');
    expect(repos.map((r) => r.fullName)).toEqual(['me/a', 'me/b']);
    expect(repos[0]?.admin).toBe(true);
    expect(String(fetchImpl.mock.calls[0]?.[0])).toContain('/user/repos?affiliation=owner');
  });

  it('Organization 指定時は orgs API を使う', async () => {
    const fetchImpl = vi.fn(async () => new Response('[]'));
    await createGitHubClient('t', fetchImpl as unknown as typeof fetch).listRepos('my org');
    expect(String((fetchImpl.mock.calls[0] as unknown[])[0])).toContain('/orgs/my%20org/repos');
  });

  it('エラーにヒントを付ける', async () => {
    const fetchImpl = vi.fn(async () => new Response(JSON.stringify({ message: 'Bad credentials' }), { status: 401 }));
    const p = createGitHubClient('t', fetchImpl as unknown as typeof fetch).getAuthenticatedLogin();
    await expect(p).rejects.toBeInstanceOf(GitHubApiError);
    await expect(p).rejects.toThrow('HTTP 401（トークンが無効か期限切れです）：Bad credentials');
  });

  it('URL のユーティリティ', () => {
    expect(nextPageUrl(null)).toBeNull();
    expect(nextPageUrl('<x>; rel="prev", <y>; rel="next"')).toBe('y');
    expect(repoApiUrl('o/n.js')).toBe('https://api.github.com/repos/o/n.js');
  });
});
