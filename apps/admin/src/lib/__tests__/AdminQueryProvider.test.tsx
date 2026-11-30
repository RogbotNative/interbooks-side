import { ApiError } from '@bookz/api-client';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { act, render, waitFor } from '@testing-library/react';
import { useEffect } from 'react';
import { describe, expect, it } from 'vitest';
import { fakeAuthAdapter, superAdmin } from '../../test/fakeAuthAdapter';
import { AdminQueryProvider } from '../AdminQueryProvider';
import { useSession, type Session } from '../auth/session';
import { SessionProvider } from '../auth/SessionProvider';

/** Renders the provider and hands back its QueryClient and the live session. */
async function renderSignedIn() {
  const probe: { client?: QueryClient; session?: Session } = {};
  function Probe() {
    const client = useQueryClient();
    const session = useSession();
    useEffect(() => {
      probe.client = client;
      probe.session = session;
    });
    return null;
  }

  render(
    <SessionProvider adapter={fakeAuthAdapter({ restored: superAdmin })}>
      <AdminQueryProvider>
        <Probe />
      </AdminQueryProvider>
    </SessionProvider>,
  );
  await waitFor(() => expect(probe.session?.status).toBe('signedIn'));
  return probe as Required<typeof probe>;
}

describe('AdminQueryProvider', () => {
  it('keeps cached answers while the user stays signed in', async () => {
    const probe = await renderSignedIn();

    act(() => probe.client.setQueryData(['payments'], ['₹ revenue']));

    expect(probe.client.getQueryData(['payments'])).toEqual(['₹ revenue']);
  });

  it('forgets every cached answer on sign-out, so the next account never sees them', async () => {
    const probe = await renderSignedIn();
    act(() => probe.client.setQueryData(['payments'], ['₹ revenue']));

    await act(() => probe.session.signOut());

    expect(probe.client.getQueryData(['payments'])).toBeUndefined();
  });

  it('ends the session when the API answers 401', async () => {
    const probe = await renderSignedIn();
    probe.client.setQueryData(['payments'], ['₹ revenue']);

    await act(() =>
      probe.client
        .fetchQuery({
          queryKey: ['me'],
          queryFn: () => Promise.reject(new ApiError(401, 'UNAUTHORIZED', 'Expired')),
          retry: false,
        })
        .catch(() => undefined),
    );

    await waitFor(() => expect(probe.session.status).toBe('signedOut'));
    expect(probe.session.endReason).toBe('expired');
    expect(probe.client.getQueryData(['payments'])).toBeUndefined();
  });
});
