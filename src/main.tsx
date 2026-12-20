// Browser entry point: mounts the React app into the page.
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './ui/theme/pageReset.css';

const ROOT_ELEMENT_ID = 'root';

function mountApp() {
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
