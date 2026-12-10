/** 選べるカラーセット。値は themes.css の [data-theme] と一致させる */
export const THEMES = [
  {
    id: 'blue',
    label: 'デジタル庁 標準ブルー',
    description: 'DADS の標準プライマリ #0017C1。既定の配色です。',
    swatches: ['#0017c1', '#00118f', '#e8f1fe', '#f5f7fb'],
  },
  {
    id: 'teal',
    label: 'シーグリーン / ティール',
    description: '落ち着いた公共・医療・環境系のトーン。',
    swatches: ['#00665c', '#004d45', '#e1f3ef', '#f3f8f7'],
  },
  {
    id: 'indigo',
    label: 'インディゴ / パープル',
    description: '分析ダッシュボード向けのモダンなトーン。',
    swatches: ['#3f2b96', '#32227a', '#eeebf9', '#f6f5fb'],
  },
  {
    id: 'slate',
    label: 'スレート / モノクローム',
    description: '色数を抑えた、視認性重視のグレートーン。',
    swatches: ['#334155', '#1e293b', '#e9edf2', '#f3f4f6'],
  },
  {
    id: 'dark',
    label: 'ダークモード',
    description: '夜間や長時間の作業向けの低輝度配色。',
    swatches: ['#8db0ff', '#1b1e25', '#23272f', '#111318'],
  },
] as const;

export type ThemeId = (typeof THEMES)[number]['id'];

export const DEFAULT_THEME: ThemeId = 'blue';

export function isThemeId(value: unknown): value is ThemeId {
  return typeof value === 'string' && THEMES.some((t) => t.id === value);
}
