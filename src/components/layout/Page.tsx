import { useEffect, useRef, type ReactNode } from 'react';

export const APP_NAME = 'GitHub リポジトリ管理';

let initialRender = true;

/**
 * 各画面の外枠。React 19 では <title> をコンポーネント内に書くと <head> に反映される。
 * 画面遷移したときは見出しにフォーカスを移し、スクリーンリーダーに画面が変わったことを伝える。
 */
export function Page({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
}) {
  const headingRef = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (initialRender) {
      initialRender = false;
      return;
    }
    headingRef.current?.focus();
  }, []);

  return (
    <>
      <title>{`${title} | ${APP_NAME}`}</title>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 ref={headingRef} tabIndex={-1} className="text-2xl font-bold sm:text-3xl">
            {title}
          </h1>
          {description && <p className="mt-2 max-w-3xl text-fg-muted">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
      </div>
      <div className="flex flex-col gap-6">{children}</div>
    </>
  );
}
