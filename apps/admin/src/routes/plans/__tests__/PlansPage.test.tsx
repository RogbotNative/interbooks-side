import { configure, screen, within } from '@testing-library/react';
import { HttpResponse } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import { adminRoutes } from '../../../router/registry';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';
import { server } from '../../../test/server';
import { apiError, id, plan, recordCalls } from '../../subscribers/__tests__/fixtures';

// The full parallel run is slow on Windows: these screens load from the mock API, so give them
// up to 5 s to appear and each test 20 s in all (as the batches tests do).
configure({ asyncUtilTimeout: 5000 });
vi.setConfig({ testTimeout: 20_000 });

const LIST = '/v1/admin/plans';

function servePlans(items = [plan()]) {
  const recorded = recordCalls('get', LIST, () => HttpResponse.json({ items }));
  server.use(recorded.handler);
  return recorded.calls;
}

function open(path = '/plans', account = superAdmin) {
  return renderAdmin({ sections: adminRoutes, restored: account, path });
}

describe('plan list (BKZ-21)', () => {
  it('shows each plan with its fee and deposit in rupees, from paise', async () => {
    servePlans([
      plan(),
      plan({
        id: id(102),
        name: 'Collector',
        booksPerBatch: 10,
        monthlyFeePaise: 349950,
        depositPaise: 500000,
        active: false,
        activeSubscriberCount: 3,
      }),
    ]);
    open();

    const table = await screen.findByRole('table', { name: 'All plans' });
    const [, reader, collector] = within(table).getAllByRole('row');
    expect(reader).toHaveTextContent('Reader');
    expect(reader).toHaveTextContent('₹1,499.00');
    expect(reader).toHaveTextContent('No deposit');
    expect(reader).toHaveTextContent('On sale');
    expect(collector).toHaveTextContent('₹3,499.50');
    expect(collector).toHaveTextContent('₹5,000.00');
    expect(collector).toHaveTextContent('Not on sale');
    expect(within(table).getByRole('link', { name: 'Edit Collector' })).toHaveAttribute(
      'href',
      `/plans/${id(102)}`,
    );
  });

  it('links to a new plan', async () => {
    servePlans();
    open();

    expect(await screen.findByRole('link', { name: 'New plan' })).toHaveAttribute(
      'href',
      '/plans/new',
    );
  });

  it('says it is loading, then shows the plans', async () => {
    servePlans();
    open();

    expect(await screen.findByText('Loading plans…')).toBeInTheDocument();
    expect(await screen.findByRole('table', { name: 'All plans' })).toBeInTheDocument();
  });

  it('says so when there are no plans', async () => {
    servePlans([]);
    open();

    expect(
      await screen.findByText('No plans yet. Create the first one with New plan.'),
    ).toBeInTheDocument();
  });

  it('says so when the plans could not load', async () => {
    server.use(recordCalls('get', LIST, () => apiError(404, 'NOT_FOUND')).handler);
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load plans');
  });

  it('says so when the API refuses the role', async () => {
    server.use(recordCalls('get', LIST, () => apiError(403, 'FORBIDDEN')).handler);
    open();

    expect(await screen.findByRole('alert')).toHaveTextContent('You don’t have access to plans');
  });
});

describe('Staff never reaches plans (PRODUCT.md §2)', () => {
  it.each(['/plans', '/plans/new', `/plans/${id(101)}`])(
    'shows Staff the 403 page at %s and never asks for plans',
    async (path) => {
      const calls = servePlans();
      server.use(recordCalls('get', `${LIST}/${id(101)}`, () => HttpResponse.json(plan())).handler);
      open(path, staff);

      expect(
        await screen.findByRole('heading', { name: "You don't have access to this page" }),
      ).toBeInTheDocument();
      expect(screen.queryByRole('form')).toBeNull();
      expect(screen.queryByLabelText('Monthly fee in rupees')).toBeNull();
      expect(screen.queryByRole('link', { name: 'New plan' })).toBeNull();
      expect(calls).toHaveLength(0);
    },
  );
});
