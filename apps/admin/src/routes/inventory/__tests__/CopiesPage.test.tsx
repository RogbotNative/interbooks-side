import { demoStore, resetDemoStore } from '@bookz/api-client/mocks';
import type { Copy, CopyStatus } from '@bookz/schemas';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { beforeEach, describe, expect, it } from 'vitest';
import { staff } from '../../../test/fakeAuthAdapter';
import { server } from '../../../test/server';
import { bodyRows, renderInventory, watchRequests } from './helpers';

beforeEach(() => {
  resetDemoStore();
});

const uuid = (n: number) => `3f2a9c1e-8b7d-4e6f-a5c4-${String(n).padStart(12, '0')}`;

function copyFixture(n: number, status: CopyStatus, changes: Partial<Copy> = {}): Copy {
  return {
    id: uuid(n),
    code: `BKZ-${String(n).padStart(6, '0')}`,
    title: { id: uuid(900), name: 'Monsoon Palaces' },
    status,
    condition: 'GOOD',
    acquiredOn: '2026-06-01',
    notes: null,
    currentBatch: null,
    updatedAt: '2026-12-01T05:30:00.000Z',
    ...changes,
  };
}

const expectedTones: [CopyStatus, string, string][] = [
  ['AVAILABLE', 'Available', 'success'],
  ['RESERVED', 'Reserved', 'pending'],
  ['OUT_WITH_SUBSCRIBER', 'Out with subscriber', 'info'],
  ['IN_INSPECTION', 'In inspection', 'neutral'],
  ['DAMAGED', 'Damaged', 'danger'],
  ['RETIRED', 'Retired', 'neutral'],
];

async function copiesTable(name: string | RegExp = 'Copies') {
  return screen.findByRole('table', { name });
}

function lastQuery(seen: { url: URL }[]) {
  return seen.at(-1)?.url.searchParams;
}

