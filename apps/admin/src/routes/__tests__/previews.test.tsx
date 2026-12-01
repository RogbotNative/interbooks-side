import { screen, within } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { adminRoutes } from '../../router/registry';
import { staff, superAdmin } from '../../test/fakeAuthAdapter';
import { renderAdmin } from '../../test/renderAdmin';
import { server } from '../../test/server';

/** BKZ-56: each section with a preview, and the table it shows from the demo mocks. */
const previewTables: [path: string, caption: string][] = [
  ['inventory', 'Titles'],
  ['subscribers', 'Subscribers'],
  ['plans', 'Plans'],
  ['batches', 'Bucket lists'],
  ['batches', 'Batches'],
  ['replenishment', 'Replenishment requests'],
  ['inspection', 'Returned batches waiting for inspection'],
  ['deliveries', 'Delivery tasks'],
  ['payments', 'Payments'],
  ['announcements', 'Announcements'],
  ['staff', 'Admin accounts'],
  ['settings', 'Pickup and delivery slots'],
  ['settings', 'Delivery failure reasons'],
  ['audit', 'Audit log'],
];

const dashboard = {
  activeSubscribers: 24,
  pendingApprovals: 6,
  bucketListsAwaitingAllocation: 10,
  booksOut: 68,
  booksAvailable: 69,
  pendingReplenishments: 4,
  deliveriesToday: 7,
  awaitingInspection: 8,
  failedPaymentsThisMonth: 3,
  revenueThisMonthPaise: 123400,
  asOf: '2026-12-01T05:30:00.000Z',
};

async function previewSection() {
  return within(await screen.findByRole('region', { name: 'Preview' }));
}

describe('section previews (BKZ-56)', () => {
  it.each(previewTables)('shows /%s demo data in the "%s" table', async (path, caption) => {
    renderAdmin({ sections: adminRoutes, restored: superAdmin, path: `/${path}` });

    const table = await (
      await previewSection()
    ).findByRole('table', {
      // The caption may end with "Showing the first 25".
      name: new RegExp(`^${caption}`),
    });
    const [, body] = within(table).getAllByRole('rowgroup');
    expect(within(body!).getAllByRole('row').length).toBeGreaterThan(0);
    // Read-only: no buttons, links or inputs; those belong to the section's own card.
    const region = screen.getByRole('region', { name: 'Preview' });
    for (const role of ['button', 'link', 'textbox', 'combobox', 'checkbox']) {
      expect(within(region).queryByRole(role)).toBeNull();
    }
    // The placeholder stays above it: the preview never replaces the card's page.
    expect(screen.getByRole('heading', { name: 'This page is being built' })).toBeInTheDocument();
  });

  it('shows the dashboard counts as tiles', async () => {
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/dashboard' });

    const tiles = await (await previewSection()).findByRole('list', { name: 'Dashboard counts' });
    expect(within(tiles).getByText('Active subscribers')).toBeInTheDocument();
  });

  it('shows the live ad banner', async () => {
    renderAdmin({ sections: adminRoutes, restored: superAdmin, path: '/ads' });

    expect(await (await previewSection()).findByRole('img')).toBeInTheDocument();
  });

  it('says when no ad banner is set', async () => {
    server.use(http.get('*/v1/admin/ad-banner', () => HttpResponse.json({ banner: null })));
    renderAdmin({ sections: adminRoutes, restored: superAdmin, path: '/ads' });

    expect(await screen.findByText('No ad banner yet.')).toBeInTheDocument();
    expect(screen.queryByRole('img')).toBeNull();
  });

  it('leaves Exports as a plain placeholder: there is nothing to list', async () => {
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/exports' });

    expect(await screen.findByText('Coming in BKZ-38')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull();
  });

  it('says it is loading, then shows the data', async () => {
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/subscribers' });

    expect(await screen.findByText('Loading subscribers…')).toBeInTheDocument();
    expect(await screen.findByRole('table', { name: /Subscribers/ })).toBeInTheDocument();
  });

  // A 4xx answer, because the admin retries 5xx and network errors three times first.
  it('says so when the data could not load', async () => {
    server.use(
      http.get('*/v1/admin/subscribers', () =>
        HttpResponse.json(
          { code: 'NOT_FOUND', message: 'Not found', requestId: 'r-1' },
          { status: 404 },
        ),
      ),
    );
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/subscribers' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load subscribers');
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('says so when there is nothing to show', async () => {
    server.use(
      http.get('*/v1/admin/subscribers', () => HttpResponse.json({ items: [], nextCursor: null })),
    );
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/subscribers' });

    expect(await screen.findByText('No subscribers yet.')).toBeInTheDocument();
    expect(screen.queryByRole('table')).toBeNull();
  });
});

describe('Staff never sees money in a preview (PRODUCT.md §2)', () => {
  it('hides revenue and failed payments from Staff, even when the API sends them', async () => {
    server.use(http.get('*/v1/admin/dashboard', () => HttpResponse.json(dashboard)));
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/dashboard' });

    const tiles = await (await previewSection()).findByRole('list', { name: 'Dashboard counts' });
    expect(within(tiles).getByText('Active subscribers')).toBeInTheDocument();
    expect(within(tiles).queryByText('Revenue this month')).toBeNull();
    expect(within(tiles).queryByText('Failed payments this month')).toBeNull();
    expect(screen.queryByText('₹1,234.00')).toBeNull();
  });

  it('shows a Super Admin the revenue and failed payments', async () => {
    server.use(http.get('*/v1/admin/dashboard', () => HttpResponse.json(dashboard)));
    renderAdmin({ sections: adminRoutes, restored: superAdmin, path: '/dashboard' });

    const tiles = await (await previewSection()).findByRole('list', { name: 'Dashboard counts' });
    expect(within(tiles).getByText('Revenue this month')).toBeInTheDocument();
    expect(within(tiles).getByText('₹1,234.00')).toBeInTheDocument();
    expect(within(tiles).getByText('Failed payments this month')).toBeInTheDocument();
  });

  it('never shows an audit entry’s before and after, which can hold payment amounts', async () => {
    server.use(
      http.get('*/v1/admin/audit-log', () =>
        HttpResponse.json({
          items: [
            {
              id: '3f2a9c1e-8b7d-4e6f-a5c4-000000000001',
              at: '2026-12-01T05:30:00.000Z',
              actor: {
                id: '3f2a9c1e-8b7d-4e6f-a5c4-000000000002',
                name: 'Ananya',
                role: 'SUPER_ADMIN',
              },
              action: 'payment.refund_recorded',
              entityType: 'PAYMENT',
              entityId: '3f2a9c1e-8b7d-4e6f-a5c4-000000000003',
              summary: 'Refund recorded',
              before: { refundedPaise: 0, secretNote: 'before-value' },
              after: { refundedPaise: 349900, secretNote: 'after-value' },
              ip: null,
            },
          ],
          nextCursor: null,
        }),
      ),
    );
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/audit' });

    const table = await (await previewSection()).findByRole('table', { name: /^Audit log/ });
    expect(within(table).getByText('Refund recorded')).toBeInTheDocument();
    expect(table).not.toHaveTextContent(/349900|3,499|before-value|after-value/);
  });
});
