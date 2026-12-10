import type { RepoRow } from '../model';

/** 確認ダイアログ用のリポジトリ名リスト（多い場合はスクロール） */
export function RepoNameList({ rows }: { rows: RepoRow[] }) {
  return (
    <ul className="max-h-64 overflow-y-auto rounded-lg border border-line bg-surface-muted px-4 py-2 font-mono text-sm">
      {rows.map((r) => (
        <li key={r.id} className="py-0.5 break-all">
          {r.fullName}
        </li>
      ))}
    </ul>
  );
}
