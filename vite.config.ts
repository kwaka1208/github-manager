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
  plugins: [react(), tailwindcss(), spaFallback()],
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
