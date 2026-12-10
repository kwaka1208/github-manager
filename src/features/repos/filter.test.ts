import { describe, expect, it } from 'vitest';
import { DEFAULT_FILTER, filterRows, isFilterActive } from './filter';
import { makeRow } from './testData';

const rows = [
  makeRow({ id: 1, fullName: 'octo/alpha', description: 'CLI tool', visibility: 'private', stars: 3 }),
  makeRow({ id: 2, fullName: 'octo/beta', description: '', archived: true, pushedAt: '2025-01-01T00:00:00Z' }),
  makeRow({ id: 3, fullName: 'octo/gamma', description: 'changed', original: 'before', fork: true, stars: 10 }),
];

describe('filterRows', () => {
  it('キーワードは名前と説明を AND で検索する', () => {
    expect(filterRows(rows, { ...DEFAULT_FILTER, query: 'octo cli' }).map((r) => r.id)).toEqual([1]);
  });
  it('各フィルタ', () => {
    expect(filterRows(rows, { ...DEFAULT_FILTER, visibility: 'private' }).map((r) => r.id)).toEqual([1]);
    expect(filterRows(rows, { ...DEFAULT_FILTER, status: 'archived' }).map((r) => r.id)).toEqual([2]);
    expect(filterRows(rows, { ...DEFAULT_FILTER, kind: 'fork' }).map((r) => r.id)).toEqual([3]);
    expect(filterRows(rows, { ...DEFAULT_FILTER, onlyChanged: true }).map((r) => r.id)).toEqual([3]);
    expect(filterRows(rows, { ...DEFAULT_FILTER, onlyNoDescription: true }).map((r) => r.id)).toEqual([2]);
  });
  it('並び替え', () => {
    expect(filterRows(rows, { ...DEFAULT_FILTER, sort: 'stars-desc' }).map((r) => r.id)).toEqual([3, 1, 2]);
    expect(filterRows(rows, { ...DEFAULT_FILTER, sort: 'pushed-asc' })[0]?.id).toBe(2);
  });
  it('isFilterActive は並び順を無視する', () => {
    expect(isFilterActive({ ...DEFAULT_FILTER, sort: 'name-desc' })).toBe(false);
    expect(isFilterActive({ ...DEFAULT_FILTER, query: 'x' })).toBe(true);
  });
});
