/**
 * Mock mode: the admin app answers every /v1 call from the contract's MSW mocks in the browser, so
 * it runs with no API (client demos, screens built before their endpoint lands).
 *
 * It is on only in the dev server, and only when VITE_USE_MOCKS is exactly "true"
 * (`pnpm --filter admin dev:mock` sets it). A production build never runs it, even with the flag.
 */
export function isMockMode(): boolean {
  return import.meta.env.DEV && import.meta.env.VITE_USE_MOCKS === 'true';
}
