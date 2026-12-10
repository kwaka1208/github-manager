import { createContext, use, useCallback, useEffect, useReducer, useRef, useState, type Dispatch, type ReactNode } from 'react';
import { createGitHubClient } from '../../lib/github/client';
import { getKvStore, type KvStore } from '../../lib/storage/kvStore';
import { workspaceSchema } from '../data/backup';
import { useSettings } from '../settings/SettingsProvider';
import { EMPTY_WORKSPACE, workspaceReducer, type RepoRow, type Workspace, type WorkspaceAction } from './model';
import { applyDescriptions, archiveRepos, deleteRepos, type OperationOutcome } from './operations';

const WORKSPACE_KEY = 'workspace';
/** 入力のたびに書き込まないよう、少し待ってから保存する */
const SAVE_DELAY_MS = 300;

/** 「すべて削除」の後に、閉じる直前の保存でデータが書き戻されないようにするためのフラグ */
let persistenceEnabled = true;

function persist(workspace: Workspace): void {
  if (!persistenceEnabled) return;
  void getKvStore()
    .then((s) => s.set(WORKSPACE_KEY, workspace))
    .catch((e: unknown) => console.error('作業データを保存できませんでした', e));
}

export interface Busy {
  label: string;
  done: number;
  total: number;
}

/** 操作が終わったときに結果ダイアログで見せる内容（旧 showSummary_） */
export interface Report {
  title: string;
  tone: 'success' | 'warning' | 'danger';
  message?: string;
  outcome?: OperationOutcome;
}

type Command = 'fetch' | 'apply' | 'archive' | 'delete';

interface WorkspaceContextValue {
  status: 'loading' | 'ready';
  workspace: Workspace;
  dispatch: Dispatch<WorkspaceAction>;
  backend: KvStore['backend'] | null;
  /** 実行中の操作。null でなければ他の操作は受け付けない（旧 LockService の代わり） */
  busy: Busy | null;
  report: Report | null;
  dismissReport: () => void;
  run: (command: Command, rows?: RepoRow[]) => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextValue | null>(null);

const LABELS: Record<Command, { busy: string; done: string }> = {
  fetch: { busy: 'GitHub からリポジトリ一覧を取得しています', done: '一覧の取得' },
  apply: { busy: '説明を GitHub に反映しています', done: '説明の反映' },
  archive: { busy: 'アーカイブしています', done: 'アーカイブ' },
  delete: { busy: '削除しています', done: '削除' },
};

export function WorkspaceProvider({ children }: { children: ReactNode }) {
  const { token, target, updateSettings } = useSettings();
  const [workspace, dispatch] = useReducer(workspaceReducer, EMPTY_WORKSPACE);
  const [status, setStatus] = useState<'loading' | 'ready'>('loading');
  const [backend, setBackend] = useState<KvStore['backend'] | null>(null);
  const [busy, setBusy] = useState<Busy | null>(null);
  const [report, setReport] = useState<Report | null>(null);
  const busyRef = useRef(false);

  // 起動時：ブラウザのストレージ（IndexedDB）から作業データを読み込む
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const store = await getKvStore();
      const saved = await store.get(WORKSPACE_KEY).catch(() => null);
      if (cancelled) return;
      setBackend(store.backend);
      if (saved != null) {
        const parsed = workspaceSchema.safeParse(saved);
        if (parsed.success) dispatch({ type: 'replace', workspace: parsed.data });
        else console.warn('保存データの形式が不正なため読み込みませんでした', parsed.error);
      }
      setStatus('ready');
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // 変更のたびにストレージへ保存する（外部システムとの同期）
  const latest = useRef(workspace);
  useEffect(() => {
    latest.current = workspace;
    if (status !== 'ready') return;
    const timer = setTimeout(() => persist(workspace), SAVE_DELAY_MS);
    return () => clearTimeout(timer);
  }, [workspace, status]);

  // タブを閉じる・裏に回るときは待たずに保存する
  useEffect(() => {
    if (status !== 'ready') return;
    const flush = () => {
      if (document.visibilityState === 'hidden') persist(latest.current);
    };
    document.addEventListener('visibilitychange', flush);
    window.addEventListener('pagehide', flush);
    return () => {
      document.removeEventListener('visibilitychange', flush);
      window.removeEventListener('pagehide', flush);
    };
  }, [status]);

  const run = useCallback(
    async (command: Command, rows: RepoRow[] = []) => {
      if (busyRef.current) return;
      if (!token) {
        setReport({
          title: 'GitHub トークンが未設定です',
          tone: 'danger',
          message: '「設定」画面でトークンを登録してから実行してください。',
        });
        return;
      }
      busyRef.current = true;
      const label = LABELS[command];
      setBusy({ label: label.busy, done: 0, total: rows.length });
      const onProgress = (done: number, total: number) => setBusy({ label: label.busy, done, total });
      const client = createGitHubClient(token);

      try {
        if (command === 'fetch') {
          const login = await client.getAuthenticatedLogin();
          const repos = await client.listRepos(target, (count) => setBusy({ label: `${label.busy}（${count} 件）`, done: 0, total: 0 }));
          dispatch({ type: 'fetched', repos, target, login, at: new Date().toISOString() });
          updateSettings({ login });
          setReport({
            title: '一覧を取得しました',
            tone: 'success',
            message: `${target ? `Organization「${target}」` : `${login} さんが所有する`}リポジトリを ${repos.length} 件取得しました。`,
          });
          return;
        }

        const operation = command === 'apply' ? applyDescriptions : command === 'archive' ? archiveRepos : deleteRepos;
        const outcome = await operation(client, rows, onProgress);
        dispatch({ type: 'patch', patches: outcome.patches, removeIds: outcome.removeIds });
        setReport({ title: `${label.done}が完了しました`, tone: outcome.ng > 0 ? 'warning' : 'success', outcome });
      } catch (e) {
        setReport({ title: `${label.done}に失敗しました`, tone: 'danger', message: e instanceof Error ? e.message : String(e) });
      } finally {
        busyRef.current = false;
        setBusy(null);
      }
    },
    [token, target, updateSettings],
  );

  const dismissReport = useCallback(() => setReport(null), []);

  return <WorkspaceContext value={{ status, workspace, dispatch, backend, busy, report, dismissReport, run }}>{children}</WorkspaceContext>;
}

export function useWorkspace(): WorkspaceContextValue {
  const ctx = use(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace は WorkspaceProvider の内側で使ってください');
  return ctx;
}

/** 保存済みの作業データを消す（データ管理画面の「すべて削除」用） */
export async function deleteSavedWorkspace(): Promise<void> {
  persistenceEnabled = false;
  const store = await getKvStore();
  await store.destroy();
}
