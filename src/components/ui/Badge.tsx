import type { ReactNode } from 'react';
import { cx } from './cx';

type BadgeTone = 'neutral' | 'primary' | 'success' | 'warning' | 'danger';

const tones: Record<BadgeTone, string> = {
  neutral: 'bg-surface-muted text-fg-muted border-line',
  primary: 'bg-primary-subtle text-primary border-primary',
  success: 'bg-success-subtle text-success-fg border-success-fg',
  warning: 'bg-warning-subtle text-warning-fg border-warning-line',
  danger: 'bg-danger-subtle text-danger-fg border-danger',
};

export function Badge({ tone = 'neutral', children, className }: { tone?: BadgeTone; children: ReactNode; className?: string }) {
  return (
    <span
      className={cx(
        'inline-flex items-center gap-1 rounded-md border px-1.5 py-px text-xs font-bold whitespace-nowrap',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
