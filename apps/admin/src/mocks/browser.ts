import { handlers } from '@bookz/api-client/mocks';
import { setupWorker } from 'msw/browser';
import { onUnhandledRequest } from './unhandledRequest';

/**
 * The browser side of mock mode: every handler the contract generates, served by MSW's service
 * worker (public/mockServiceWorker.js). New handlers appear here with no admin change.
 *
 * Only startMockMode() loads this file, through a dynamic import, so it never reaches a
 * production build.
 */
const worker = setupWorker(...handlers);

export async function startWorker(): Promise<void> {
  await worker.start({
    onUnhandledRequest,
    serviceWorker: { url: '/mockServiceWorker.js' },
  });
}
