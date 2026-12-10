/**
 * OGP 画像の書き出し：design/og.svg → public/og.png（1200×630）
 *
 * SVG の文字は Noto Sans JP を指定しているが、環境に書体が入っていないと別の書体に置き換わる。
 * そこで、依存パッケージとして同梱している @fontsource-variable/noto-sans-jp を読み込んだ HTML に
 * SVG を埋め込み、ヘッドレス Chromium（Playwright）で撮影する。どの環境でも同じ見た目になる。
 *
 * 使い方：npm run og:export
 * 必要なもの：Playwright（未導入なら `npx playwright install chromium` のうえ `npm i -D playwright`）
 */
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const require = createRequire(import.meta.url);

let chromium;
try {
  ({ chromium } = require('playwright'));
} catch {
  console.error('Playwright が見つかりません。`npm i -D playwright && npx playwright install chromium` を実行してください。');
  process.exit(1);
}

const svg = await readFile(resolve(root, 'design/og.svg'), 'utf8');
const fontCss = pathToFileURL(resolve(root, 'node_modules/@fontsource-variable/noto-sans-jp/index.css')).href;

const html = `<!doctype html><html><head><meta charset="utf-8">
<link rel="stylesheet" href="${fontCss}">
<style>html,body{margin:0;padding:0}svg{display:block}text{font-family:'Noto Sans JP Variable',sans-serif}text.mono,.mono text{font-family:'Noto Sans Mono',Menlo,Consolas,monospace}</style>
</head><body>${svg}</body></html>`;

const browser = await chromium.launch();
try {
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
  await page.setContent(html, { waitUntil: 'load' });
  await page.evaluate(() => document.fonts.ready);
  const out = resolve(root, 'public/og.png');
  await page.locator('svg').first().screenshot({ path: out });
  console.log(`書き出しました：${out}`);
} finally {
  await browser.close();
}
