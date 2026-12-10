import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { redirectFromFallback } from './app/spaRedirect';
import { applyTheme, loadTheme } from './features/theme/ThemeProvider';
import './index.css';

if (!redirectFromFallback()) {
  applyTheme(loadTheme());
  const root = document.getElementById('root');
  if (!root) throw new Error('#root が見つかりません');
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
