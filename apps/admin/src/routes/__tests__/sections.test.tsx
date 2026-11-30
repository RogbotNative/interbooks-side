import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { staff, superAdmin } from '../../test/fakeAuthAdapter';
import { renderAdmin } from '../../test/renderAdmin';
import { adminRoutes } from '../../router/registry';

const BOTH = ['SUPER_ADMIN', 'STAFF'];
const SUPER_ADMIN_ONLY = ['SUPER_ADMIN'];

/**
 * Who may open each section (PRODUCT.md §2, decided for BKZ-14). Changing a section's roles
 * means changing this table too, on purpose.
 */
const accessTable: Record<string, string[]> = {
  dashboard: BOTH,
  inventory: BOTH,
  subscribers: BOTH,
  plans: SUPER_ADMIN_ONLY,
  batches: BOTH,
  replenishment: BOTH,
  inspection: BOTH,
  deliveries: BOTH,
  payments: SUPER_ADMIN_ONLY,
  announcements: SUPER_ADMIN_ONLY,
  ads: SUPER_ADMIN_ONLY,
  exports: BOTH,
  staff: SUPER_ADMIN_ONLY,
  settings: SUPER_ADMIN_ONLY,
  audit: BOTH,
};

const superAdminOnlyPaths = Object.keys(accessTable).filter(
  (path) => accessTable[path] === SUPER_ADMIN_ONLY,
);

async function sidebarLabels() {
  const nav = await screen.findByRole('navigation', { name: 'Admin sections' });
  return within(nav)
    .getAllByRole('link')
    .map((link) => link.textContent);
}

describe('admin sections', () => {
  it('has exactly the agreed sections, each with the agreed roles', () => {
    expect(Object.fromEntries(adminRoutes.map((route) => [route.path, [...route.roles]]))).toEqual(
      accessTable,
    );
  });

  it('never lets Staff into payments, plans, staff accounts, settings, ads or announcements', () => {
    expect(superAdminOnlyPaths.sort()).toEqual(
      ['ads', 'announcements', 'payments', 'plans', 'settings', 'staff'].sort(),
    );
  });

  it('shows Staff only their sections in the sidebar', async () => {
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/dashboard' });

    expect(await sidebarLabels()).toEqual([
      'Dashboard',
      'Inventory',
      'Subscribers',
      'Bucket lists & batches',
      'Replenishment',
      'Returns',
      'Deliveries',
      'Exports',
      'Audit log',
    ]);
  });

  it('shows a Super Admin every section in the sidebar', async () => {
    renderAdmin({ sections: adminRoutes, restored: superAdmin, path: '/dashboard' });

    expect(await sidebarLabels()).toEqual([
      'Dashboard',
      'Inventory',
      'Subscribers',
      'Plans',
      'Bucket lists & batches',
      'Replenishment',
      'Returns',
      'Deliveries',
      'Payments',
      'Announcements',
      'Ad banner',
      'Exports',
      'Staff accounts',
      'Settings',
      'Audit log',
    ]);
  });

  it.each(superAdminOnlyPaths)('shows Staff the 403 page at /%s', async (path) => {
    renderAdmin({ sections: adminRoutes, restored: staff, path: `/${path}` });

    expect(
      await screen.findByRole('heading', { name: "You don't have access to this page" }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'This page is being built' })).toBeNull();
  });

  it.each(adminRoutes.map((route) => [route.path, route.title]))(
    'opens /%s for a Super Admin',
    async (path, title) => {
      renderAdmin({ sections: adminRoutes, restored: superAdmin, path: `/${path}` });

      expect(await screen.findByRole('heading', { level: 1, name: title })).toBeInTheDocument();
      expect(screen.getByRole('heading', { name: 'This page is being built' })).toBeInTheDocument();
    },
  );

  it('names the task card on a placeholder', async () => {
    renderAdmin({ sections: adminRoutes, restored: staff, path: '/inventory' });

    expect(await screen.findByText('Coming in BKZ-15')).toBeInTheDocument();
  });

  it('says when no card builds a section yet', async () => {
    renderAdmin({ sections: adminRoutes, restored: superAdmin, path: '/settings' });

    expect(await screen.findByText('Not scheduled yet')).toBeInTheDocument();
  });
});
