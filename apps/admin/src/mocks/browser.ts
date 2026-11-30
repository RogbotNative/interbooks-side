import { handlers, setDemoRole } from '@bookz/api-client/mocks';
import { setupWorker } from 'msw/browser';
import type { AuthAdapter } from '../lib/auth/adapter';
import { followSignIns as followSignInsWith } from './followSignIns';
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

/** The sign-in adapter, wrapped so the mocks answer as whoever signs in (see followSignIns.ts). */
export function followSignIns(adapter: AuthAdapter): AuthAdapter {
  return followSignInsWith(adapter, setDemoRole);
}
