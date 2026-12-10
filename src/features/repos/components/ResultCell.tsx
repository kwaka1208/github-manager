import { Icon, type IconName } from '../../../components/ui/Icon';
import { cx } from '../../../components/ui/cx';
import { formatDateTime } from '../../../lib/format';
import type { ResultKind, RowResult } from '../model';

const META: Record<ResultKind, { icon: IconName; label: string; className: string }> = {
  success: { icon: 'checkCircle', label: '成功', className: 'text-success-fg' },
  error: { icon: 'error', label: '失敗', className: 'text-danger-fg' },
  skipped: { icon: 'skip', label: 'スキップ', className: 'text-warning-fg' },
};

/** 反映結果。色だけでなくアイコンとラベルで状態を示す */
export function ResultCell({ result }: { result: RowResult | null }) {
  if (!result) return <span className="text-fg-muted">—</span>;
  const m = META[result.kind];
  return (
    <div className="text-sm">
      <p className={cx('flex items-start gap-1 font-bold', m.className)}>
        <Icon name={m.icon} className="mt-0.5 size-4" />
        <span>
          <span className="visually-hidden">{m.label}：</span>
          {result.message}
        </span>
      </p>
      <p className="mt-0.5 text-xs text-fg-muted tabular-nums">{formatDateTime(result.at)}</p>
    </div>
  );
}
