// @vitest-environment node
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { THEMES } from './themes';

/** themes.css を読み、テーマごとのトークン表を作る */
function parseThemes(): Map<string, Record<string, string>> {
  const css = readFileSync(fileURLToPath(new URL('./themes.css', import.meta.url)), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
  const result = new Map<string, Record<string, string>>();
  for (const block of css.matchAll(/([^{}]+)\{([^}]*)\}/g)) {
    const selector = block[1] ?? '';
    const body = block[2] ?? '';
    const ids = [...selector.matchAll(/data-theme='([a-z]+)'/g)].map((m) => m[1] ?? '');
    const tokens: Record<string, string> = {};
    for (const decl of body.matchAll(/--c-([a-z-]+):\s*(#[0-9a-f]{6})\s*;/gi)) {
      tokens[decl[1] ?? ''] = (decl[2] ?? '').toLowerCase();
    }
    for (const id of ids) result.set(id, tokens);
  }
  return result;
}

function luminance(hex: string): number {
  const channel = (i: number) => {
    const v = parseInt(hex.slice(i, i + 2), 16) / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(1) + 0.7152 * channel(3) + 0.0722 * channel(5);
}

export function contrast(a: string, b: string): number {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

/** [前景, 背景, 必要なコントラスト比]。テキストは 4.5、非テキスト UI は 3（WCAG 2.2 AA） */
const PAIRS: [string, string, number][] = [
  ['text', 'bg', 4.5],
  ['text', 'surface', 4.5],
  ['text', 'surface-muted', 4.5],
  ['text-muted', 'bg', 4.5],
  ['text-muted', 'surface', 4.5],
  ['text-muted', 'surface-muted', 4.5],
  ['text', 'primary-subtle', 4.5],
  ['text', 'danger-subtle', 4.5],
  ['text', 'warning-subtle', 4.5],
  ['on-primary', 'primary', 4.5],
  ['on-primary', 'primary-hover', 4.5],
  ['on-primary', 'primary-active', 4.5],
  ['primary', 'surface', 4.5],
  ['primary', 'bg', 4.5],
  ['primary', 'primary-subtle', 4.5],
  ['secondary', 'surface', 4.5],
  ['secondary', 'secondary-hover-bg', 4.5],
  ['link-visited', 'surface', 4.5],
  ['on-danger', 'danger', 4.5],
  ['on-danger', 'danger-hover', 4.5],
  ['danger-text', 'surface', 4.5],
  ['danger-text', 'danger-subtle', 4.5],
  ['success-text', 'surface', 4.5],
  ['success-text', 'success-subtle', 4.5],
  ['warning-text', 'warning-subtle', 4.5],
  ['warning-text', 'surface', 4.5],
  ['border-strong', 'surface', 3],
  ['border-strong', 'bg', 3],
  ['accent', 'surface', 3],
  ['danger', 'surface', 3],
  ['warning-border', 'surface', 3],
  ['focus-outline', 'bg', 3],
  ['focus-outline', 'surface', 3],
];

const themes = parseThemes();

describe('カラーセットのコントラスト比（WCAG AA）', () => {
  it('THEMES の全 id が themes.css に定義されている', () => {
    for (const t of THEMES) expect(themes.has(t.id), t.id).toBe(true);
  });

  for (const t of THEMES) {
    describe(t.label, () => {
      it.each(PAIRS)('%s / %s ≥ %s', (fg, bg, min) => {
        const tokens = themes.get(t.id) ?? {};
        const a = tokens[fg];
        const b = tokens[bg];
        expect(a, `--c-${fg}`).toBeDefined();
        expect(b, `--c-${bg}`).toBeDefined();
        const ratio = contrast(a ?? '', b ?? '');
        expect(ratio, `${t.id}: ${fg}(${a}) on ${bg}(${b}) = ${ratio.toFixed(2)}`).toBeGreaterThanOrEqual(min);
      });
    });
  }
});
