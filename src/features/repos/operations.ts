import type { GitHubClient } from '../../lib/github/client';
import { MAX_DESCRIPTION_LENGTH, normalizeDescription, type RepoRow, type RowPatch, type RowResult } from './model';

/** 一度に並列送信するリクエスト数（旧版の batchSize と同じ） */
export const BATCH_SIZE = 20;

export interface OperationOutcome {
  patches: { id: number; patch: RowPatch }[];
  /** 削除に成功した行 */
  removeIds: number[];
  ok: number;
  ng: number;
  /** 失敗・スキップの内訳（結果ダイアログ用） */
  failures: { fullName: string; message: string }[];
}

export type ProgressFn = (done: number, total: number) => void;

function result(kind: RowResult['kind'], message: string, at: string): RowResult {
  return { kind, message, at };
}

function errorText(e: unknown): string {
  return e instanceof Error ? e.message : String(e);
}

/**
 * 対象行を BATCH_SIZE 件ずつ並列で処理する（旧 sendInBatches_）。
 * 1 件の失敗が他の行に影響しないよう、行ごとに成功・失敗を確定させる。
 */
async function runInBatches(rows: RepoRow[], task: (row: RepoRow) => Promise<void>, onProgress?: ProgressFn): Promise<void> {
  let done = 0;
  onProgress?.(0, rows.length);
  for (let i = 0; i < rows.length; i += BATCH_SIZE) {
    await Promise.all(
      rows.slice(i, i + BATCH_SIZE).map(async (row) => {
        await task(row);
        done++;
        onProgress?.(done, rows.length);
      }),
    );
  }
}

function newOutcome(): OperationOutcome {
  return { patches: [], removeIds: [], ok: 0, ng: 0, failures: [] };
}

function fail(out: OperationOutcome, row: RepoRow, kind: 'error' | 'skipped', message: string, at: string, extra: RowPatch = {}) {
  out.patches.push({ id: row.id, patch: { ...extra, result: result(kind, message, at) } });
  out.failures.push({ fullName: row.fullName, message });
  out.ng++;
}

/** 説明を送れない理由。送れるなら null */
export function descriptionSkipReason(row: RepoRow): string | null {
  const desc = normalizeDescription(row.description);
  if (row.archived) return 'アーカイブ済みのため変更できません';
  if (!row.admin) return 'このリポジトリの編集権限がありません';
  if (desc.length > MAX_DESCRIPTION_LENGTH) return `${MAX_DESCRIPTION_LENGTH} 文字以内にしてください（現在 ${desc.length} 文字）`;
  return null;
}

/** 変更した説明を GitHub に反映する（旧 applyDescriptions_） */
export async function applyDescriptions(
  client: GitHubClient,
  rows: RepoRow[],
  onProgress?: ProgressFn,
  now = () => new Date(),
): Promise<OperationOutcome> {
  const out = newOutcome();
  const at = now().toISOString();
  const targets = rows.filter((r) => {
    const reason = descriptionSkipReason(r);
    if (reason) fail(out, r, 'skipped', `スキップ：${reason}`, at);
    return !reason;
  });

  await runInBatches(
    targets,
    async (r) => {
      try {
        const saved = await client.updateRepo(r.fullName, { description: normalizeDescription(r.description) });
        out.patches.push({
          id: r.id,
          patch: { description: saved.description, original: saved.description, result: result('success', '説明を反映しました', at) },
        });
        out.ok++;
      } catch (e) {
        fail(out, r, 'error', `説明の反映に失敗：${errorText(e)}`, at);
      }
    },
    onProgress,
  );
  return out;
}

/** 選択した行をアーカイブする（旧 archiveRepos_）。結果にかかわらず選択は外す */
export async function archiveRepos(
  client: GitHubClient,
  rows: RepoRow[],
  onProgress?: ProgressFn,
  now = () => new Date(),
): Promise<OperationOutcome> {
  const out = newOutcome();
  const at = now().toISOString();
  const targets = rows.filter((r) => {
    const reason = r.archived ? 'すでにアーカイブ済みです' : !r.admin ? 'このリポジトリの管理権限がありません' : null;
    if (reason) fail(out, r, 'skipped', `スキップ：${reason}`, at, { selected: false });
    return !reason;
  });

  await runInBatches(
    targets,
    async (r) => {
      try {
        await client.updateRepo(r.fullName, { archived: true });
        out.patches.push({ id: r.id, patch: { archived: true, selected: false, result: result('success', 'アーカイブしました', at) } });
        out.ok++;
      } catch (e) {
        fail(out, r, 'error', `アーカイブに失敗：${errorText(e)}`, at, { selected: false });
      }
    },
    onProgress,
  );
  return out;
}

/** 選択した行のリポジトリを削除する（旧 deleteRepos_。取り消し不可）。成功した行は一覧から消す */
export async function deleteRepos(
  client: GitHubClient,
  rows: RepoRow[],
  onProgress?: ProgressFn,
  now = () => new Date(),
): Promise<OperationOutcome> {
  const out = newOutcome();
  const at = now().toISOString();
  const targets = rows.filter((r) => {
    if (!r.admin) fail(out, r, 'skipped', 'スキップ：このリポジトリの管理権限がありません', at, { selected: false });
    return r.admin;
  });

  await runInBatches(
    targets,
    async (r) => {
      try {
        await client.deleteRepo(r.fullName);
        out.removeIds.push(r.id);
        out.ok++;
      } catch (e) {
        fail(out, r, 'error', `削除に失敗：${errorText(e)}`, at, { selected: false });
      }
    },
    onProgress,
  );
  return out;
}
