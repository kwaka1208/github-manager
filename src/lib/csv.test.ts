import { describe, expect, it } from 'vitest';
import { parseCsv, protectCell, toCsv, unprotectCell } from './csv';

describe('csv', () => {
  it('引用符・カンマ・改行を含む値を往復できる', () => {
    const csv = toCsv(
      ['a', 'b'],
      [
        ['x,y', 'he said "hi"\nnext'],
        [1, null],
      ],
    );
    expect(csv.startsWith('\uFEFF')).toBe(true);
    expect(parseCsv(csv)).toEqual([
      ['a', 'b'],
      ['x,y', 'he said "hi"\nnext'],
      ['1', ''],
    ]);
  });

  it('数式として解釈される値を保護し、戻せる', () => {
    expect(protectCell('=SUM(A1)')).toBe("'=SUM(A1)");
    expect(protectCell('-1')).toBe("'-1");
    expect(protectCell('normal')).toBe('normal');
    expect(unprotectCell("'=SUM(A1)")).toBe('=SUM(A1)');
    expect(unprotectCell("'quoted")).toBe("'quoted");
  });

  it('空行を無視し、CRLF / LF の両方を読める', () => {
    expect(parseCsv('a,b\r\n\r\n1,2\n3,4')).toEqual([
      ['a', 'b'],
      ['1', '2'],
      ['3', '4'],
    ]);
  });
});
