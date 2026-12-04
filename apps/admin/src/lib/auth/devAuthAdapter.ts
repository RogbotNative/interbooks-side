/**
 * DEV ONLY: a stand-in for real sign-in until the auth API exists (BKZ-10).
 *
 * It never ships in a production build: createAuthAdapter() uses it only when import.meta.env.DEV
 * or __DEMO_BUILD__ is true (the dev server, or the clearly labelled demo build), so a
 * production build leaves this file out. It checks nothing real and must never guard real data.
 *
 * TODO(CONTRACT): delete this file once BKZ-10 adds the real adapter.
 */
import { AuthError, type AuthAdapter, type SignedInAccount } from './adapter';

/** The two demo accounts. Any non-empty password signs in. */
export const DEMO_ACCOUNTS: readonly SignedInAccount[] = [
  { email: 'admin@interbooks.test', name: 'Demo Super Admin', role: 'SUPER_ADMIN' },
  { email: 'staff@interbooks.test', name: 'Demo Staff', role: 'STAFF' },
];

export const DEV_SESSION_KEY = 'bookz.admin.devSession';

/**
 * Keeps only the demo account's email in sessionStorage, so a page reload keeps you signed in.
 * The account (and its role) is always looked up again, so editing storage can't invent a role.
 */
export function createDevAuthAdapter(storage: Storage | null = safeSessionStorage()): AuthAdapter {
  const read = () => {
    try {
      return storage?.getItem(DEV_SESSION_KEY) ?? null;
    } catch {
      return null;
    }
  };
  const write = (value: string | null) => {
    try {
      if (value === null) storage?.removeItem(DEV_SESSION_KEY);
      else storage?.setItem(DEV_SESSION_KEY, value);
    } catch {
      // Storage can be blocked (private windows); the session then lasts until the page reloads.
    }
  };

  return {
    async restore() {
      const email = read();
      if (email === null) return null;

      const account = findDemoAccount(email);
      if (!account) {
        write(null);
        return null;
      }
      return { ...account };
    },

    async signIn({ email, password }) {
      const account = findDemoAccount(email.trim().toLowerCase());
      if (!account || password.length === 0) {
        throw new AuthError('INVALID_CREDENTIALS', 'Wrong email or password.');
      }
      write(account.email);
      return { ...account };
    },

    async signOut() {
      write(null);
    },
  };
}

function findDemoAccount(email: string): SignedInAccount | undefined {
  return DEMO_ACCOUNTS.find((account) => account.email === email);
}

function safeSessionStorage(): Storage | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}
