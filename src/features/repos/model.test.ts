import { describe, expect, it } from 'vitest';
import { EMPTY_WORKSPACE, isChanged, normalizeDescription, workspaceReducer } from './model';
import { makeRow } from './testData';

describe('normalizeDescription / isChanged', () => {
  it('改行をスペースにし、前後の空白を除く', () => {
    expect(normalizeDescription('  a\r\nb\nc  ')).toBe('a b c');
    expect(normalizeDescription(null)).toBe('');
  });
  it('空白の違いだけなら変更とみなさない', () => {
    expect(isChanged({ description: 'abc ', original: 'abc' })).toBe(false);
    expect(isChanged({ description: 'abd', original: 'abc' })).toBe(true);
  });
});

describe('workspaceReducer', () => {
  const ws = { ...EMPTY_WORKSPACE, rows: [makeRow({ id: 1 }), makeRow({ id: 2 })] };

  it('編集と取り消し', () => {
    const edited = workspaceReducer(ws, { type: 'edit', id: 1, description: 'new' });
    expect(edited.rows[0]?.description).toBe('new');
    expect(workspaceReducer(edited, { type: 'revert', id: 1 }).rows[0]?.description).toBe('desc');
    expect(workspaceReducer(edited, { type: 'revertAll' }).rows.every((r) => !isChanged(r))).toBe(true);
  });

  it('選択と解除', () => {
    const s = workspaceReducer(ws, { type: 'select', ids: [1, 2], selected: true });
    expect(s.rows.every((r) => r.selected)).toBe(true);
    expect(workspaceReducer(s, { type: 'clearSelection' }).rows.some((r) => r.selected)).toBe(false);
  });

  it('patch で行を更新・削除する', () => {
    const p = workspaceReducer(ws, { type: 'patch', patches: [{ id: 1, patch: { archived: true } }], removeIds: [2] });
    expect(p.rows).toHaveLength(1);
    expect(p.rows[0]?.archived).toBe(true);
  });

  it('取得すると選択・結果がリセットされ、original に説明が入る', () => {
    const { selected, result, original, ...repo } = makeRow({ id: 5, description: 'x', selected: true });
    void selected;
    void result;
    void original;
    const f = workspaceReducer(ws, { type: 'fetched', repos: [repo], target: 'org', login: 'me', at: '2026-01-01T00:00:00Z' });
    expect(f.rows).toEqual([{ ...repo, original: 'x', selected: false, result: null }]);
    expect(f.target).toBe('org');
  });
});
