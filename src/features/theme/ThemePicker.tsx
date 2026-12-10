import { cx } from '../../components/ui/cx';
import { Icon } from '../../components/ui/Icon';
import { useTheme } from './ThemeProvider';
import { THEMES } from './themes';

/** 設定画面のカラーセット選択（見本つきのラジオボタン） */
export function ThemePicker() {
  const { theme, setTheme } = useTheme();
  return (
    <fieldset>
      <legend className="visually-hidden">カラーセット</legend>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {THEMES.map((t) => {
          const checked = t.id === theme;
          return (
            <label
              key={t.id}
              className={cx(
                'relative flex cursor-pointer flex-col gap-3 rounded-xl border-2 bg-surface p-4 transition-colors has-focus-visible:outline-4 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus-outline',
                checked ? 'border-primary bg-primary-subtle' : 'border-line hover:border-line-strong',
              )}
            >
              <input type="radio" name="theme" value={t.id} checked={checked} onChange={() => setTheme(t.id)} className="visually-hidden" />
              <span className="flex items-center gap-2">
                <span className="flex" aria-hidden="true">
                  {t.swatches.map((c) => (
                    <span key={c} className="-mr-1.5 size-7 rounded-full border-2 border-surface" style={{ backgroundColor: c }} />
                  ))}
                </span>
                {checked && <Icon name="checkCircle" className="ml-auto size-6 text-primary" />}
              </span>
              <span>
                <span className="block font-bold">{t.label}</span>
                <span className="block text-sm text-fg-muted">{t.description}</span>
              </span>
              {checked && <span className="visually-hidden">（選択中）</span>}
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
