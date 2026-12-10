import { memo, type Dispatch } from 'react';
import { Badge } from '../../../components/ui/Badge';
import { cx } from '../../../components/ui/cx';
import { Icon } from '../../../components/ui/Icon';
import { formatDateTime, formatNumber } from '../../../lib/format';
import { isChanged, MAX_DESCRIPTION_LENGTH, normalizeDescription, type RepoRow, type WorkspaceAction } from '../model';
import { ResultCell } from './ResultCell';

interface Props {
  rows: RepoRow[];
  dispatch: Dispatch<WorkspaceAction>;
  disabled: boolean;
}

/** リポジトリ一覧の表（旧スプレッドシートの「リポジトリ」シート） */
export function RepoTable({ rows, dispatch, disabled }: Props) {
  const selectedCount = rows.filter((r) => r.selected).length;
  const allSelected = rows.length > 0 && selectedCount === rows.length;

  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-surface shadow-card">
      <table className="w-full min-w-[960px] border-collapse text-left text-sm">
        <caption className="visually-hidden">リポジトリ一覧。説明は表の中で直接編集できます。</caption>
        <thead className="sticky top-0 z-10 bg-surface-muted text-fg">
          <tr className="border-b-2 border-line-strong">
            <th scope="col" className="w-12 px-3 py-3">
              <input
                type="checkbox"
                className="size-5 cursor-pointer align-middle accent-primary"
                aria-label="表示中のリポジトリをすべて選択"
                checked={allSelected}
                // React 19：ref に関数を渡して indeterminate（一部選択）を DOM に反映する
                ref={(el) => {
                  if (el) el.indeterminate = selectedCount > 0 && !allSelected;
                }}
                disabled={disabled || rows.length === 0}
                onChange={(e) => dispatch({ type: 'select', ids: rows.map((r) => r.id), selected: e.target.checked })}
              />
            </th>
            <th scope="col" className="w-[26%] px-3 py-3 font-bold">
              リポジトリ
            </th>
            <th scope="col" className="px-3 py-3 font-bold">
              説明（編集可）
            </th>
            <th scope="col" className="w-36 px-3 py-3 font-bold">
              最終プッシュ
            </th>
            <th scope="col" className="w-56 px-3 py-3 font-bold">
              反映結果
            </th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <RepoTableRow key={row.id} row={row} dispatch={dispatch} disabled={disabled} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * 1 行。説明の入力ごとに一覧全体が再描画されるため、数百件でも入力が重くならないよう memo する
 * （Reducer は変更のない行のオブジェクトを使い回すので、編集した行だけが再描画される）。
 */
const RepoTableRow = memo(function RepoTableRow({
  row,
  dispatch,
  disabled,
}: {
  row: RepoRow;
  dispatch: Dispatch<WorkspaceAction>;
  disabled: boolean;
}) {
  const changed = isChanged(row);
  const length = normalizeDescription(row.description).length;
  const tooLong = length > MAX_DESCRIPTION_LENGTH;
  const readOnlyReason = row.archived ? 'アーカイブ済みのため編集できません' : !row.admin ? '編集権限がありません' : null;
  const counterId = `desc-count-${row.id}`;
  const noteId = `desc-note-${row.id}`;

  return (
    <tr className={cx('border-b border-line align-top last:border-b-0', row.selected ? 'bg-danger-subtle' : 'hover:bg-surface-muted/60')}>
      <td className="px-3 py-3">
        <input
          type="checkbox"
          className="mt-1 size-5 cursor-pointer accent-primary"
          aria-label={`${row.fullName} を選択`}
          checked={row.selected}
          disabled={disabled}
          onChange={(e) => dispatch({ type: 'select', ids: [row.id], selected: e.target.checked })}
        />
      </td>
      <th scope="row" className="px-3 py-3 font-normal">
        <a
          href={row.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-start gap-1 font-mono text-sm font-bold break-all"
        >
          {row.fullName}
          <Icon name="external" className="mt-0.5 size-4" />
          <span className="visually-hidden">（GitHub を新しいタブで開く）</span>
        </a>
        <div className="mt-1.5 flex flex-wrap gap-1">
          <Badge tone={row.visibility === 'public' ? 'primary' : 'neutral'}>{row.visibility}</Badge>
          {row.archived && <Badge tone="warning">アーカイブ済み</Badge>}
          {row.fork && <Badge>フォーク</Badge>}
          {!row.admin && (
            <Badge>
              <Icon name="lock" className="size-3" />
              権限なし
            </Badge>
          )}
        </div>
        <p className="mt-1 text-xs text-fg-muted">
          ID {row.id}
          {row.language && ` ・ ${row.language}`} ・ ★ {formatNumber(row.stars)}
        </p>
      </th>
      <td className="px-3 py-3">
        <textarea
          value={row.description}
          onChange={(e) => dispatch({ type: 'edit', id: row.id, description: e.target.value })}
          readOnly={readOnlyReason !== null || disabled}
          rows={2}
          aria-label={`${row.fullName} の説明`}
          aria-describedby={`${counterId}${readOnlyReason ? ` ${noteId}` : ''}`}
          aria-invalid={tooLong || undefined}
          className={cx(
            'block w-full resize-y rounded-lg border px-3 py-2 text-sm leading-relaxed text-fg',
            changed ? 'border-2 border-warning-line bg-warning-subtle' : 'border-line-strong bg-surface',
            tooLong && 'border-2 border-danger',
            'read-only:cursor-default read-only:border-line read-only:bg-surface-muted',
          )}
        />
        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs">
          {changed && (
            <>
              <Badge tone="warning">
                <Icon name="edit" className="size-3" />
                未反映
              </Badge>
              <button
                type="button"
                className="inline-flex items-center gap-1 rounded-md px-1 font-bold text-secondary underline underline-offset-2 hover:bg-secondary-hover-bg"
                onClick={() => dispatch({ type: 'revert', id: row.id })}
                disabled={disabled}
              >
                <Icon name="undo" className="size-3.5" />
                元に戻す
                <span className="visually-hidden">（{row.fullName}）</span>
              </button>
            </>
          )}
          {readOnlyReason && (
            <span id={noteId} className="text-fg-muted">
              {readOnlyReason}
            </span>
          )}
          <span id={counterId} className={cx('ml-auto tabular-nums', tooLong ? 'font-bold text-danger-fg' : 'text-fg-muted')}>
            {length} / {MAX_DESCRIPTION_LENGTH} 文字{tooLong && '（超過）'}
          </span>
        </div>
      </td>
      <td className="px-3 py-3 whitespace-nowrap text-fg-muted tabular-nums">{formatDateTime(row.pushedAt)}</td>
      <td className="px-3 py-3">
        <ResultCell result={row.result} />
      </td>
    </tr>
  );
});
