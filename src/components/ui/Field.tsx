import { useId, type ComponentProps, type ReactNode } from 'react';
import { cx } from './cx';

/** DADS の入力欄：枠線 1px（非テキスト 3:1 以上）、高さ 48px 前後、ラベルは常に表示 */
export const inputClass =
  'w-full rounded-lg border border-line-strong bg-surface px-3 py-2 text-base text-fg placeholder:text-fg-muted ' +
  'hover:border-fg aria-invalid:border-danger aria-invalid:border-2 read-only:bg-surface-muted';

interface FieldShellProps {
  label: ReactNode;
  hint?: ReactNode | undefined;
  error?: ReactNode | undefined;
  required?: boolean | undefined;
  children: (ids: { inputId: string; describedBy: string | undefined }) => ReactNode;
  className?: string | undefined;
}

/** ラベル・補足・エラーを input と関連付ける共通の枠 */
export function FieldShell({ label, hint, error, required, children, className }: FieldShellProps) {
  const inputId = useId();
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const describedBy = [hint ? hintId : '', error ? errorId : ''].filter(Boolean).join(' ') || undefined;
  return (
    <div className={cx('flex flex-col gap-1.5', className)}>
      <label htmlFor={inputId} className="font-bold">
        {label}
        {required && <span className="ml-2 rounded-sm bg-danger-subtle px-1.5 py-0.5 text-xs font-bold text-danger-fg">必須</span>}
      </label>
      {hint && (
        <p id={hintId} className="text-sm text-fg-muted">
          {hint}
        </p>
      )}
      {children({ inputId, describedBy })}
      {error && (
        <p id={errorId} className="flex items-center gap-1 text-sm font-bold text-danger-fg">
          ＊{error}
        </p>
      )}
    </div>
  );
}

type TextFieldProps = Omit<ComponentProps<'input'>, 'id'> & {
  label: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
};

export function TextField({ label, hint, error, required, className, ...props }: TextFieldProps) {
  return (
    <FieldShell label={label} hint={hint} error={error} required={required ?? false} className={className}>
      {({ inputId, describedBy }) => (
        <input
          id={inputId}
          aria-describedby={describedBy}
          aria-invalid={error ? true : undefined}
          required={required}
          className={cx(inputClass, 'min-h-12')}
          {...props}
        />
      )}
    </FieldShell>
  );
}

type SelectFieldProps = Omit<ComponentProps<'select'>, 'id'> & { label: ReactNode; hint?: ReactNode };

export function SelectField({ label, hint, className, children, ...props }: SelectFieldProps) {
  return (
    <FieldShell label={label} hint={hint} className={className}>
      {({ inputId, describedBy }) => (
        <select id={inputId} aria-describedby={describedBy} className={cx(inputClass, 'min-h-11 cursor-pointer pr-8')} {...props}>
          {children}
        </select>
      )}
    </FieldShell>
  );
}

type CheckboxProps = Omit<ComponentProps<'input'>, 'type'> & { label: ReactNode; hint?: ReactNode };

/** ラベル全体をクリック可能にしたチェックボックス（タップ領域 44px 以上） */
export function Checkbox({ label, hint, className, ...props }: CheckboxProps) {
  const id = useId();
  return (
    <div className={cx('flex items-start gap-2', className)}>
      <input
        id={id}
        type="checkbox"
        className="mt-1 size-5 shrink-0 cursor-pointer accent-primary"
        aria-describedby={hint ? `${id}-hint` : undefined}
        {...props}
      />
      <div className="flex flex-col">
        <label htmlFor={id} className="cursor-pointer">
          {label}
        </label>
        {hint && (
          <span id={`${id}-hint`} className="text-sm text-fg-muted">
            {hint}
          </span>
        )}
      </div>
    </div>
  );
}
