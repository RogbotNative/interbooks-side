import { isMockMode } from './mockMode';

/**
 * Starts mock mode before the app renders, when it is on (see isMockMode). Resolves true once the
 * mocks answer, false when mock mode is off. Rejects if the worker can't start, so the app never
 * runs against the real API under a "Mock data" badge.
 *
 * The DEV check must stay inline, as in createAuthAdapter(): Vite replaces it with `false` in a
 * production build, which turns this into `return false` and drops MSW and the mocks from the bundle.
 */
export async function startMockMode(): Promise<boolean> {
  if (!import.meta.env.DEV || !isMockMode()) return false;

  const { startWorker } = await import('./browser');
  await startWorker();
  return true;
}
