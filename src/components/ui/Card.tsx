import { useId, type ReactNode } from 'react';
import { cx } from './cx';

/** 見出し付きのパネル。見出しで region に名前を付ける */
export function Card({
  title,
  description,
  actions,
  children,
  className,
  tone = 'default',
}: {
  title?: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  tone?: 'default' | 'danger';
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={title ? id : undefined}
      className={cx('rounded-xl border bg-surface p-5 shadow-card sm:p-6', tone === 'danger' ? 'border-danger' : 'border-line', className)}
    >
      {(title || actions) && (
        <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            {title && (
              <h2 id={id} className={cx('text-xl font-bold', tone === 'danger' && 'text-danger-fg')}>
                {title}
              </h2>
            )}
            {description && <p className="mt-1 text-sm text-fg-muted">{description}</p>}
          </div>
          {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
