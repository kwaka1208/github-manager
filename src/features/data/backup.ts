import { z } from 'zod';
import { parseCsv, toCsv, unprotectCell } from '../../lib/csv';
import { formatDateTime } from '../../lib/format';
import { isThemeId, type ThemeId } from '../theme/themes';
import type { RepoRow, Workspace } from '../repos/model';

export const BACKUP_FORMAT = 'github-manager-backup';

/**
 * JSON バックアップ。トークンは安全のため含めない。
 * version を上げるときは parseBackup に移行処理を足すこと。
 */
export interface Backup {
  format: typeof BACKUP_FORMAT;
  version: 1;
  exportedAt: string;
  appVersion: string;
  settings: { target: string };
  theme: ThemeId;
  workspace: Workspace;
}

const resultSchema = z.object({
  kind: z.enum(['success', 'error', 'skipped']),
  message: z.string(),
  at: z.string(),
});

const rowSchema = z.object({
  id: z.number(),
  fullName: z.string().regex(/^[^/\s]+\/[^/\s]+$/, 'owner/name の形式ではありません'),
  description: z.string(),
  original: z.string(),
  visibility: z.enum(['public', 'private', 'internal']),
  archived: z.boolean(),
  fork: z.boolean().default(false),
  language: z.string().nullable().default(null),
  stars: z.number().default(0),
  admin: z.boolean(),
  url: z.string(),
  pushedAt: z.string().nullable(),
  selected: z.boolean().default(false),
  result: resultSchema.nullable().default(null),
});

export const workspaceSchema = z.object({
  version: z.literal(1),
  target: z.string(),
  login: z.string().nullable(),
  fetchedAt: z.string().nullable(),
  rows: z.array(rowSchema),
});

const backupSchema = z.object({
  format: z.literal(BACKUP_FORMAT),
  version: z.literal(1),
  exportedAt: z.string(),
  appVersion: z.string(),
  settings: z.object({ target: z.string() }),
  theme: z.string().refine(isThemeId, '不明なカラーセットです'),
  workspace: workspaceSchema,
});

export function createBackup(workspace: Workspace, target: string, theme: ThemeId, now = new Date()): Backup {
  return {
    format: BACKUP_FORMAT,
    version: 1,
    exportedAt: now.toISOString(),
    appVersion: __APP_VERSION__,
    settings: { target },
    theme,
    workspace,
  };
}

/** JSON バックアップを検証して読み込む。形式が違えば日本語のメッセージで例外を投げる */
export function parseBackup(text: string): Backup {
  let json: unknown;
  try {
    json = JSON.parse(text.replace(/^\uFEFF/, ''));
  } catch {
    throw new Error('JSON として読み込めませんでした。このアプリで書き出したファイルか確認してください。');
  }
  const parsed = backupSchema.safeParse(json);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const where = issue?.path.join('.') || '(ルート)';
    throw new Error(`バックアップの形式が正しくありません（${where}：${issue?.message ?? '不明なエラー'}）`);
  }
  return parsed.data as Backup;
}

/* ---------------- CSV ---------------- */

export const CSV_COLUMNS = {
  id: 'ID',
  fullName: 'リポジトリ',
  description: '説明（編集中）',
  original: '取得時の説明',
  visibility: '公開範囲',
  archived: 'アーカイブ',
  fork: 'フォーク',
  language: '言語',
  stars: 'スター',
  admin: '編集権限',
  url: 'URL',
  pushedAt: '最終プッシュ',
  result: '反映結果',
  resultAt: '反映日時',
} as const;

const yes = (b: boolean) => (b ? '○' : '');

export function rowsToCsv(rows: RepoRow[]): string {
  return toCsv(
    Object.values(CSV_COLUMNS),
    rows.map((r) => [
      r.id,
      r.fullName,
      r.description,
      r.original,
      r.visibility,
      yes(r.archived),
      yes(r.fork),
      r.language ?? '',
      r.stars,
      yes(r.admin),
      r.url,
      formatDateTime(r.pushedAt).replace('—', ''),
      r.result?.message ?? '',
      r.result ? formatDateTime(r.result.at) : '',
    ]),
  );
}

export interface CsvImportPlan {
  /** 行 ID → 新しい説明（現在の値と違うものだけ） */
  descriptions: Map<number, string>;
  /** CSV の行数（ヘッダー除く） */
  total: number;
  /** 一覧のリポジトリと対応が取れた行数 */
  matched: number;
  /** 一覧に見つからなかったリポジトリ */
  unmatched: string[];
}

/**
 * CSV から説明の編集内容を読み込む計画を立てる（まだ適用しない）。
 * 「ID」か「リポジトリ」で一覧と突き合わせ、「説明（編集中）」（または「説明」「description」）列の値を使う。
 * スプレッドシートで説明を一括編集してから戻す、という旧版に近い使い方ができる。
 */
export function planCsvImport(text: string, rows: RepoRow[]): CsvImportPlan {
  const table = parseCsv(text);
  const header = (table[0] ?? []).map((h) => h.trim());
  const find = (...names: string[]) => header.findIndex((h) => names.some((n) => h.toLowerCase() === n.toLowerCase()));
  const idCol = find(CSV_COLUMNS.id, 'id');
  const nameCol = find(CSV_COLUMNS.fullName, 'fullName', 'full_name', 'repository');
  const descCol = find(CSV_COLUMNS.description, '説明', 'description');

  if (descCol < 0) throw new Error(`CSV に「${CSV_COLUMNS.description}」列が見つかりません。`);
  if (idCol < 0 && nameCol < 0) throw new Error(`CSV に「${CSV_COLUMNS.id}」または「${CSV_COLUMNS.fullName}」列が見つかりません。`);

  const byId = new Map(rows.map((r) => [r.id, r]));
  const byName = new Map(rows.map((r) => [r.fullName.toLowerCase(), r]));
  const plan: CsvImportPlan = { descriptions: new Map(), total: 0, matched: 0, unmatched: [] };

  for (const cells of table.slice(1)) {
    plan.total++;
    const idText = idCol >= 0 ? (cells[idCol] ?? '').trim() : '';
    const name = nameCol >= 0 ? unprotectCell((cells[nameCol] ?? '').trim()) : '';
    const row = (idText && byId.get(Number(idText))) || (name && byName.get(name.toLowerCase())) || undefined;
    if (!row) {
      plan.unmatched.push(name || `ID ${idText}`);
      continue;
    }
    plan.matched++;
    const desc = unprotectCell(cells[descCol] ?? '');
    if (desc !== row.description) plan.descriptions.set(row.id, desc);
  }
  return plan;
}
