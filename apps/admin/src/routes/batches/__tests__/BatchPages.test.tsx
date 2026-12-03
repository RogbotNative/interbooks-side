import { getBatch, listBatches } from '@bookz/api-client';
import { resetDemoStore, setDemoRole } from '@bookz/api-client/mocks';
import { configure, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { adminRoutes } from '../../../router/registry';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';
import { apiErrorResponse, uuid } from './fixtures';

function render(path: string, account = superAdmin) {
  return renderAdmin({ sections: adminRoutes, restored: account, path });
}

function recordBatchQueries(): URLSearchParams[] {
  const asked: URLSearchParams[] = [];
  server.use(
    http.get('*/v1/admin/batches', ({ request }) => {
      asked.push(new URL(request.url).searchParams);
    }),
  );
  return asked;
}

// The full parallel run is slow on Windows: these screens load from the demo API, so give them
// up to 5 s to appear and each test 20 s in all.
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

beforeEach(() => {
  resetDemoStore();
  setDemoRole(null);
});

describe('batch list', () => {
  it('lists batches, each linking to its detail page', async () => {
    const expected = await listBatches();
    render('/batches/all', staff);

    const table = await screen.findByRole('table', { name: 'All batches' });
    const first = expected.items[0]!;
    expect(within(table).getByRole('link', { name: first.reference })).toHaveAttribute(
      'href',
      `/batches/${first.id}`,
    );
    expect(screen.getByRole('link', { name: 'Batches' })).toHaveAttribute('aria-current', 'page');
  });

  it('filters by status and searches, sending both to the API', async () => {
    const asked = recordBatchQueries();
    render('/batches/all');
    await screen.findByRole('table', { name: 'All batches' });

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'CLOSED' } });
    await screen.findByRole('table', { name: 'Closed batches' });
    expect(asked.at(-1)?.get('status')).toBe('CLOSED');

    fireEvent.change(screen.getByLabelText('Search by batch or subscriber'), {
      target: { value: 'B-0' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));
    await waitFor(() => expect(asked.at(-1)?.get('q')).toBe('B-0'));
    expect(asked.at(-1)?.get('status')).toBe('CLOSED');
  });

  it('never sends a status that isn’t a batch status', async () => {
    const asked = recordBatchQueries();
    render('/batches/all?status=LOST');

    await screen.findByRole('table', { name: 'All batches' });
    expect(asked[0]?.get('status')).toBeNull();
    expect(screen.getByLabelText('Status')).toHaveValue('');
  });

  it('says so when no batch matches', async () => {
    server.use(
      http.get('*/v1/admin/batches', () => HttpResponse.json({ items: [], nextCursor: null })),
    );
    render('/batches/all?q=nobody');

    expect(await screen.findByText('No batches match these filters.')).toBeInTheDocument();
  });

  it('shows the no-permission state when the API refuses the role', async () => {
    server.use(
      http.get('*/v1/admin/batches', () =>
        apiErrorResponse(403, 'FORBIDDEN', 'Your role can’t do this.'),
      ),
    );
    render('/batches/all', staff);

    expect(await screen.findByRole('alert')).toHaveTextContent('You don’t have access to this');
  });
});

describe('batch detail', () => {
  it('shows a closed batch’s copies, inspections and history, oldest first', async () => {
    const closed = (await listBatches({ status: 'CLOSED' })).items[0]!;
    const batch = await getBatch(closed.id);
    render(`/batches/${closed.id}`, staff);

    expect(
      await screen.findByRole('heading', { name: `Batch ${batch.reference}` }),
    ).toBeInTheDocument();
    const copies = screen.getByRole('table', { name: 'Copies in this batch' });
    expect(within(copies).getAllByRole('row')).toHaveLength(batch.items.length + 1);
    const inspected = batch.items.find((item) => item.inspection !== null)!;
    expect(within(copies).getByText(inspected.code).closest('tr')).toHaveTextContent(
      inspected.inspection!.inspectedByName,
    );

    const history = within(screen.getByRole('list', { name: 'History' }));
    const shown = history.getAllByRole('listitem').map((item) => item.querySelector('time'));
    const times = shown.map((time) => time!.getAttribute('datetime')!);
    expect(times).toEqual([...times].sort());
    expect(history.getAllByRole('listitem')[0]).toHaveTextContent('Confirmed');
    expect(history.getAllByRole('listitem').at(-1)).toHaveTextContent('Closed');
  });

  it('shows the cancel reason of a cancelled batch', async () => {
    const cancelled = (await listBatches({ status: 'CANCELLED' })).items[0]!;
    const batch = await getBatch(cancelled.id);
    render(`/batches/${cancelled.id}`);

    await screen.findByRole('heading', { name: `Batch ${batch.reference}` });
    // The notice title is a <p>; the badges saying Cancelled are <span>s.
    const notice = screen.getByText('Cancelled', { selector: 'p' }).parentElement!;
    expect(notice).toHaveTextContent(batch.cancelReason!);
  });

  it('says when the batch doesn’t exist', async () => {
    render(`/batches/${uuid(4041)}`);

    expect(await screen.findByRole('alert')).toHaveTextContent('There is no batch at this address');
  });

  it('shows the no-permission state when the API refuses the role', async () => {
    server.use(
      http.get('*/v1/admin/batches/:id', () =>
        apiErrorResponse(403, 'FORBIDDEN', 'Your role can’t do this.'),
      ),
    );
    render(`/batches/${uuid(4042)}`, staff);

    expect(await screen.findByRole('alert')).toHaveTextContent('You don’t have access to this');
  });
});
