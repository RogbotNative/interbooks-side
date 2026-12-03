import { listBucketLists } from '@bookz/api-client';
import { resetDemoStore, setDemoRole } from '@bookz/api-client/mocks';
import { configure, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRoutes } from '../../../router/registry';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';
import { apiErrorResponse, fixtureBucketList, fixtureProposal } from './fixtures';

function renderQueue(path = '/batches', account = superAdmin) {
  return renderAdmin({ sections: adminRoutes, restored: account, path });
}

/** Records the query string of every bucket-list page request, then lets the demo answer. */
function recordQueries(): URLSearchParams[] {
  const asked: URLSearchParams[] = [];
  server.use(
    http.get('*/v1/admin/bucket-lists', ({ request }) => {
      asked.push(new URL(request.url).searchParams);
    }),
  );
  return asked;
}

function bodyRows(table: HTMLElement) {
  return within(table).getAllByRole('row').slice(1);
}

// The full parallel run is slow on Windows: these screens load from the demo API, so give them
// up to 5 s to appear and each test 20 s in all.
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

beforeEach(() => {
  resetDemoStore();
  setDemoRole(null);
});

describe('allocation queue', () => {
  it('lists the bucket lists awaiting allocation, each with an Allocate link', async () => {
    const expected = await listBucketLists({ queue: 'AWAITING_ALLOCATION' });
    const asked = recordQueries();
    renderQueue('/batches', staff);

    const table = await screen.findByRole('table', { name: 'Awaiting allocation' });
    expect(bodyRows(table)).toHaveLength(expected.items.length);
    const first = expected.items[0]!;
    expect(
      within(table).getByRole('link', { name: `Allocate a batch for ${first.subscriber.name}` }),
    ).toHaveAttribute('href', `/batches/allocate/${first.id}`);
    expect(asked[0]?.get('queue')).toBe('AWAITING_ALLOCATION');
    expect(screen.getByRole('link', { name: 'Allocation queue' })).toHaveAttribute(
      'aria-current',
      'page',
    );
  });

  it('switches to allocated lists, which link to their batch and offer no Allocate', async () => {
    const expected = await listBucketLists({ queue: 'ALLOCATED' });
    expect(expected.items.length).toBeGreaterThan(0);
    renderQueue();

    fireEvent.click(await screen.findByRole('button', { name: 'Allocated, not yet dispatched' }));

    const table = await screen.findByRole('table', { name: 'Allocated, not yet dispatched' });
    const batch = expected.items[0]!.outgoingBatch!;
    expect(within(table).getByRole('link', { name: batch.reference })).toHaveAttribute(
      'href',
      `/batches/${batch.id}`,
    );
    expect(within(table).queryByRole('link', { name: /^Allocate/ })).toBeNull();
    expect(screen.getByRole('button', { name: 'Allocated, not yet dispatched' })).toHaveAttribute(
      'aria-pressed',
      'true',
    );
  });

  it('searches by name and sends the trimmed term', async () => {
    const all = await listBucketLists({ queue: 'AWAITING_ALLOCATION' });
    const name = all.items[0]!.subscriber.name;
    const asked = recordQueries();
    renderQueue();
    await screen.findByRole('table', { name: 'Awaiting allocation' });

    fireEvent.change(screen.getByLabelText('Search by subscriber name or phone'), {
      target: { value: `  ${name}  ` },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(asked.at(-1)?.get('q')).toBe(name));
    const table = await screen.findByRole('table', { name: 'Awaiting allocation' });
    await waitFor(() => expect(within(table).getAllByRole('row')[1]).toHaveTextContent(name));
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }));
    await waitFor(() => expect(asked.at(-1)?.get('q')).toBeNull());
  });

  it('pages with the API’s cursor and comes back, even from an empty page', async () => {
    const onePage = fixtureBucketList(fixtureProposal(['PROPOSED']));
    const asked: URLSearchParams[] = [];
    server.use(
      http.get('*/v1/admin/bucket-lists', ({ request }) => {
        const params = new URL(request.url).searchParams;
        asked.push(params);
        // Page 2 came back empty (lists allocated meanwhile): the pager must still lead back.
        return params.get('cursor')
          ? HttpResponse.json({ items: [], nextCursor: null })
          : HttpResponse.json({ items: [onePage], nextCursor: '25' });
      }),
    );
    renderQueue();

    const pager = within(await screen.findByRole('navigation', { name: 'Bucket lists pages' }));
    expect(pager.getByRole('button', { name: 'Previous page' })).toBeDisabled();
    fireEvent.click(pager.getByRole('button', { name: 'Next page' }));

    await waitFor(() => expect(asked.at(-1)?.get('cursor')).toBe('25'));
    await waitFor(() => expect(pager.getByText('Page 2')).toBeInTheDocument());
    expect(pager.getByRole('button', { name: 'Next page' })).toBeDisabled();
    fireEvent.click(pager.getByRole('button', { name: 'Previous page' }));
    await waitFor(() => expect(asked.at(-1)?.get('cursor')).toBeNull());
  });

  it('says so when nothing is waiting', async () => {
    server.use(
      http.get('*/v1/admin/bucket-lists', () => HttpResponse.json({ items: [], nextCursor: null })),
    );
    renderQueue();

    expect(
      await screen.findByText('No bucket lists are waiting for allocation.'),
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('says it is loading first', async () => {
    renderQueue();

    expect(await screen.findByText('Loading bucket lists…')).toBeInTheDocument();
    expect(await screen.findByRole('table', { name: 'Awaiting allocation' })).toBeInTheDocument();
  });

  it('says so when the lists could not load, and can try again', async () => {
    server.use(
      http.get('*/v1/admin/bucket-lists', () => apiErrorResponse(404, 'NOT_FOUND', 'Not found'), {
        once: true,
      }),
    );
    renderQueue();

    const alert = await screen.findByRole('alert');
    expect(alert).toHaveTextContent('Couldn’t load bucket lists');
    fireEvent.click(within(alert).getByRole('button', { name: 'Try again' }));
    expect(await screen.findByRole('table', { name: 'Awaiting allocation' })).toBeInTheDocument();
  });

  it('shows the no-permission state when the API refuses the role', async () => {
    server.use(
      http.get('*/v1/admin/bucket-lists', () =>
        apiErrorResponse(403, 'FORBIDDEN', 'Your role can’t do this.'),
      ),
    );
    renderQueue('/batches', staff);

    expect(await screen.findByRole('alert')).toHaveTextContent('You don’t have access to this');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('ignores an unknown queue in the address and shows the default', async () => {
    const asked = recordQueries();
    renderQueue('/batches?queue=EVERYTHING');

    await screen.findByRole('table', { name: 'Awaiting allocation' });
    expect(asked[0]?.get('queue')).toBe('AWAITING_ALLOCATION');
  });
});
