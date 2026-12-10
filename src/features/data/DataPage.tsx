import { useRef, useState, type ChangeEvent } from 'react';
import { Page } from '../../components/layout/Page';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Dialog } from '../../components/ui/Dialog';
import { Icon } from '../../components/ui/Icon';
import { Notice } from '../../components/ui/Notice';
import { useToast } from '../../components/ui/Toast';
import { downloadText, fileStamp } from '../../lib/download';
import { formatBytes, formatDateTime, formatNumber } from '../../lib/format';
import { DB_NAME, resetKvStore } from '../../lib/storage/kvStore';
import { clearNamespace } from '../../lib/storage/localStore';
import { NAMESPACE } from '../../lib/storage/namespace';
import { isChanged } from '../repos/model';
import { deleteSavedWorkspace, useWorkspace } from '../repos/WorkspaceProvider';
import { useSettings } from '../settings/SettingsProvider';
import { useTheme } from '../theme/ThemeProvider';
import { THEMES } from '../theme/themes';
import { createBackup, parseBackup, planCsvImport, rowsToCsv, type Backup, type CsvImportPlan } from './backup';

type Pending =
  { kind: 'json'; backup: Backup; fileName: string } | { kind: 'csv'; plan: CsvImportPlan; fileName: string } | { kind: 'wipe' } | null;