describe('copies list', () => {
  it('lists copies by code, 25 to a page', async () => {
    renderInventory('/inventory/copies');

    const rows = bodyRows(await copiesTable());
    expect(rows).toHaveLength(25);
    expect(within(rows[0]!).getByText('BKZ-000001')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Copies', current: 'page' })).toBeInTheDocument();
  });

  it('shows each status as a worded badge in its tone', async () => {
    server.use(
      http.get('*/v1/admin/copies', () =>
        HttpResponse.json({
          items: expectedTones.map(([status], i) => copyFixture(i + 1, status)),
          nextCursor: null,
        }),
      ),
    );
    renderInventory('/inventory/copies');

    const rows = bodyRows(await copiesTable());
    expectedTones.forEach(([, label, tone], i) => {
      const badge = within(rows[i]!).getByText(label);
      expect(badge).toHaveAttribute('data-tone', tone);
    });
  });

  it('shows the open batch a copy is in', async () => {
    server.use(
      http.get('*/v1/admin/copies', () =>
        HttpResponse.json({
          items: [
            copyFixture(1, 'OUT_WITH_SUBSCRIBER', {
              currentBatch: { id: uuid(500), reference: 'B-0042', subscriberName: 'Meera Iyer' },
            }),
          ],
          nextCursor: null,
        }),
      ),
    );
    renderInventory('/inventory/copies');

    const [row] = bodyRows(await copiesTable());
    expect(within(row!).getByText('B-0042 · Meera Iyer')).toBeInTheDocument();
  });

  it('filters by status and condition, and searches by code', async () => {
    const seen = watchRequests('get', '/v1/admin/copies');
    renderInventory('/inventory/copies');
    await copiesTable();

    fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'DAMAGED' } });
    await waitFor(() => expect(lastQuery(seen)?.get('status')).toBe('DAMAGED'));
    fireEvent.change(screen.getByLabelText('Condition'), { target: { value: 'FAIR' } });
    await waitFor(() => expect(lastQuery(seen)?.get('condition')).toBe('FAIR'));

    fireEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search copies' }), {
      target: { value: 'BKZ-000007' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    await waitFor(() => expect(lastQuery(seen)?.get('q')).toBe('BKZ-000007'));
    expect(lastQuery(seen)?.has('status')).toBe(false);
    await waitFor(() => expect(bodyRows(screen.getByRole('table'))).toHaveLength(1));
  });

  it('refuses a search longer than the contract allows', async () => {
    renderInventory('/inventory/copies');
    await copiesTable();

    fireEvent.change(screen.getByRole('searchbox', { name: 'Search copies' }), {
      target: { value: 'x'.repeat(101) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Search' }));

    expect(await screen.findByText('Use 100 characters or fewer.')).toBeInTheDocument();
  });

  it('pages forward with the API’s cursor', async () => {
    const seen = watchRequests('get', '/v1/admin/copies');
    renderInventory('/inventory/copies');
    await copiesTable();

    fireEvent.click(screen.getByRole('button', { name: 'Next page' }));

    await waitFor(() => expect(lastQuery(seen)?.get('cursor')).toBe('25'));
    expect(await screen.findByText('BKZ-000026')).toBeInTheDocument();
  });

  it('links each copy to its title', async () => {
    const { router } = renderInventory('/inventory/copies');
    const [row] = bodyRows(await copiesTable());

    fireEvent.click(within(row!).getByRole('link'));

    await waitFor(() =>
      expect(router.state.location.pathname).toMatch(/^\/inventory\/titles\/[0-9a-f-]{36}$/),
    );
  });
});

describe('copies list states', () => {
  it('says it is loading first', async () => {
    renderInventory('/inventory/copies');

    expect(await screen.findByText('Loading copies…')).toBeInTheDocument();
  });

  it('says where copies come from when there are none', async () => {
    server.use(
      http.get('*/v1/admin/copies', () => HttpResponse.json({ items: [], nextCursor: null })),
    );
    renderInventory('/inventory/copies');

    expect(
      await screen.findByText('No copies yet. Add them from a title’s page.'),
    ).toBeInTheDocument();
  });

  it('says nothing matches the filters, and clears them', async () => {
    server.use(
      http.get('*/v1/admin/copies', () => HttpResponse.json({ items: [], nextCursor: null })),
    );
    const { router } = renderInventory('/inventory/copies?status=RETIRED');

    expect(await screen.findByText('No copies match your search and filters.')).toBeInTheDocument();
    fireEvent.click(screen.getAllByRole('button', { name: 'Clear filters' })[0]!);
    await waitFor(() => expect(router.state.location.search).toBe(''));
  });

  it('says so when the list can’t load', async () => {
    server.use(
      http.get('*/v1/admin/copies', () =>
        HttpResponse.json({ code: 'CONFLICT', message: 'Busy.' }, { status: 409 }),
      ),
    );
    renderInventory('/inventory/copies');

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load copies.');
  });

  it('says when the API refuses the role', async () => {
    server.use(
      http.get('*/v1/admin/copies', () =>
        HttpResponse.json({ code: 'FORBIDDEN', message: 'No.' }, { status: 403 }),
      ),
    );
    renderInventory('/inventory/copies', staff);

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'You don’t have permission to see copies.',
    );
  });
});

describe('a title’s copies', () => {
  const monsoon = () => demoStore().titles.find((title) => title.name === 'Monsoon Palaces')!;

  it('lists only that title’s copies, without a title column', async () => {
    const seen = watchRequests('get', '/v1/admin/copies');
    const title = monsoon();
    renderInventory(`/inventory/titles/${title.id}`);

    const table = await copiesTable('Copies of Monsoon Palaces');
    const expected = demoStore().copies.filter((copy) => copy.titleId === title.id).length;
    expect(bodyRows(table)).toHaveLength(expected);
    expect(lastQuery(seen)?.get('titleId')).toBe(title.id);
    expect(within(table).queryByRole('columnheader', { name: 'Title' })).toBeNull();
  });

  it('adds copies and names their new codes', async () => {
    const posts = watchRequests('post', `/v1/admin/titles/${monsoon().id}/copies`);
    const before = demoStore().copies.filter((copy) => copy.titleId === monsoon().id).length;
    renderInventory(`/inventory/titles/${monsoon().id}`);
    const form = await screen.findByRole('form', { name: 'Add copies' });

    fireEvent.change(within(form).getByRole('textbox', { name: /^How many/ }), {
      target: { value: '3' },
    });
    fireEvent.change(within(form).getByRole('combobox', { name: /^Condition/ }), {
      target: { value: 'GOOD' },
    });
    fireEvent.click(within(form).getByRole('button', { name: 'Add copies' }));

    expect(
      await within(form).findByText('Added 3 copies: BKZ-000201, BKZ-000202, BKZ-000203.'),
    ).toBeInTheDocument();
    expect(posts.map((request) => request.body)).toEqual([{ count: 3, condition: 'GOOD' }]);
    await waitFor(() =>
      expect(
        bodyRows(screen.getByRole('table', { name: 'Copies of Monsoon Palaces' })),
      ).toHaveLength(before + 3),
    );
    expect(within(form).getByRole('textbox', { name: /^How many/ })).toHaveValue('1');
  });

  it('refuses a bad count or a missing condition before sending', async () => {
    const posts = watchRequests('post', `/v1/admin/titles/${monsoon().id}/copies`);
    renderInventory(`/inventory/titles/${monsoon().id}`);
    const form = await screen.findByRole('form', { name: 'Add copies' });
    const count = within(form).getByRole('textbox', { name: /^How many/ });

    fireEvent.change(count, { target: { value: '51' } });
    fireEvent.click(within(form).getByRole('button', { name: 'Add copies' }));

    expect(await within(form).findByText('Use 50 or less.')).toBeInTheDocument();
    expect(within(form).getByText('Choose a condition.')).toBeInTheDocument();
    expect(count).toHaveAttribute('aria-invalid', 'true');
    expect(count).toHaveFocus();
    expect(posts).toHaveLength(0);
  });

  it('shows the API’s refusal', async () => {
    server.use(
      http.post('*/v1/admin/titles/:titleId/copies', () =>
        HttpResponse.json({ code: 'FORBIDDEN', message: 'No.' }, { status: 403 }),
      ),
    );
    renderInventory(`/inventory/titles/${monsoon().id}`, staff);
    const form = await screen.findByRole('form', { name: 'Add copies' });
    fireEvent.change(within(form).getByRole('combobox', { name: /^Condition/ }), {
      target: { value: 'FAIR' },
    });

    fireEvent.click(within(form).getByRole('button', { name: 'Add copies' }));

    expect(await within(form).findByRole('alert')).toHaveTextContent('Your role can’t do this.');
  });

  it('offers no copies form on an archived title', async () => {
    const archived = demoStore().titles.find((title) => title.status === 'ARCHIVED')!;
    renderInventory(`/inventory/titles/${archived.id}`);

    expect(await screen.findByText('Restore the title to add copies.')).toBeInTheDocument();
    expect(screen.queryByRole('form', { name: 'Add copies' })).toBeNull();
  });
});
