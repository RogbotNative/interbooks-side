import { vi } from 'vitest';
import { AuthError, type AuthAdapter, type SignedInAccount } from '../lib/auth/adapter';

export const superAdmin: SignedInAccount = {
  name: 'Asha Rao',
  email: 'asha@interbooks.test',
  role: 'SUPER_ADMIN',
};
export const staff: SignedInAccount = {
  name: 'Ravi Kumar',
  email: 'ravi@interbooks.test',
  role: 'STAFF',
};
export const agent: SignedInAccount = {
  name: 'Arun Das',
  email: 'arun@interbooks.test',
  role: 'AGENT',
};
export const subscriber: SignedInAccount = {
  name: 'Meera Iyer',
  email: 'meera@interbooks.test',
  role: 'SUBSCRIBER',
};

/**
 * An adapter for tests. `restored` is the account already signed in at start-up; `accounts` are
 * the ones that can sign in (any non-empty password). Every method is a vi.fn spy.
 */
export function fakeAuthAdapter({
  restored = null,
  accounts = [superAdmin, staff, agent, subscriber],
}: { restored?: SignedInAccount | null; accounts?: SignedInAccount[] } = {}) {
  return {
    restore: vi.fn<AuthAdapter['restore']>(async () => restored),
    signIn: vi.fn<AuthAdapter['signIn']>(async ({ email, password }) => {
      const account = accounts.find((candidate) => candidate.email === email);
      if (!account || password === '') {
        throw new AuthError('INVALID_CREDENTIALS', 'Wrong email or password.');
      }
      return account;
    }),
    signOut: vi.fn<AuthAdapter['signOut']>(async () => {}),
  } satisfies AuthAdapter;
}
