import { describe, expect, it } from 'vitest';
import { EMPTY_WORKSPACE } from '../repos/model';
import { makeRow } from '../repos/testData';
import { createBackup, parseBackup, planCsvImport, rowsToCsv } from './backup';

describe('JSON バックアップ', () => {
  it('書き出したものを読み戻せる（トークンは含まない）', () => {
    const ws = { ...EMPTY_WORKSPACE, login: 'me', rows: [makeRow({ id: 1 })] };
    const json = JSON.stringify(createBackup(ws, 'my-org', 'dark'));
    expect(json).not.toMatch(/token/i);
    const back = parseBackup(json);
    expect(back.workspace).toEqual(ws);
    expect(back.settings.target).toBe('my-org');
    expect(back.theme).toBe('dark');
  });

  it('形式が違えばわかりやすいエラー', () => {
    expect(() => parseBackup('not json')).toThrow(/JSON として読み込めません/);
    expect(() => parseBackup('{"format":"other"}')).toThrow(/形式が正しくありません/);
  });
});

describe('CSV', () => {
  const rows = [makeRow({ id: 1, description: '=danger' }), makeRow({ id: 2 })];

  it('書き出した CSV で説明を編集して取り込める', () => {
    const csv = rowsToCsv(rows).replace(/^2,octo\/repo-2,desc,/m, '2,octo/repo-2,edited,');
    const plan = planCsvImport(csv, rows);
    expect(plan.total).toBe(2);
    expect(plan.matched).toBe(2);
    expect([...plan.descriptions.entries()]).toEqual([[2, 'edited']]);
  });

  it('数式風の値は往復で元に戻る', () => {
    const plan = planCsvImport(rowsToCsv(rows), rows);
    expect(plan.descriptions.size).toBe(0);
  });

  it('リポジトリ名だけでも突き合わせ、見つからない行を報告する', () => {
    const plan = planCsvImport('リポジトリ,説明\nOCTO/repo-2,hello\nother/x,y\n', rows);
    expect(plan.descriptions.get(2)).toBe('hello');
    expect(plan.unmatched).toEqual(['other/x']);
  });

  it('必要な列がなければエラー', () => {
    expect(() => planCsvImport('a,b\n1,2', rows)).toThrow(/列が見つかりません/);
  });
});
