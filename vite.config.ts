/// <reference types="vitest/config" />
import { copyFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import pkg from './package.json' with { type: 'json' };

/**
 * 公開先のベースパスを決める。リポジトリ名をソースに書かないことで、
 * Fork や「Use this template」でコピーしても書き換えずに動く。
 *
 * 1. BASE_PATH（GitHub Actions で actions/configure-pages の base_path から渡す。独自ドメインにも対応）
 * 2. GITHUB_REPOSITORY（Actions 上で 1 が無い場合の予備。<owner>.github.io リポジトリはルート）
 * 3. './'（ローカル。相対パスなのでどのディレクトリに置いても動く）
 */
function resolveBase(): string {
  const fromEnv = process.env.BASE_PATH?.trim();
  if (fromEnv) return fromEnv.endsWith('/') ? fromEnv : `${fromEnv}/`;

  const repository = process.env.GITHUB_REPOSITORY;
  if (process.env.GITHUB_ACTIONS === 'true' && repository) {
    const [owner = '', name = ''] = repository.split('/');
    if (name.toLowerCase() === `${owner.toLowerCase()}.github.io`) return '/';
    return `/${name}/`;
  }
  return './';
}

/** OGP・Twitter カードの文言。画像（design/og.svg）の文言を変えたら alt も合わせて直す */
const OG = {
  siteName: 'GitHub リポジトリ管理',
  title: 'GitHub リポジトリ管理',
  description: 'GitHub リポジトリの説明の一括編集・アーカイブ・削除を、ブラウザだけで。データはブラウザ内に保存し、サーバーは不要です。',
  imageAlt: 'GitHub リポジトリ管理：リポジトリの説明を、まとめて書き換える。一括編集・アーカイブ・削除を、ブラウザだけで。',
};

/**
 * OGP のメタタグを差し込む。SNS は og:image に絶対 URL を求めるため、
 * GitHub Actions で actions/configure-pages の base_url を SITE_URL として渡し、そこから組み立てる。
 * SITE_URL が無いとき（ローカル）は相対パスにする。リポジトリ名はソースに書かない。
 */
function ogMeta(): Plugin {
  const siteUrl = process.env.SITE_URL?.trim().replace(/\/*$/, '/');
  const image = siteUrl ? `${siteUrl}og.png` : './og.png';
  const meta = (attr: 'property' | 'name', key: string, content: string) => ({
    tag: 'meta',
    attrs: { [attr]: key, content },
    injectTo: 'head' as const,
  });
  return {
    name: 'og-meta',
    transformIndexHtml() {
      return [
        meta('property', 'og:type', 'website'),
        meta('property', 'og:locale', 'ja_JP'),
        meta('property', 'og:site_name', OG.siteName),
        meta('property', 'og:title', OG.title),
        meta('property', 'og:description', OG.description),
        ...(siteUrl ? [meta('property', 'og:url', siteUrl)] : []),
        meta('property', 'og:image', image),
        meta('property', 'og:image:type', 'image/png'),
        meta('property', 'og:image:width', '1200'),
        meta('property', 'og:image:height', '630'),
        meta('property', 'og:image:alt', OG.imageAlt),
        meta('name', 'twitter:card', 'summary_large_image'),
        meta('name', 'twitter:image:alt', OG.imageAlt),
      ];
    },
  };
}

/** SPA の 404 フォールバック：index.html を 404.html として複製する */
function spaFallback(): Plugin {
  let outDir = 'dist';
  return {
    name: 'spa-404-fallback',
    apply: 'build',
    configResolved(config) {
      outDir = resolve(config.root, config.build.outDir);
    },
    async closeBundle() {
      await copyFile(resolve(outDir, 'index.html'), resolve(outDir, '404.html'));
    },
  };
}

export default defineConfig({
  base: resolveBase(),
  plugins: [react(), tailwindcss(), ogMeta(), spaFallback()],
  define: {
    __APP_VERSION__: JSON.stringify(pkg.version),
  },
  build: {
    target: 'es2022',
  },
  test: {
    environment: 'jsdom',
    include: ['src/**/*.test.ts'],
  },
});
