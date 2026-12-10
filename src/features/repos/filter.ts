import type { Visibility } from '../../lib/github/client';
import { isChanged, type RepoRow } from './model';

export interface RepoFilter {
  query: string;
  visibility: 'all' | Visibility;
  status: 'all' | 'active' | 'archived';
  permission: 'all' | 'admin' | 'readonly';
  kind: 'all' | 'source' | 'fork';
  onlyChanged: boolean;
  onlySelected: boolean;
  onlyNoDescription: boolean;
  sort: 'name-asc' | 'name-desc' | 'pushed-desc' | 'pushed-asc' | 'stars-desc';
}

export const DEFAULT_FILTER: RepoFilter = {
  query: '',
  visibility: 'all',
  status: 'all',
  permission: 'all',
  kind: 'all',
  onlyChanged: false,
  onlySelected: false,
  onlyNoDescription: false,
  sort: 'name-asc',
};

export function isFilterActive(f: RepoFilter): boolean {
  return (Object.keys(DEFAULT_FILTER) as (keyof RepoFilter)[]).some((k) => k !== 'sort' && f[k] !== DEFAULT_FILTER[k]);
}

function time(s: string | null): number {
  return s ? Date.parse(s) : 0;
}

export function filterRows(rows: RepoRow[], f: RepoFilter): RepoRow[] {
  const words = f.query.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const matched = rows.filter((r) => {
    if (f.visibility !== 'all' && r.visibility !== f.visibility) return false;
    if (f.status === 'active' && r.archived) return false;
    if (f.status === 'archived' && !r.archived) return false;
    if (f.permission === 'admin' && !r.admin) return false;
    if (f.permission === 'readonly' && r.admin) return false;
    if (f.kind === 'source' && r.fork) return false;
    if (f.kind === 'fork' && !r.fork) return false;
    if (f.onlyChanged && !isChanged(r)) return false;
    if (f.onlySelected && !r.selected) return false;
    if (f.onlyNoDescription && r.description.trim() !== '') return false;
    if (words.length > 0) {
      const hay = `${r.fullName} ${r.description} ${r.original} ${r.language ?? ''}`.toLowerCase();
      if (!words.every((w) => hay.includes(w))) return false;
    }
    return true;
  });

  const compare: Record<RepoFilter['sort'], (a: RepoRow, b: RepoRow) => number> = {
    'name-asc': (a, b) => a.fullName.localeCompare(b.fullName),
    'name-desc': (a, b) => b.fullName.localeCompare(a.fullName),
    'pushed-desc': (a, b) => time(b.pushedAt) - time(a.pushedAt),
    'pushed-asc': (a, b) => time(a.pushedAt) - time(b.pushedAt),
    'stars-desc': (a, b) => b.stars - a.stars || a.fullName.localeCompare(b.fullName),
  };
  return matched.sort(compare[f.sort]);
}

/** URL のクエリ（#/repos?changed=1 など）から初期の絞り込み条件を作る。ダッシュボードからのリンク用 */
export function filterFromQuery(query: URLSearchParams): RepoFilter {
  return {
    ...DEFAULT_FILTER,
    onlyChanged: query.get('changed') === '1',
    onlySelected: query.get('selected') === '1',
    onlyNoDescription: query.get('empty') === '1',
    status: query.get('archived') === '1' ? 'archived' : DEFAULT_FILTER.status,
  };
}
