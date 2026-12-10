import { AppShell } from '../components/layout/AppShell';
import { Page } from '../components/layout/Page';
import { ToastProvider } from '../components/ui/Toast';
import { DashboardPage } from '../features/dashboard/DashboardPage';
import { DataPage } from '../features/data/DataPage';
import { HelpPage } from '../features/help/HelpPage';
import { ReportDialog } from '../features/repos/components/ReportDialog';
import { filterFromQuery } from '../features/repos/filter';
import { ReposPage } from '../features/repos/ReposPage';
import { WorkspaceProvider } from '../features/repos/WorkspaceProvider';
import { SettingsPage } from '../features/settings/SettingsPage';
import { SettingsProvider } from '../features/settings/SettingsProvider';
import { ThemeProvider } from '../features/theme/ThemeProvider';
import { WelcomeProvider } from '../features/welcome/WelcomeProvider';
import { href, ROUTES, useLocation } from './router';

function CurrentPage() {
  const location = useLocation();
  switch (location.path) {
    case ROUTES.dashboard:
      return <DashboardPage />;
    case ROUTES.repos:
      // クエリ（絞り込み条件）が変わったら作り直して初期条件を反映する
      return <ReposPage key={location.raw} initialFilter={filterFromQuery(location.query)} />;
    case ROUTES.data:
      return <DataPage />;
    case ROUTES.settings:
      return <SettingsPage />;
    case ROUTES.help:
      return <HelpPage />;
    default:
      return (
        <Page title="ページが見つかりません">
          <p>
            お探しのページはありません。<a href={href(ROUTES.dashboard)}>ダッシュボードへ戻る</a>
          </p>
        </Page>
      );
  }
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <SettingsProvider>
          <WorkspaceProvider>
            <WelcomeProvider>
              <AppShell>
                <CurrentPage />
              </AppShell>
              <ReportDialog />
            </WelcomeProvider>
          </WorkspaceProvider>
        </SettingsProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}
