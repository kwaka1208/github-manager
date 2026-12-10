import { createContext, use, useCallback, useState, type ReactNode } from 'react';
import { cx } from './cx';
import { Icon } from './Icon';
import type { Tone } from './Notice';

interface ToastItem {
  id: number;
  tone: Tone;
  message: string;
}

type Notify = (message: string, tone?: Tone) => void;

const ToastContext = createContext<Notify | null>(null);

const icons = { info: 'info', success: 'checkCircle', warning: 'warning', danger: 'error' } as const;
const toneClass: Record<Tone, string> = {
  info: 'border-primary',
  success: 'border-success-fg',
  warning: 'border-warning-line',
  danger: 'border-danger',
};
const iconClass: Record<Tone, string> = {
  info: 'text-primary',
  success: 'text-success-fg',
  warning: 'text-warning-fg',
  danger: 'text-danger-fg',
};

let seq = 0;

/** 一時的なお知らせ。スクリーンリーダーには aria-live で読み上げる */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => setItems((prev) => prev.filter((t) => t.id !== id)), []);

  const notify = useCallback<Notify>(
    (message, tone = 'info') => {
      const id = ++seq;
      setItems((prev) => [...prev.slice(-3), { id, tone, message }]);
      setTimeout(() => dismiss(id), tone === 'danger' ? 10000 : 6000);
    },
    [dismiss],
  );

  return (
    <ToastContext value={notify}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex flex-col items-center gap-2 px-4 sm:items-end sm:pr-6"
      >
        {items.map((t) => (
          <div
            key={t.id}
            className={cx(
              'pointer-events-auto flex w-full max-w-md items-start gap-3 rounded-xl border-l-4 bg-surface px-4 py-3 text-fg shadow-card',
              toneClass[t.tone],
            )}
            role={t.tone === 'danger' ? 'alert' : 'status'}
          >
            <Icon name={icons[t.tone]} className={cx('mt-0.5 size-5', iconClass[t.tone])} />
            <p className="flex-1 text-sm">{t.message}</p>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="-m-1 rounded-md p-1 text-fg-muted hover:bg-surface-muted"
              aria-label="お知らせを閉じる"
            >
              <Icon name="close" className="size-4" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext>
  );
}

export function useToast(): Notify {
  const ctx = use(ToastContext);
  if (!ctx) throw new Error('useToast は ToastProvider の内側で使ってください');
  return ctx;
}
