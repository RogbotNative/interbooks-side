import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it } from 'vitest';
import {
  agent,
  fakeAuthAdapter,
  staff,
  subscriber,
  superAdmin,
} from '../../../test/fakeAuthAdapter';
import { AuthError, type AuthAdapter } from '../adapter';
import { useSession } from '../session';
import { SessionProvider } from '../SessionProvider';

function renderSession(adapter: AuthAdapter) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <SessionProvider adapter={adapter}>{children}</SessionProvider>
  );
  return renderHook(() => useSession(), { wrapper });
}

describe('SessionProvider', () => {
  it('starts loading, then restores an earlier admin sign-in', async () => {
    const { result } = renderSession(fakeAuthAdapter({ restored: staff }));

    expect(result.current.status).toBe('loading');
    await waitFor(() => expect(result.current.status).toBe('signedIn'));
    expect(result.current.user).toEqual({ name: staff.name, email: staff.email, role: 'STAFF' });
  });

  it('is signed out when there is nothing to restore', async () => {
    const { result } = renderSession(fakeAuthAdapter());

    await waitFor(() => expect(result.current.status).toBe('signedOut'));
    expect(result.current.user).toBeNull();
  });

  it('is signed out when restoring fails', async () => {
    const adapter = fakeAuthAdapter();
    adapter.restore.mockRejectedValueOnce(new Error('network down'));
    const { result } = renderSession(adapter);

    await waitFor(() => expect(result.current.status).toBe('signedOut'));
  });

  it.each([
    ['an agent', agent],
    ['a subscriber', subscriber],
  ])('never restores %s into the admin app', async (_who, account) => {
    const adapter = fakeAuthAdapter({ restored: account });
    const { result } = renderSession(adapter);

    await waitFor(() => expect(result.current.status).toBe('signedOut'));
    expect(result.current.user).toBeNull();
    expect(adapter.signOut).toHaveBeenCalled();
  });

  it('signs a Super Admin in', async () => {
    const { result } = renderSession(fakeAuthAdapter());
    await waitFor(() => expect(result.current.status).toBe('signedOut'));

    await act(() => result.current.signIn({ email: superAdmin.email, password: 'x' }));

    expect(result.current.status).toBe('signedIn');
    expect(result.current.user?.role).toBe('SUPER_ADMIN');
  });

  it.each([
    ['an agent', agent],
    ['a subscriber', subscriber],
  ])('refuses %s at sign-in and signs them back out', async (_who, account) => {
    const adapter = fakeAuthAdapter();
    const { result } = renderSession(adapter);
    await waitFor(() => expect(result.current.status).toBe('signedOut'));

    await expect(
      act(() => result.current.signIn({ email: account.email, password: 'x' })),
    ).rejects.toEqual(new AuthError('NOT_ADMIN', "This account can't use the admin app."));

    expect(result.current.status).toBe('signedOut');
    expect(result.current.user).toBeNull();
    expect(adapter.signOut).toHaveBeenCalled();
  });

  it('passes wrong credentials through and stays signed out', async () => {
    const { result } = renderSession(fakeAuthAdapter());
    await waitFor(() => expect(result.current.status).toBe('signedOut'));

    await expect(
      act(() => result.current.signIn({ email: 'nobody@interbooks.test', password: 'x' })),
    ).rejects.toMatchObject({ code: 'INVALID_CREDENTIALS' });
    expect(result.current.user).toBeNull();
  });

  it('signs out locally even when the sign-out call fails', async () => {
    const adapter = fakeAuthAdapter({ restored: staff });
    adapter.signOut.mockRejectedValueOnce(new Error('network down'));
    const { result } = renderSession(adapter);
    await waitFor(() => expect(result.current.status).toBe('signedIn'));

    await act(() => result.current.signOut().catch(() => undefined));

    expect(result.current.status).toBe('signedOut');
    expect(result.current.user).toBeNull();
    expect(result.current.endReason).toBe('signedOut');
  });

  it('ends an expired session and says why', async () => {
    const adapter = fakeAuthAdapter({ restored: superAdmin });
    const { result } = renderSession(adapter);
    await waitFor(() => expect(result.current.status).toBe('signedIn'));

    act(() => result.current.expire());

    expect(result.current.status).toBe('signedOut');
    expect(result.current.endReason).toBe('expired');
    expect(adapter.signOut).toHaveBeenCalled();
  });

  it('fails loudly when used outside the provider', () => {
    expect(() => renderHook(() => useSession())).toThrow(/inside <SessionProvider>/);
  });
});
