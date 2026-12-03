import type { AdminRole } from '@bookz/schemas';
import { describe, expect, it, vi } from 'vitest';
import { agent, fakeAuthAdapter, staff, subscriber, superAdmin } from '../../test/fakeAuthAdapter';
import { followSignIns } from '../followSignIns';

function setup(options: Parameters<typeof fakeAuthAdapter>[0] = {}) {
  const inner = fakeAuthAdapter(options);
  const setRole = vi.fn<(role: AdminRole | null) => void>();
  return { inner, setRole, adapter: followSignIns(inner, setRole) };
}

describe('followSignIns (mock mode)', () => {
  it('tells the mocks the role of an account restored at start-up', async () => {
    const { adapter, setRole } = setup({ restored: staff });

    await expect(adapter.restore()).resolves.toEqual(staff);
    expect(setRole).toHaveBeenLastCalledWith('STAFF');
  });

  it('tells the mocks nobody is signed in when nothing is restored', async () => {
    const { adapter, setRole } = setup({ restored: null });

    await expect(adapter.restore()).resolves.toBeNull();
    expect(setRole).toHaveBeenLastCalledWith(null);
  });

  it.each([
    ['Super Admin', superAdmin, 'SUPER_ADMIN'],
    ['Staff', staff, 'STAFF'],
  ])('answers as %s after that account signs in', async (_label, account, role) => {
    const { adapter, setRole } = setup();

    await adapter.signIn({ email: account.email, password: 'any' });
    expect(setRole).toHaveBeenLastCalledWith(role);
  });

  it.each([
    ['an agent', agent],
    ['a subscriber', subscriber],
  ])('never passes on a non-admin role: %s counts as nobody', async (_label, account) => {
    const { adapter, setRole } = setup({ restored: account });

    await adapter.restore();
    await adapter.signIn({ email: account.email, password: 'any' });
    expect(setRole.mock.calls).toEqual([[null], [null]]);
  });

  it('keeps the current role when a sign-in fails', async () => {
    const { adapter, setRole } = setup({ restored: staff });
    await adapter.restore();

    await expect(adapter.signIn({ email: 'nobody@bookz.test', password: 'x' })).rejects.toThrow();
    expect(setRole.mock.calls).toEqual([['STAFF']]);
  });

  it('forgets the role before signing out, even if signing out fails', async () => {
    const { adapter, inner, setRole } = setup({ restored: superAdmin });
    await adapter.restore();
    inner.signOut.mockRejectedValueOnce(new Error('network down'));

    await expect(adapter.signOut()).rejects.toThrow('network down');
    expect(setRole).toHaveBeenLastCalledWith(null);
  });

  it('passes every call through to the real adapter unchanged', async () => {
    const { adapter, inner } = setup();
    const credentials = { email: staff.email, password: 'pw' };

    await adapter.restore();
    await adapter.signIn(credentials);
    await adapter.signOut();
    expect(inner.restore).toHaveBeenCalledTimes(1);
    expect(inner.signIn).toHaveBeenCalledWith(credentials);
    expect(inner.signOut).toHaveBeenCalledTimes(1);
  });
});
