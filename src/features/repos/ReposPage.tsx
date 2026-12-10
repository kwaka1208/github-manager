import { useState } from 'react';
import { href, ROUTES } from '../../app/router';
import { Page } from '../../components/layout/Page';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Icon } from '../../components/ui/Icon';
import { Notice } from '../../components/ui/Notice';
import { formatDateTime, formatNumber } from '../../lib/format';
import { useSettings } from '../settings/SettingsProvider';
import { ApplyConfirmDialog, ArchiveConfirmDialog, DeleteConfirmDialog } from './components/ConfirmDialogs';
import { FetchReposButton } from './components/FetchReposButton';
import { RepoFilters } from './components/RepoFilters';
import { RepoTable } from './components/RepoTable';
import { filterRows, type RepoFilter } from './filter';
import { isChanged } from './model';
import { useWorkspace } from './WorkspaceProvider';

type PendingDialog = 'apply' | 'archive' | 'delete' | null;

export function ReposPage({ initialFilter }: { initialFilter: RepoFilter }) {
  const { workspace, dispatch, busy, run, status } = useWorkspace();
  const { token } = useSettings();
  const [filter, setFilter] = useState(initialFilter);
  const [dialog, setDialog] = useState<PendingDialog>(null);

  const rows = workspace.rows;
  const visible = filterRows(rows, filter);
  const changed = rows.filter(isChanged);
  const selected = rows.filter((r) => r.selected);
  const isBusy = busy !== null;

  const confirm = (command: 'apply' | 'archive' | 'delete') => {
    const target = command === 'apply' ? changed : selected;
    setDialog(null);
    void run(command, target);
  };

  return (
    <Page
      title="リポジトリ"
      description="説明を表の中で直接書き換え、まとめて GitHub に反映できます。チェックしたリポジトリはまとめてアーカイブ・削除できます。"
      actions={<FetchReposButton variant={rows.length ? 'secondary' : 'primary'} />}
    >
      {!token && (
        <Notice tone="warning" title="GitHub トークンが未設定です">
          一覧の取得や反映には、<a href={href(ROUTES.settings)}>設定</a> で Personal Access Token を登録してください。
        </Notice>
      )}

      {status === 'loading' ? (
        <p role="status">保存データを読み込んでいます…</p>
      ) : rows.length === 0 ? (
        <Card title="まだリポジトリがありません">
          <p className="mb-4 text-fg-muted">
            「リポジトリ一覧を取得」を押すと、GitHub から一覧を読み込みます。取得したデータはこのブラウザに保存されます。
          </p>
          <FetchReposButton variant="primary" />
        </Card>
      ) : (
        <>
          <Card>
            <RepoFilters filter={filter} onChange={setFilter} />
          </Card>

          {/* 一括操作バー：スクロールしても上部に残す */}
          <div className="sticky top-16 z-10 -mx-1 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface px-3 py-2 shadow-card sm:gap-3">
            <p className="mr-auto text-sm" aria-live="polite">
              全 <strong className="tabular-nums">{formatNumber(rows.length)}</strong> 件中{' '}
              <strong className="tabular-nums">{formatNumber(visible.length)}</strong> 件を表示
              {selected.length > 0 && (
                <>
                  ・<strong className="tabular-nums">{selected.length}</strong> 件選択中
                </>
              )}
            </p>
            {changed.length > 0 && (
              <Button variant="tertiary" size="sm" onClick={() => dispatch({ type: 'revertAll' })} disabled={isBusy}>
                <Icon name="undo" className="size-4" />
                変更をすべて元に戻す
              </Button>
            )}
            {selected.length > 0 && (
              <Button variant="tertiary" size="sm" onClick={() => dispatch({ type: 'clearSelection' })} disabled={isBusy}>
                選択を解除
              </Button>
            )}
            <Button size="sm" onClick={() => setDialog('apply')} disabled={isBusy || changed.length === 0}>
              <Icon name="upload" className="size-4" />
              説明を反映（{changed.length}）
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setDialog('archive')} disabled={isBusy || selected.length === 0}>
              <Icon name="archive" className="size-4" />
              アーカイブ（{selected.length}）
            </Button>
            <Button variant="danger-secondary" size="sm" onClick={() => setDialog('delete')} disabled={isBusy || selected.length === 0}>
              <Icon name="delete" className="size-4" />
              削除…（{selected.length}）
            </Button>
          </div>

          {visible.length > 0 ? (
            <RepoTable rows={visible} dispatch={dispatch} disabled={isBusy} />
          ) : (
            <Notice title="条件に一致するリポジトリはありません">絞り込み条件を変えてください。</Notice>
          )}

          <p className="text-sm text-fg-muted">
            取得対象：
            {workspace.target
              ? `Organization「${workspace.target}」`
              : `自分が所有するリポジトリ${workspace.login ? `（@${workspace.login}）` : ''}`}{' '}
            ・ 取得日時：
            {formatDateTime(workspace.fetchedAt)}
          </p>
        </>
      )}

      <ApplyConfirmDialog open={dialog === 'apply'} rows={changed} onCancel={() => setDialog(null)} onConfirm={() => confirm('apply')} />
      <ArchiveConfirmDialog
        open={dialog === 'archive'}
        rows={selected}
        onCancel={() => setDialog(null)}
        onConfirm={() => confirm('archive')}
      />
      <DeleteConfirmDialog
        open={dialog === 'delete'}
        rows={selected}
        onCancel={() => setDialog(null)}
        onConfirm={() => confirm('delete')}
      />
    </Page>
  );
}
