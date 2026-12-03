import { isAdminRole, type AdminRole } from '@bookz/schemas';
import type { AuthAdapter, SignedInAccount } from '../lib/auth/adapter';

/**
 * Mock mode only: wraps the sign-in adapter so the demo mocks always answer as whoever is signed
 * in. Signed in as Staff, the mocks leave out revenue and refuse payments, exactly like the real
 * API will (PRODUCT.md §2), so screens are never built or demoed against Super Admin data.
 *
 * Only admin roles are passed on. Anything else (a SUBSCRIBER, an AGENT, nobody) counts as signed
 * out: the session refuses those accounts anyway.
 */
export function followSignIns(
  adapter: AuthAdapter,
  setRole: (role: AdminRole | null) => void,
): AuthAdapter {
  const roleOf = (account: SignedInAccount | null) =>
    account && isAdminRole(account.role) ? account.role : null;

  return {
    async restore() {
      const account = await adapter.restore();
      setRole(roleOf(account));
      return account;
    },

    async signIn(credentials) {
      // A failed sign-in throws before the role changes: whoever was signed in stays.
      const account = await adapter.signIn(credentials);
      setRole(roleOf(account));
      return account;
    },

    async signOut() {
      // Forget the role first, so a failing sign-out can't leave the mocks answering as anyone.
      setRole(null);
      await adapter.signOut();
    },
  };
}
