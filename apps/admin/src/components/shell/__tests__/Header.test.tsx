import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { staff, superAdmin } from '../../../test/fakeAuthAdapter';
import { renderAdmin, signInWith } from '../../../test/renderAdmin';

afterEach(() => {
  vi.unstubAllEnvs();
});

describe('Header', () => {
  describe('"Mock data" badge', () => {
    it('shows beside the page title in mock mode', async () => {
      vi.stubEnv('DEV', true);
      vi.stubEnv('VITE_USE_MOCKS', 'true');
      renderAdmin({ path: '/inventory', restored: staff });

      const header = await screen.findByRole('banner');
      expect(within(header).getByText('Mock data')).toHaveClass('bg-amber-soft', 'text-ink');
    });

    it('stays hidden when mock mode is off', async () => {
      vi.stubEnv('DEV', true);
      vi.stubEnv('VITE_USE_MOCKS', undefined);
      renderAdmin({ path: '/inventory', restored: staff });

      const header = await screen.findByRole('banner');
      expect(within(header).getByText(staff.name)).toBeInTheDocument();
      expect(within(header).queryByText('Mock data')).not.toBeInTheDocument();
    });

    it('never shows in a production build, even with the flag', async () => {
      vi.stubEnv('DEV', false);
      vi.stubEnv('VITE_USE_MOCKS', 'true');
      renderAdmin({ path: '/inventory', restored: staff });

      const header = await screen.findByRole('banner');
      expect(within(header).getByText(staff.name)).toBeInTheDocument();
      expect(within(header).queryByText('Mock data')).not.toBeInTheDocument();
    });
  });

  it('shows the page title, who is signed in and their role', async () => {
    renderAdmin({ path: '/inventory', restored: superAdmin });

    const header = await screen.findByRole('banner');
    expect(
      within(header).getByRole('heading', { level: 1, name: 'Inventory' }),
    ).toBeInTheDocument();
    expect(within(header).getByText(superAdmin.name)).toBeInTheDocument();
    expect(within(header).getByText('Super Admin')).toBeInTheDocument();
  });

  it('titles sub-pages and the browser tab', async () => {
    renderAdmin({ path: '/inventory/import', restored: staff });

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Import titles' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Staff')).toBeInTheDocument();
    await waitFor(() => expect(document.title).toBe('Import titles · InterBooks Café Admin'));
  });

  it('signs out, and protected pages then need a new sign-in', async () => {
    const { adapter, router, pathname } = renderAdmin({ path: '/inventory', restored: staff });

    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));

    expect(await screen.findByText("You've signed out.")).toBeInTheDocument();
    expect(pathname()).toBe('/login');
    expect(adapter.signOut).toHaveBeenCalled();

    await act(() => router.navigate('/inventory'));

    await waitFor(() => expect(pathname()).toBe('/login'));
    expect(screen.getByRole('heading', { name: 'Sign in' })).toBeInTheDocument();
    expect(screen.queryByText('Inventory page')).not.toBeInTheDocument();
  });

  it('starts fresh after a deliberate sign-out instead of returning to the last page', async () => {
    const { pathname } = renderAdmin({ path: '/inventory', restored: staff });

    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    await signInWith(superAdmin.email);

    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    expect(pathname()).toBe('/dashboard');
  });
});
