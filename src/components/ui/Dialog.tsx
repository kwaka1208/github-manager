import { useEffect, useId, useRef, type ReactNode } from 'react';
import { cx } from './cx';
import { Icon } from './Icon';

interface DialogProps {
  open: boolean;
  /** Esc・閉じるボタン・背景クリックで呼ばれる */
  onClose: () => void;
  title: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  tone?: 'default' | 'danger';
  size?: 'md' | 'lg';
  /** 処理中などで閉じさせたくないとき false */
  dismissible?: boolean;
}

// 直前の操作がキーボードかどうか。読み込み直後（まだ何も操作していない）とマウス・タッチ操作のあとは false
let keyboardInteraction = false;
if (typeof document !== 'undefined') {
  document.addEventListener('keydown', () => (keyboardInteraction = true), true);
  document.addEventListener('pointerdown', () => (keyboardInteraction = false), true);
}

/**
 * ネイティブの <dialog>（showModal）を使ったモーダル。キーボード操作で開いたときは data-autofocus を付けた要素に、それ以外はダイアログ本体にフォーカスする。
 * フォーカスの閉じ込め・Esc で閉じる・背面の inert 化をブラウザに任せられる。
 */
export function Dialog({ open, onClose, title, children, footer, tone = 'default', size = 'md', dismissible = true }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  // ブラウザの Dialog API（外部システム）と open を同期する
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (open && !el.open) {
      el.showModal();
      // React の autoFocus は showModal より先に走るため効かない。キーボード操作で開いたときは data-autofocus の要素へ、
      // それ以外（読み込み直後・マウス操作）はダイアログ本体へフォーカスする。ボタンへのプログラムによるフォーカスは
      // ブラウザがキーボード操作扱いにしてフォーカス枠を出してしまうため
      const target = keyboardInteraction ? el.querySelector<HTMLElement>('[data-autofocus]') : null;
      (target ?? el).focus();
    }
    if (!open && el.open) el.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      tabIndex={-1}
      aria-labelledby={titleId}
      onCancel={(e) => {
        e.preventDefault();
        if (dismissible) onClose();
      }}
      onClick={(e) => {
        if (dismissible && e.target === e.currentTarget) onClose();
      }}
      className={cx(
        // 背面（::backdrop）は index.css で暗くする。四辺の枠線と強い影で画面から浮かせる
        'm-auto w-[calc(100%-2rem)] overflow-hidden rounded-2xl bg-surface p-0 text-fg shadow-dialog focus:outline-none',
        'max-h-[calc(100dvh-2rem)]',
        size === 'lg' ? 'max-w-3xl' : 'max-w-xl',
        tone === 'danger' ? 'border-2 border-danger' : 'border border-line-strong',
      )}
    >
      {open && (
        <div className="flex max-h-[calc(100dvh-2rem-4px)] flex-col">
          <header className="flex items-start gap-3 border-b border-line bg-surface-muted px-6 py-4">
            {tone === 'danger' && <Icon name="warning" className="mt-1 size-6 text-danger-fg" />}
            <h2 id={titleId} className="flex-1 text-xl font-bold">
              {title}
            </h2>
            {dismissible && (
              <button
                type="button"
                onClick={onClose}
                className="-mr-2 rounded-lg p-2 text-fg-muted hover:bg-surface-muted"
                aria-label="閉じる"
              >
                <Icon name="close" />
              </button>
            )}
          </header>
          <div className="overflow-y-auto px-6 py-5">{children}</div>
          {footer && <footer className="flex flex-wrap justify-end gap-3 border-t border-line bg-surface-muted px-6 py-4">{footer}</footer>}
        </div>
      )}
    </dialog>
  );
}
