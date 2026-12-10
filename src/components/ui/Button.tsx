import type { ComponentProps } from 'react';
import { cx } from './cx';

type Variant = 'primary' | 'secondary' | 'tertiary' | 'danger' | 'danger-secondary';
type Size = 'sm' | 'md' | 'lg';

/** React 19 では ref も通常の props として渡せる（forwardRef 不要） */
export interface ButtonProps extends ComponentProps<'button'> {
  variant?: Variant | undefined;
  size?: Size | undefined;
}

const base =
  'inline-flex items-center justify-center gap-2 rounded-lg font-bold whitespace-nowrap transition-colors ' +
  'disabled:pointer-events-none disabled:opacity-45 aria-disabled:pointer-events-none aria-disabled:opacity-45 select-none';

const variants: Record<Variant, string> = {
  // DADS の「塗りボタン」：hover で暗く、押下中はさらに暗く
  primary:
    'bg-primary text-on-primary border-2 border-primary hover:bg-primary-hover hover:border-primary-hover active:bg-primary-active active:border-primary-active hover:underline underline-offset-4',
  // DADS の「アウトラインボタン」
  secondary:
    'bg-surface text-secondary border-2 border-current hover:bg-secondary-hover-bg hover:underline underline-offset-4 active:bg-primary-subtle',
  // DADS の「テキストボタン」
  tertiary:
    'bg-transparent text-secondary border-2 border-transparent underline underline-offset-4 hover:bg-secondary-hover-bg hover:decoration-2',
  danger:
    'bg-danger text-on-danger border-2 border-danger hover:bg-danger-hover hover:border-danger-hover hover:underline underline-offset-4',
  'danger-secondary': 'bg-surface text-danger-fg border-2 border-current hover:bg-danger-subtle hover:underline underline-offset-4',
};

const sizes: Record<Size, string> = {
  sm: 'min-h-9 px-3 text-sm',
  md: 'min-h-11 px-4 text-base',
  lg: 'min-h-14 px-6 text-base',
};

export function Button({ variant = 'primary', size = 'md', className, type = 'button', ...props }: ButtonProps) {
  return <button type={type} className={cx(base, variants[variant], sizes[size], className)} {...props} />;
}

/** ボタンと同じ見た目のリンク */
export function ButtonLink({
  variant = 'primary',
  size = 'md',
  className,
  ...props
}: ComponentProps<'a'> & { variant?: Variant; size?: Size }) {
  return <a className={cx(base, variants[variant], sizes[size], 'no-underline', className)} {...props} />;
}
