import { describe, expect, it, vi } from 'vitest';
import { GitHubApiError, type GitHubClient } from '../../lib/github/client';
import { applyDescriptions, archiveRepos, deleteRepos } from './operations';
import { makeRow } from './testData';

function mockClient(overrides: Partial<GitHubClient> = {}): GitHubClient {
  return {
    getAuthenticatedLogin: vi.fn(async () => 'me'),
    listRepos: vi.fn(async () => []),
    updateRepo: vi.fn(async (fullName: string, patch: { description?: string }) => ({
      ...makeRow({ fullName }),
      description: patch.description ?? '',
    })),
    deleteRepo: vi.fn(async () => undefined),
    ...overrides,
  };
}

describe('applyDescriptions', () => {
  it('送れない行はスキップし、送れた行は original を更新する', async () => {
    const client = mockClient();
    const rows = [
      makeRow({ id: 1, description: 'new\nline' }),
      makeRow({ id: 2, description: 'x', archived: true }),
      makeRow({ id: 3, description: 'x', admin: false }),
      makeRow({ id: 4, description: 'a'.repeat(351) }),
    ];
    const out = await applyDescriptions(client, rows);
    expect(client.updateRepo).toHaveBeenCalledTimes(1);
    expect(client.updateRepo).toHaveBeenCalledWith('octo/repo-1', { description: 'new line' });
    expect(out.ok).toBe(1);
    expect(out.ng).toBe(3);
    const p1 = out.patches.find((p) => p.id === 1)?.patch;
    expect(p1?.original).toBe('new line');
    expect(p1?.result?.kind).toBe('success');
    expect(out.patches.find((p) => p.id === 4)?.patch.result?.message).toContain('350 文字以内');
  });

  it('API エラーは行ごとに記録する', async () => {
    const client = mockClient({
      updateRepo: vi.fn(async () => {
        throw new GitHubApiError(404, 'HTTP 404');
      }),
    });
    const out = await applyDescriptions(client, [makeRow({ id: 1, description: 'n' })]);
    expect(out.ng).toBe(1);
    expect(out.patches[0]?.patch.result?.kind).toBe('error');
  });

  it('20 件ずつ処理し、進捗を通知する', async () => {
    const client = mockClient();
    const progress: number[] = [];
    const rows = Array.from({ length: 45 }, (_, i) => makeRow({ id: i + 1, description: `d${i}` }));
    const out = await applyDescriptions(client, rows, (done) => progress.push(done));
    expect(out.ok).toBe(45);
    expect(progress.at(-1)).toBe(45);
  });
});

describe('archiveRepos', () => {
  it('アーカイブ済み・権限なしはスキップし、選択は必ず外す', async () => {
    const client = mockClient();
    const rows = [
      makeRow({ id: 1, selected: true }),
      makeRow({ id: 2, archived: true, selected: true }),
      makeRow({ id: 3, admin: false, selected: true }),
    ];
    const out = await archiveRepos(client, rows);
    expect(out.ok).toBe(1);
    expect(out.ng).toBe(2);
    expect(client.updateRepo).toHaveBeenCalledWith('octo/repo-1', { archived: true });
    expect(out.patches.every((p) => p.patch.selected === false)).toBe(true);
  });
});

describe('deleteRepos', () => {
  it('成功した行は removeIds に入り、失敗は結果に残る', async () => {
    const client = mockClient({
      deleteRepo: vi.fn(async (name: string) => {
        if (name.endsWith('-2')) throw new Error('boom');
      }),
    });
    const out = await deleteRepos(client, [makeRow({ id: 1 }), makeRow({ id: 2 }), makeRow({ id: 3, admin: false })]);
    expect(out.removeIds).toEqual([1]);
    expect(out.ng).toBe(2);
  });
});
