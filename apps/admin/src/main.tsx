import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { createBrowserRouter } from 'react-router';
import { App } from './App';
import './index.css';
import { initApi } from './lib/api';
import { createAuthAdapter } from './lib/auth/createAuthAdapter';
import { loadWebFonts } from './lib/fonts';
import { startMockMode } from './mocks/startMockMode';
import { adminRoutes } from './router/registry';
import { buildRoutes } from './router/routes';

initApi();
loadWebFonts();

const root = document.getElementById('root');
if (!root) {
  throw new Error('index.html is missing the #root element');
}

// Mock mode (dev only) must answer before the first API call. The router is created afterwards
// too, because creating it runs the first page's loaders straight away. In mock mode the sign-in
// adapter is wrapped so the mocks answer as whoever signs in (Staff never sees Super Admin data).
startMockMode().then(
  (mockMode) => {
    const adapter = mockMode ? mockMode.followSignIns(createAuthAdapter()) : createAuthAdapter();
    const router = createBrowserRouter(buildRoutes(adminRoutes));
    createRoot(root).render(
      <StrictMode>
        <App router={router} adapter={adapter} />
      </StrictMode>,
    );
  },
  (error: unknown) => {
    console.error('Mock mode could not start, so the admin app did not load.', error);
    root.textContent = 'Mock mode could not start. See the browser console for the reason.';
  },
);
