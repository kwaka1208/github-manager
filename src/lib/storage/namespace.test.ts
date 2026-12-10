import { describe, expect, it } from 'vitest';
import { resolveBasePath, resolveNamespace } from './namespace';

describe('storage namespace', () => {
  it('公開パスごとに異なる名前空間になる', () => {
    const a = resolveNamespace(resolveBasePath('/repo-a/', 'https://alice.github.io/repo-a/'));
    const b = resolveNamespace(resolveBasePath('/repo-b/', 'https://alice.github.io/repo-b/'));
    expect(a).toBe('github-manager@/repo-a/');
    expect(a).not.toBe(b);
  });
  it('相対ベース（./）は表示中のディレクトリになる', () => {
    expect(resolveBasePath('./', 'https://alice.github.io/copy/index.html')).toBe('/copy/');
  });
});
