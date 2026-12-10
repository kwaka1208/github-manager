import type { ReactNode } from 'react';
import { cx } from './cx';
import { Icon, type IconName } from './Icon';

export type Tone = 'info' | 'success' | 'warning' | 'danger';

const tones: Record<Tone, { box: string; icon: IconName; label: string; iconClass: string }> = {
  info: { box: 'bg-primary-subtle border-primary', icon: 'info', label: 'お知らせ', iconClass: 'text-primary' },
  success: { box: 'bg-success-subtle border-success-fg', icon: 'checkCircle', label: '成功', iconClass: 'text-success-fg' },
  warning: { box: 'bg-warning-subtle border-warning-line', icon: 'warning', label: '注意', iconClass: 'text-warning-fg' },
  danger: { box: 'bg-danger-subtle border-danger', icon: 'error', label: 'エラー', iconClass: 'text-danger-fg' },
};

/** DADS の「お知らせバナー」：色だけに頼らず、アイコンと見出しで種類を示す。枠線は四辺同じ太さ */
export function Notice({
  tone = 'info',
  title,
  children,
  className,
  role,
}: {
  tone?: Tone;
  title?: ReactNode;
  children?: ReactNode;
  className?: string;
  role?: 'status' | 'alert';
}) {
  const t = tones[tone];
  return (
    <div role={role} className={cx('flex gap-3 rounded-xl border px-4 py-3 text-fg', t.box, className)}>
      <Icon name={t.icon} className={cx('mt-0.5 size-6', t.iconClass)} />
      <div className="min-w-0 flex-1">
        <span className="visually-hidden">{t.label}：</span>
        {title && <p className="font-bold">{title}</p>}
        {children && <div className={cx('text-sm', Boolean(title) && 'mt-1')}>{children}</div>}
      </div>
    </div>
  );
}
