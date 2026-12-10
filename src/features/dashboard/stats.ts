import { isChanged, type RepoRow } from '../repos/model';

export interface DashboardStats {
  total: number;
  public: number;
  private: number;
  internal: number;
  archived: number;
  active: number;
  forks: number;
  noDescription: number;
  pending: number;
  selected: number;
  admin: number;
  /** 言語の上位（件数の多い順）。残りは「その他」にまとめる */
  languages: { name: string; count: number }[];
  /** 最近の操作結果（新しい順） */
  recent: RepoRow[];
}

export function computeStats(rows: RepoRow[], topLanguages = 6, recentCount = 8): DashboardStats {
  const count = (fn: (r: RepoRow) => boolean) => rows.filter(fn).length;

  const langMap = new Map<string, number>();
  for (const r of rows) {
    const name = r.language ?? '（なし）';
    langMap.set(name, (langMap.get(name) ?? 0) + 1);
  }
  const sorted = [...langMap.entries()]
    .map(([name, n]) => ({ name, count: n }))
    .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  const languages = sorted.slice(0, topLanguages);
  const rest = sorted.slice(topLanguages).reduce((sum, l) => sum + l.count, 0);
  if (rest > 0) languages.push({ name: 'その他', count: rest });

  return {
    total: rows.length,
    public: count((r) => r.visibility === 'public'),
    private: count((r) => r.visibility === 'private'),
    internal: count((r) => r.visibility === 'internal'),
    archived: count((r) => r.archived),
    active: count((r) => !r.archived),
    forks: count((r) => r.fork),
    noDescription: count((r) => r.description.trim() === ''),
    pending: count(isChanged),
    selected: count((r) => r.selected),
    admin: count((r) => r.admin),
    languages,
    recent: rows
      .filter((r) => r.result)
      .sort((a, b) => (b.result?.at ?? '').localeCompare(a.result?.at ?? ''))
      .slice(0, recentCount),
  };
}
