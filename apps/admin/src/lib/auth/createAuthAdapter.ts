import { AuthError, type AuthAdapter } from './adapter';
import { createDevAuthAdapter } from './devAuthAdapter';

/** Used outside dev until the real adapter exists: nobody can sign in. */
export const unavailableAuthAdapter: AuthAdapter = {
  async restore() {
    return null;
  },
  async signIn() {
    throw new AuthError('UNAVAILABLE', "Sign-in isn't available yet.");
  },
  async signOut() {},
};

/**
 * Picks how the admin app signs people in. The DEV and __DEMO_BUILD__ checks must stay inline:
 * Vite replaces both with `false` in a production build, which drops the dev stub from the bundle.
 * The hostable demo build (`build:demo`) keeps the demo accounts, beside its mock data.
 *
 * TODO(CONTRACT): return the real auth API adapter here once BKZ-10 lands.
 */
export function createAuthAdapter(): AuthAdapter {
  return import.meta.env.DEV || __DEMO_BUILD__ ? createDevAuthAdapter() : unavailableAuthAdapter;
}
