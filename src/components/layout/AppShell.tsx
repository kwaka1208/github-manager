import { useState, type ReactNode } from 'react';
import { href, ROUTES, useLocation, type RoutePath } from '../../app/router';
import { isChanged } from '../../features/repos/model';
import { useWorkspace } from '../../features/repos/WorkspaceProvider';
import { useSettings } from '../../features/settings/SettingsProvider';
import { ThemeSwitcher } from '../../features/theme/ThemeSwitcher';
import { cx } from '../ui/cx';
import { Icon, type IconName } from '../ui/Icon';
import { APP_NAME } from './Page';

const NAV: { path: RoutePath; label: string; icon: IconName }[] = [
  { path: ROUTES.dashboard, label: 'ダッシュボード', icon: 'dashboard' },
  { path: ROUTES.repos, label: 'リポジトリ', icon: 'repo' },
  { path: ROUTES.data, label: 'データ管理', icon: 'data' },
  { path: ROUTES.settings, label: '設定', icon: 'settings' },
  { path: ROUTES.help, label: '使い方', icon: 'help' },
];

/** ダッシュボード型のレイアウト：上部ヘッダー＋左サイドバー＋メイン */
export function AppShell({ children }: { children: ReactNode }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main"
        onClick={(e) => {
          // ハッシュルーティングと衝突しないよう、ジャンプは自前で行う
          e.preventDefault();
          document.getElementById('main')?.focus();
        }}
        className="visually-hidden focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:m-0 focus:h-auto focus:w-auto focus:overflow-visible focus:rounded-lg focus:bg-surface focus:p-3 focus:font-bold focus:whitespace-normal focus:[clip:auto]"
      >
        本文へスキップ
      </a>
      <Header menuOpen={menuOpen} onToggleMenu={() => setMenuOpen((v) => !v)} />
      <BusyBar />
      <div className="flex flex-1">
        <Sidebar open={menuOpen} onNavigate={() => setMenuOpen(false)} />
        <div className="flex min-w-0 flex-1 flex-col">
          <main id="main" tabIndex={-1} className="mx-auto w-full max-w-[1440px] flex-1 px-4 py-6 outline-none sm:px-6 lg:px-10 lg:py-8">
            {children}
          </main>
          <Footer />
        </div>
      </div>
    </div>
  );
}

function Header({ menuOpen, onToggleMenu }: { menuOpen: boolean; onToggleMenu: () => void }) {
  const { login, token } = useSettings();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-surface">
      <div className="flex h-16 items-center gap-3 px-4 sm:px-6">
        <button
          type="button"
          className="-ml-2 rounded-lg p-2 hover:bg-surface-muted lg:hidden"
          aria-expanded={menuOpen}
          aria-controls="sidebar-nav"
          onClick={onToggleMenu}
        >
          <Icon name={menuOpen ? 'close' : 'menu'} className="size-6" />
          <span className="visually-hidden">{menuOpen ? 'メニューを閉じる' : 'メニューを開く'}</span>
        </button>
        <a href={href(ROUTES.dashboard)} className="flex min-w-0 items-center gap-2 text-fg no-underline">
          <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-on-primary">
            <Icon name="github" className="size-6" />
          </span>
          <span className="truncate text-lg font-bold">{APP_NAME}</span>
        </a>
        <div className="ml-auto flex items-center gap-3 sm:gap-5">
          <p className="hidden items-center gap-2 text-sm md:flex">
            <span className={cx('size-2.5 rounded-full', token ? 'bg-success-fg' : 'bg-line-strong')} aria-hidden="true" />
            {token ? login ? <span>@{login}</span> : <span>トークン設定済み</span> : <span className="text-fg-muted">未接続</span>}
          </p>
          <div className="hidden sm:block">
            <ThemeSwitcher />
          </div>
        </div>
      </div>
    </header>
  );
}

