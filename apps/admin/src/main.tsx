import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { App } from './App';
import './index.css';
import { initApi } from './lib/api';
import { createAuthAdapter } from './lib/auth/createAuthAdapter';
import { loadWebFonts } from './lib/fonts';
import { adminRoutes } from './router/registry';
import { buildRoutes } from './router/routes';

initApi();
loadWebFonts();

const router = createBrowserRouter(buildRoutes(adminRoutes));
const adapter = createAuthAdapter();

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html is missing the #root element');
}

createRoot(root).render(
  <StrictMode>
    <App router={router} adapter={adapter} />
  </StrictMode>,
);
