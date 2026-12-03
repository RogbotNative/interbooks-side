import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin } from '../../../test/renderAdmin';

async function sidebarLinks() {
  const nav = await screen.findByRole('navigation', { name: 'Admin sections' });
  return within(nav)
    .getAllByRole('link')
    .map((link) => link.textContent);
}

describe('Sidebar', () => {
  it('shows the app name above the sections (DECISION-17)', async () => {
    renderAdmin({ path: '/dashboard', restored: staff });

    await sidebarLinks();
    expect(screen.getByText('InterBooks Café')).toBeInTheDocument();
    expect(screen.queryByText(/Bookz/)).not.toBeInTheDocument();
  });

  it('shows a Super Admin every section, in groups', async () => {
    renderAdmin({ path: '/dashboard', restored: superAdmin });

    expect(await sidebarLinks()).toEqual(['Dashboard', 'Inventory', 'Payments']);
    const nav = screen.getByRole('navigation', { name: 'Admin sections' });
    expect(within(nav).getByRole('heading', { name: 'Business' })).toBeInTheDocument();
  });

  it('never shows Staff a Super-Admin-only section, or its empty group', async () => {
    renderAdmin({ path: '/dashboard', restored: staff });

    expect(await sidebarLinks()).toEqual(['Dashboard', 'Inventory']);
    const nav = screen.getByRole('navigation', { name: 'Admin sections' });
    expect(within(nav).queryByRole('link', { name: 'Payments' })).not.toBeInTheDocument();
    expect(within(nav).queryByRole('heading', { name: 'Business' })).not.toBeInTheDocument();
  });

  it('marks the current section', async () => {
    renderAdmin({ path: '/inventory', restored: staff });

    const nav = await screen.findByRole('navigation', { name: 'Admin sections' });
    expect(within(nav).getByRole('link', { name: 'Inventory' })).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(within(nav).getByRole('link', { name: 'Dashboard' })).not.toHaveAttribute(
      'aria-current',
    );
  });

  it('shows whether the API is reachable', async () => {
    renderAdmin({ path: '/dashboard', restored: staff });

    expect(await screen.findByText(/^API: ok/)).toBeInTheDocument();
  });
});
