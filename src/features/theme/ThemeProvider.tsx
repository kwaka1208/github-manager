import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { readJson, writeJson } from '../../lib/storage/localStore';
import { DEFAULT_THEME, isThemeId, type ThemeId } from './themes';

const STORAGE_NAME = 'theme';

interface ThemeContextValue {
  theme: ThemeId;
  setTheme: (theme: ThemeId) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function loadTheme(): ThemeId {
  const saved = readJson(STORAGE_NAME);
  return isThemeId(saved) ? saved : DEFAULT_THEME;
}

/** <html data-theme> を書き換えると、CSS 変数経由で画面全体の色が即座に切り替わる */
export function applyTheme(theme: ThemeId): void {
  const root = document.documentElement;
  // 切替の瞬間だけトランジションを止め、ホバー用の色変化が遅れて見えないようにする
  root.classList.add('theme-switching');
  root.dataset.theme = theme;
  requestAnimationFrame(() => requestAnimationFrame(() => root.classList.remove('theme-switching')));
  const meta = document.querySelector('meta[name="theme-color"]');
  meta?.setAttribute('content', getComputedStyle(root).getPropertyValue('--c-surface').trim());
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>(loadTheme);

  const setTheme = useCallback((next: ThemeId) => {
    applyTheme(next);
    writeJson(STORAGE_NAME, next);
    setThemeState(next);
  }, []);

  return <ThemeContext value={{ theme, setTheme }}>{children}</ThemeContext>;
}

export function useTheme(): ThemeContextValue {
  const ctx = use(ThemeContext);
  if (!ctx) throw new Error('useTheme は ThemeProvider の内側で使ってください');
  return ctx;
}
