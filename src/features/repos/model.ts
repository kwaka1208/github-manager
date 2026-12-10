import type { GitHubRepo } from '../../lib/github/client';

/** GitHub の説明文の上限 */
export const MAX_DESCRIPTION_LENGTH = 350;

export type ResultKind = 'success' | 'error' | 'skipped';

/** 直近の操作結果（旧版の「反映結果」列） */
export interface RowResult {
  kind: ResultKind;
  message: string;
  /** ISO 8601 */
  at: string;
}

/** 一覧の 1 行。旧版スプレッドシートの 1 行に相当する */
export interface RepoRow extends GitHubRepo {
  /** 編集中の説明（旧「説明（編集可）」列） */
  description: string;
  /** 取得時（または最後に反映した時点）の説明。変更の判定に使う（旧「_取得時の説明」列） */
  original: string;
  /** アーカイブ・削除の対象として選んでいるか（旧「選択」列） */
  selected: boolean;
  result: RowResult | null;
}

/** ブラウザに保存する作業データ一式 */
export interface Workspace {
  version: 1;
  /** 一覧を取得した対象（空 = 自分のリポジトリ） */
  target: string;
  /** 一覧を取得した GitHub ユーザー */
  login: string | null;
  fetchedAt: string | null;
  rows: RepoRow[];
}

export const EMPTY_WORKSPACE: Workspace = { version: 1, target: '', login: null, fetchedAt: null, rows: [] };

/** 説明文の正規化：改行をスペースに、前後の空白を除去（旧 normalizeDescription_） */
export function normalizeDescription(s: string | null | undefined): string {
  return String(s ?? '')
    .replace(/[\r\n]+/g, ' ')
    .trim();
}

/** 説明が取得時から変わっているか（旧 isChanged_） */
export function isChanged(row: Pick<RepoRow, 'description' | 'original'>): boolean {
  return normalizeDescription(row.description) !== normalizeDescription(row.original);
}

export function isTooLong(row: Pick<RepoRow, 'description'>): boolean {
  return normalizeDescription(row.description).length > MAX_DESCRIPTION_LENGTH;
}

export function toRow(repo: GitHubRepo): RepoRow {
  return { ...repo, original: repo.description, selected: false, result: null };
}

export type RowPatch = Partial<Omit<RepoRow, 'id'>>;

export type WorkspaceAction =
  | { type: 'replace'; workspace: Workspace }
  | { type: 'fetched'; repos: GitHubRepo[]; target: string; login: string; at: string }
  | { type: 'edit'; id: number; description: string }
  | { type: 'revert'; id: number }
  | { type: 'revertAll' }
  | { type: 'select'; ids: number[]; selected: boolean }
  | { type: 'clearSelection' }
  | { type: 'patch'; patches: { id: number; patch: RowPatch }[]; removeIds?: number[] }
  | { type: 'importDescriptions'; descriptions: Map<number, string> }
  | { type: 'reset' };

function mapRows(ws: Workspace, fn: (row: RepoRow) => RepoRow): Workspace {
  return { ...ws, rows: ws.rows.map(fn) };
}

export function workspaceReducer(ws: Workspace, action: WorkspaceAction): Workspace {
  switch (action.type) {
    case 'replace':
      return action.workspace;
    case 'fetched':
      return {
        version: 1,
        target: action.target,
        login: action.login,
        fetchedAt: action.at,
        rows: action.repos.map(toRow),
      };
    case 'edit':
      return mapRows(ws, (r) => (r.id === action.id ? { ...r, description: action.description } : r));
    case 'revert':
      return mapRows(ws, (r) => (r.id === action.id ? { ...r, description: r.original } : r));
    case 'revertAll':
      return mapRows(ws, (r) => (r.description === r.original ? r : { ...r, description: r.original }));
    case 'select': {
      const ids = new Set(action.ids);
      return mapRows(ws, (r) => (ids.has(r.id) && r.selected !== action.selected ? { ...r, selected: action.selected } : r));
    }
    case 'clearSelection':
      return mapRows(ws, (r) => (r.selected ? { ...r, selected: false } : r));
    case 'patch': {
      const patches = new Map(action.patches.map((p) => [p.id, p.patch]));
      const removed = new Set(action.removeIds ?? []);
      return {
        ...ws,
        rows: ws.rows
          .filter((r) => !removed.has(r.id))
          .map((r) => {
            const p = patches.get(r.id);
            return p ? { ...r, ...p } : r;
          }),
      };
    }
    case 'importDescriptions':
      return mapRows(ws, (r) => {
        const d = action.descriptions.get(r.id);
        return d === undefined ? r : { ...r, description: d };
      });
    case 'reset':
      return EMPTY_WORKSPACE;
  }
}
