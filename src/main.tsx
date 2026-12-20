// Browser entry point: catches unhandled problems, then mounts the React app.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import { installGlobalErrorHandlers } from './ui/feedback/installGlobalErrorHandlers';
import { startOfflineSupport } from './ui/feedback/offlineSupport';
import { getProblemReporter, showProblemToast } from './ui/feedback/problems';
import { syncColorSchemePreference } from './ui/theme/themePreference';
import './ui/theme/pageReset.css';

const ROOT_ELEMENT_ID = 'root';

function mountApp() {
  installGlobalErrorHandlers(window, getProblemReporter(), showProblemToast);
  void syncColorSchemePreference();
  startOfflineSupport();
  const rootElement = document.getElementById(ROOT_ELEMENT_ID);
  if (!rootElement) {
    throw new Error(`Missing #${ROOT_ELEMENT_ID} element in index.html`);
  }
  createRoot(rootElement).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}

mountApp();
