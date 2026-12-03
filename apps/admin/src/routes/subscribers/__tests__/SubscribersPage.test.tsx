import { act, configure, fireEvent, screen, within } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { adminRoutes } from '../../../router/registry';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';
import { apiError, id, recordCalls, summary } from './fixtures';

// The full parallel run is slow on Windows: these screens load from the mock API, so give them
// up to 5 s to appear and each test 20 s in all (as the batches tests do).
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

const LIST = '/v1/admin/subscribers';

function listReturning(items = [summary()], nextCursor: string | null = null) {
  const recorded = recordCalls('get', LIST, () => HttpResponse.json({ items, nextCursor }));
  server.use(recorded.handler);
  return recorded.calls;
}

function open(path = '/subscribers', account = superAdmin) {
  return renderAdmin({ sections: adminRoutes, restored: account, path });
}

async function table() {
  return screen.findByRole('table');
}

describe('pending approvals queue (BKZ-21)', () => {
  it('opens on the approvals queue: pending subscribers only', async () => {
    const calls = listReturning([summary()]);
    open();

    expect(await screen.findByRole('table')).toBeInTheDocument();
    expect(screen.getByRole('heading', { name: 'Pending approvals' })).toBeInTheDocument();
    const link = within(await table()).getByRole('link', { name: 'Meera Iyer' });
    expect(link).toHaveAttribute('href', `/subscribers/${id(1)}`);
    expect(calls[0]!.url.searchParams.get('status')).toBe('PENDING_APPROVAL');
    expect(within(await table()).getByText('Pending approval')).toBeInTheDocument();
  });

  it('names a subscriber without a name by their phone number', async () => {
    listReturning([summary({ name: null })]);
    open();

    expect(within(await table()).getByRole('link', { name: '+919876543210' })).toBeInTheDocument();
  });

  it('lists every status when the filter says so, and keeps it in the URL', async () => {
    const calls = listReturning([summary({ status: 'APPROVED', subscriptionStatus: 'ACTIVE' })]);
    const { router } = open();
    await table();

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'ALL' } });

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Subscribers' }),
    ).toBeInTheDocument();
    expect(router.state.location.search).toBe('?status=ALL');
    expect(calls.at(-1)!.url.searchParams.has('status')).toBe(false);
  });

  it('filters by one status', async () => {
    const calls = listReturning([summary({ status: 'SUSPENDED' })]);
    open('/subscribers?status=SUSPENDED');

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Subscribers' }),
    ).toBeInTheDocument();
    expect(calls[0]!.url.searchParams.get('status')).toBe('SUSPENDED');
    expect(screen.getByLabelText('Status')).toHaveValue('SUSPENDED');
  });

  it('falls back to the queue for an unknown status in the URL', async () => {
    const calls = listReturning();
    open('/subscribers?status=EVERYONE');

    await table();
    expect(calls[0]!.url.searchParams.get('status')).toBe('PENDING_APPROVAL');
  });

  it('searches by name, phone or email', async () => {
    const calls = listReturning();
    const { router } = open();
    await table();

    fireEvent.change(screen.getByLabelText('Search by name, phone or email'), {
      target: { value: '  Meera ' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await screen.findByRole('table');
    expect(router.state.location.search).toBe('?q=Meera');
    expect(calls.at(-1)!.url.searchParams.get('q')).toBe('Meera');
  });

  it('puts the earlier search text back when the browser goes back', async () => {
    listReturning();
    const { router } = open('/subscribers?q=Meera');
    const box = await screen.findByLabelText('Search by name, phone or email');
    expect(box).toHaveValue('Meera');

    await act(() => router.navigate('/subscribers'));

    expect(screen.getByLabelText('Search by name, phone or email')).toHaveValue('');
  });

  it('pages forward and back with the API’s cursor', async () => {
    const calls = listReturning([summary()], 'cursor-2');
    open();
    await table();
    expect(screen.getByRole('button', { name: 'Previous page' })).toBeDisabled();

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));
    expect(await screen.findByText('Page 2')).toBeInTheDocument();
    expect(calls.at(-1)!.url.searchParams.get('cursor')).toBe('cursor-2');

    fireEvent.click(screen.getByRole('button', { name: 'Previous page' }));
    expect(await screen.findByText('Page 1')).toBeInTheDocument();
  });

  it('shows no pager when everything fits on one page', async () => {
    listReturning([summary()], null);
    open();
    await table();

    expect(screen.queryByRole('navigation', { name: 'Subscriber pages' })).toBeNull();
  });

  it('says it is loading, then shows the queue', async () => {
    listReturning();
    open();

    expect(await screen.findByText('Loading subscribers…')).toBeInTheDocument();
    expect(await table()).toBeInTheDocument();
  });

  it('says so when no one is waiting', async () => {
    listReturning([]);
    open();

    expect(await screen.findByText('No one is waiting for approval.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('says so when a search matches no one', async () => {
    listReturning([]);
    open('/subscribers?q=zzz');

    expect(await screen.findByText('No subscribers match “zzz”.')).toBeInTheDocument();
  });

  // A 4xx answer, because the admin retries 5xx and network errors three times first.
  it('says so when the list could not load, with a way to try again', async () => {
    server.use(recordCalls('get', LIST, () => apiError(404, 'NOT_FOUND')).handler);
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load subscribers');
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('says so when the API refuses the role', async () => {
    server.use(recordCalls('get', LIST, () => apiError(403, 'FORBIDDEN')).handler);
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You don’t have access to subscribers',
    );
  });

  it('shows Staff the queue too, and tells them a Super Admin decides', async () => {
    listReturning();
    open('/subscribers', staff);

    expect(await table()).toBeInTheDocument();
    expect(
      screen.getByText('New sign-ups wait here until a Super Admin approves or rejects them.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /approve|reject|suspend/i })).toBeNull();
  });
});
