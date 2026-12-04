import type { AuthAdapter } from '../lib/auth/adapter';
import { isMockMode } from './mockMode';

/** What the app can do with mock mode once it runs. */
export interface MockMode {
  /** Wrap the sign-in adapter so the mocks answer as whoever signs in. */
  followSignIns(adapter: AuthAdapter): AuthAdapter;
}

/**
 * Starts mock mode before the app renders, when it is on (see isMockMode). Resolves once the
 * mocks answer, with what the app needs to drive them, or null when mock mode is off. Rejects if
 * the worker can't start, so the app never runs against the real API under a "Mock data" badge.
 *
 * The DEV and __DEMO_BUILD__ checks must stay inline, as in createAuthAdapter(): Vite replaces both
 * with `false` in a production build, which turns this into `return null` and drops MSW and the
 * mocks from the bundle. Only the demo build (`build:demo`) keeps them.
 */
export async function startMockMode(): Promise<MockMode | null> {
  if (!(import.meta.env.DEV || __DEMO_BUILD__) || !isMockMode()) return null;

  const { startWorker, followSignIns } = await import('./browser');
  await startWorker();
  return { followSignIns };
}
