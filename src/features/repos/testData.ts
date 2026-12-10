import type { RepoRow } from './model';

/** テスト用の行を作る */
export function makeRow(overrides: Partial<RepoRow> = {}): RepoRow {
  const id = overrides.id ?? 1;
  const description = overrides.description ?? 'desc';
  return {
    id,
    fullName: `octo/repo-${id}`,
    description,
    original: overrides.original ?? description,
    visibility: 'public',
    archived: false,
    fork: false,
    language: 'TypeScript',
    stars: 0,
    admin: true,
    url: `https://github.com/octo/repo-${id}`,
    pushedAt: '2026-01-01T00:00:00Z',
    selected: false,
    result: null,
    ...overrides,
  };
}