/** 処理中の進捗（旧版の toast 表示の代わり） */
function BusyBar() {
  const { busy } = useWorkspace();
  return (
    <div
      role="status"
      aria-live="polite"
      className={cx('sticky top-16 z-20', busy ? 'border-b border-primary bg-primary-subtle' : 'visually-hidden')}
    >
      {busy && (
        <div className="flex flex-wrap items-center gap-3 px-4 py-2 text-sm sm:px-6">
          <span className="size-4 animate-spin rounded-full border-2 border-primary border-t-transparent" aria-hidden="true" />
          <span className="font-bold">{busy.label}…</span>
          {busy.total > 0 && (
            <>
              <progress className="h-2 w-40 accent-primary" max={busy.total} value={busy.done} />
              <span className="tabular-nums">
                {busy.done} / {busy.total}
              </span>
            </>
          )}
        </div>
      )}
    </div>
  );
}

function Sidebar({ open, onNavigate }: { open: boolean; onNavigate: () => void }) {
  const { path } = useLocation();
  const { workspace } = useWorkspace();
  const pending = workspace.rows.filter(isChanged).length;

  return (
    <>
      {open && <div className="fixed inset-0 top-16 z-20 bg-[rgb(0_0_0/0.4)] lg:hidden" aria-hidden="true" onClick={onNavigate} />}
      {/* 外側の aside はデスクトップで画面の下端まで背景と境界線を伸ばすためのもの */}
      <aside className="shrink-0 lg:w-64 lg:border-r lg:border-line lg:bg-surface">
        <nav
          id="sidebar-nav"
          aria-label="メインメニュー"
          className={cx(
            'fixed top-16 bottom-0 left-0 z-20 w-72 max-w-[85vw] overflow-y-auto border-r border-line bg-surface p-3',
            'lg:sticky lg:top-16 lg:block lg:h-[calc(100dvh-4rem)] lg:w-64 lg:border-r-0',
            open ? 'block' : 'hidden',
          )}
        >
          <div className="mb-4 border-b border-line pb-4 sm:hidden">
            <ThemeSwitcher />
          </div>
          <ul className="flex flex-col gap-1">
            {NAV.map((item) => {
              const current = path === item.path;
              return (
                <li key={item.path}>
                  <a
                    href={href(item.path)}
                    onClick={onNavigate}
                    aria-current={current ? 'page' : undefined}
                    className={cx(
                      'relative flex min-h-12 items-center gap-3 rounded-lg px-3 font-bold no-underline',
                      current
                        ? 'bg-primary-subtle text-primary before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-full before:bg-primary'
                        : 'text-fg hover:bg-surface-muted hover:underline',
                    )}
                  >
                    <Icon name={item.icon} />
                    <span className="flex-1">{item.label}</span>
                    {item.path === ROUTES.repos && pending > 0 && (
                      <span className="rounded-full bg-warning-subtle px-2 text-xs text-warning-fg ring-1 ring-warning-line">
                        {pending}
                        <span className="visually-hidden"> 件の未反映の変更</span>
                      </span>
                    )}
                  </a>
                </li>
              );
            })}
          </ul>
          <p className="mt-6 rounded-lg bg-surface-muted p-3 text-xs text-fg-muted">
            <Icon name="lock" className="mr-1 inline size-4 align-text-bottom" />
            データはこのブラウザの中にだけ保存されます。サーバーには送信しません（GitHub API を除く）。
          </p>
        </nav>
      </aside>
    </>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line px-4 py-5 text-sm text-fg-muted sm:px-6 lg:px-10">
      <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2">
        <p>
          v{__APP_VERSION__} ・{' '}
          <a href="https://github.com" target="_blank" rel="noopener noreferrer">
            GitHub
          </a>{' '}
          の公開 API を利用しています ・ MIT License
        </p>
        <p>
          <a href="https://crssrds.jp/" target="_blank" rel="noopener noreferrer">
            © crossroads inc.
          </a>
        </p>
      </div>
    </footer>
  );
}