export function DataPage() {
  const { workspace, dispatch, backend, busy } = useWorkspace();
  const { target, updateSettings } = useSettings();
  const { theme, setTheme } = useTheme();
  const notify = useToast();
  const [pending, setPending] = useState<Pending>(null);
  const [error, setError] = useState<string | null>(null);
  const jsonInput = useRef<HTMLInputElement>(null);
  const csvInput = useRef<HTMLInputElement>(null);

  const rows = workspace.rows;
  const pendingEdits = rows.filter(isChanged).length;
  const approxSize = new Blob([JSON.stringify(workspace)]).size;
  const disabled = busy !== null;

  const exportJson = () => {
    const backup = createBackup(workspace, target, theme);
    downloadText(`github-manager-backup-${fileStamp()}.json`, JSON.stringify(backup, null, 2), 'application/json');
    notify('JSON バックアップを書き出しました', 'success');
  };

  const exportCsv = () => {
    downloadText(`github-repositories-${fileStamp()}.csv`, rowsToCsv(rows), 'text/csv;charset=utf-8');
    notify('CSV を書き出しました', 'success');
  };

  const readFile = async (e: ChangeEvent<HTMLInputElement>, kind: 'json' | 'csv') => {
    const file = e.target.files?.[0];
    e.target.value = ''; // 同じファイルを続けて選べるようにする
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      if (kind === 'json') setPending({ kind: 'json', backup: parseBackup(text), fileName: file.name });
      else setPending({ kind: 'csv', plan: planCsvImport(text, rows), fileName: file.name });
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const applyPending = async () => {
    if (!pending) return;
    if (pending.kind === 'json') {
      const { backup } = pending;
      dispatch({ type: 'replace', workspace: backup.workspace });
      updateSettings({ target: backup.settings.target });
      setTheme(backup.theme);
      notify(`バックアップを読み込みました（${backup.workspace.rows.length} 件）`, 'success');
    } else if (pending.kind === 'csv') {
      dispatch({ type: 'importDescriptions', descriptions: pending.plan.descriptions });
      notify(
        `CSV から ${pending.plan.descriptions.size} 件の説明を読み込みました。「リポジトリ」画面で確認してから反映してください。`,
        'success',
      );
    } else {
      await deleteSavedWorkspace().catch(() => undefined);
      resetKvStore();
      clearNamespace(NAMESPACE);
      window.location.reload();
      return;
    }
    setPending(null);
  };

  return (
    <Page
      title="データ管理"
      description="作業データのバックアップ（書き出し）と復元（読み込み）、このブラウザに保存したデータの削除を行います。"
    >
      {error && (
        <Notice tone="danger" role="alert" title="読み込めませんでした">
          {error}
        </Notice>
      )}

      <div className="grid gap-6 xl:grid-cols-2">
        <Card
          title="JSON バックアップ"
          description="一覧・編集中の説明・反映結果・取得対象・カラーセットを丸ごと保存します。別のブラウザや PC への移行にも使えます。"
        >
          <div className="flex flex-wrap gap-3">
            <Button onClick={exportJson} disabled={rows.length === 0}>
              <Icon name="download" />
              JSON を書き出す
            </Button>
            <Button variant="secondary" onClick={() => jsonInput.current?.click()} disabled={disabled}>
              <Icon name="upload" />
              JSON から復元…
            </Button>
            <input
              ref={jsonInput}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void readFile(e, 'json')}
            />
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            <Icon name="lock" className="mr-1 inline size-4 align-text-bottom" />
            GitHub のトークンは安全のため含めません。復元後に「設定」で登録してください。
          </p>
        </Card>

        <Card title="CSV" description="表計算ソフトで一覧を確認したり、説明をまとめて編集したりできます（UTF-8 BOM 付き）。">
          <div className="flex flex-wrap gap-3">
            <Button onClick={exportCsv} disabled={rows.length === 0}>
              <Icon name="download" />
              CSV を書き出す
            </Button>
            <Button variant="secondary" onClick={() => csvInput.current?.click()} disabled={disabled || rows.length === 0}>
              <Icon name="upload" />
              CSV から説明を読み込む…
            </Button>
            <input ref={csvInput} type="file" accept="text/csv,.csv" className="hidden" onChange={(e) => void readFile(e, 'csv')} />
          </div>
          <p className="mt-3 text-sm text-fg-muted">
            読み込みでは「ID」または「リポジトリ」列で突き合わせ、「説明（編集中）」列の値を編集中の説明として取り込みます。GitHub
            にはまだ送りません。
          </p>
        </Card>
      </div>

      <Card title="保存場所">
        <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-[auto_1fr]">
          <dt className="font-bold">保存方式</dt>
          <dd>
            {backend === 'indexeddb'
              ? 'IndexedDB（一覧データ）＋ localStorage（設定・カラーセット）'
              : 'localStorage（IndexedDB が使えない環境）'}
          </dd>
          <dt className="font-bold">名前空間</dt>
          <dd className="font-mono break-all">{NAMESPACE}</dd>
          <dt className="font-bold">データベース名</dt>
          <dd className="font-mono break-all">{DB_NAME}</dd>
          <dt className="font-bold">リポジトリ</dt>
          <dd>
            {formatNumber(rows.length)} 件（未反映の変更 {pendingEdits} 件）・約 {formatBytes(approxSize)}
          </dd>
          <dt className="font-bold">最終取得</dt>
          <dd>{formatDateTime(workspace.fetchedAt)}</dd>
        </dl>
        <Notice tone="warning" className="mt-4" title="ブラウザのデータを削除すると、作業データも消えます">
          ブラウザの「閲覧履歴データの削除」「サイトデータの削除」、プライベートウィンドウの終了などで保存内容は失われます。
          未反映の変更がある場合や大きな作業の前には、JSON バックアップを書き出しておいてください。
        </Notice>
      </Card>

      <Card
        title="このブラウザのデータをすべて削除"
        tone="danger"
        description="一覧・設定・トークン・カラーセットを削除し、初期状態に戻します。GitHub 上のリポジトリには影響しません。"
      >
        <Button variant="danger" onClick={() => setPending({ kind: 'wipe' })} disabled={disabled}>
          <Icon name="delete" />
          すべて削除する…
        </Button>
      </Card>

      <Dialog
        open={pending !== null}
        onClose={() => setPending(null)}
        tone={pending?.kind === 'wipe' ? 'danger' : 'default'}
        title={
          pending?.kind === 'json'
            ? 'バックアップから復元します'
            : pending?.kind === 'csv'
              ? 'CSV から説明を読み込みます'
              : 'このブラウザのデータをすべて削除します'
        }
        footer={
          <>
            <Button variant="secondary" onClick={() => setPending(null)} data-autofocus>
              キャンセル
            </Button>
            <Button
              variant={pending?.kind === 'wipe' ? 'danger' : 'primary'}
              onClick={() => void applyPending()}
              disabled={pending?.kind === 'csv' && pending.plan.descriptions.size === 0}
            >
              {pending?.kind === 'json' ? '復元する' : pending?.kind === 'csv' ? '読み込む' : '削除する'}
            </Button>
          </>
        }
      >
        {pending?.kind === 'json' && (
          <div className="flex flex-col gap-4">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="font-bold">ファイル</dt>
              <dd className="break-all">{pending.fileName}</dd>
              <dt className="font-bold">書き出し日時</dt>
              <dd>{formatDateTime(pending.backup.exportedAt)}</dd>
              <dt className="font-bold">リポジトリ</dt>
              <dd>{formatNumber(pending.backup.workspace.rows.length)} 件</dd>
              <dt className="font-bold">取得対象</dt>
              <dd>{pending.backup.settings.target || '自分が所有するリポジトリ'}</dd>
              <dt className="font-bold">カラーセット</dt>
              <dd>{THEMES.find((t) => t.id === pending.backup.theme)?.label}</dd>
            </dl>
            <Notice tone="warning">
              現在の一覧（{formatNumber(rows.length)} 件、未反映の変更 {pendingEdits} 件）はバックアップの内容で置き換わります。
            </Notice>
          </div>
        )}
        {pending?.kind === 'csv' && (
          <div className="flex flex-col gap-4">
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
              <dt className="font-bold">ファイル</dt>
              <dd className="break-all">{pending.fileName}</dd>
              <dt className="font-bold">CSV の行数</dt>
              <dd>{pending.plan.total} 行</dd>
              <dt className="font-bold">一致したリポジトリ</dt>
              <dd>{pending.plan.matched} 件</dd>
              <dt className="font-bold">説明が変わるもの</dt>
              <dd className="font-bold">{pending.plan.descriptions.size} 件</dd>
            </dl>
            {pending.plan.unmatched.length > 0 && (
              <Notice tone="warning" title={`一覧に見つからない行が ${pending.plan.unmatched.length} 件あります（読み飛ばします）`}>
                <ul className="mt-1 max-h-32 overflow-y-auto font-mono">
                  {pending.plan.unmatched.slice(0, 50).map((n) => (
                    <li key={n}>{n}</li>
                  ))}
                </ul>
              </Notice>
            )}
            {pending.plan.descriptions.size === 0 && <Notice>現在の説明と異なる行はありません。</Notice>}
          </div>
        )}
        {pending?.kind === 'wipe' && (
          <p>
            一覧（{formatNumber(rows.length)} 件）・未反映の変更（{pendingEdits}{' '}
            件）・設定・トークン・カラーセットを、このブラウザから削除します。この操作は取り消せません。
          </p>
        )}
      </Dialog>
    </Page>
  );
}
