import { useId } from 'react';
import { Icon } from '../../components/ui/Icon';
import { useTheme } from './ThemeProvider';
import { isThemeId, THEMES } from './themes';

/** ヘッダーのカラーセット切替（ネイティブ select なのでキーボード・支援技術でそのまま操作できる） */
export function ThemeSwitcher() {
  const { theme, setTheme } = useTheme();
  const id = useId();
  return (
    <div className="flex items-center gap-2">
      <label htmlFor={id} className="flex items-center gap-1 text-sm font-bold">
        <Icon name="palette" />
        <span className="hidden lg:inline">カラー</span>
        <span className="visually-hidden lg:hidden">カラーセット</span>
      </label>
      <select
        id={id}
        value={theme}
        onChange={(e) => {
          if (isThemeId(e.target.value)) setTheme(e.target.value);
        }}
        className="min-h-10 max-w-40 cursor-pointer rounded-lg border border-line-strong bg-surface px-2 text-sm text-fg sm:max-w-none"
      >
        {THEMES.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
    </div>
  );
}
