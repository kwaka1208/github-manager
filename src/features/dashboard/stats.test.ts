import { describe, expect, it } from 'vitest';
import { makeRow } from '../repos/testData';
import { computeStats } from './stats';

describe('computeStats', () => {
  it('件数と言語の上位を集計する', () => {
    const rows = [
      makeRow({ id: 1, visibility: 'private', language: 'Go' }),
      makeRow({ id: 2, archived: true, description: '', language: 'Go' }),
      makeRow({
        id: 3,
        description: 'new',
        original: 'old',
        language: null,
        result: { kind: 'success', message: 'ok', at: '2026-02-01T00:00:00Z' },
      }),
    ];
    const s = computeStats(rows, 1);
    expect(s.total).toBe(3);
    expect(s.private).toBe(1);
    expect(s.archived).toBe(1);
    expect(s.noDescription).toBe(1);
    expect(s.pending).toBe(1);
    expect(s.languages).toEqual([
      { name: 'Go', count: 2 },
      { name: 'その他', count: 1 },
    ]);
    expect(s.recent.map((r) => r.id)).toEqual([3]);
  });
});
