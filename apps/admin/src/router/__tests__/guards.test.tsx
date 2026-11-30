import { screen, waitFor } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { describe, expect, it } from 'vitest';
import { staff, superAdmin } from '../../test/fakeAuthAdapter';
import { renderAdmin, signInWith, testSections } from '../../test/renderAdmin';
import { server } from '../../test/server';

const forbidden = () =>
  screen.findByRole('heading', { name: "You don't have access to this page" });
const loginForm = () => screen.findByRole('heading', { name: 'Sign in' });

describe('route guards: signed out', () => {
  it('sends an unauthenticated visitor to the login page', async () => {
    const { pathname } = renderAdmin({ path: '/inventory' });

    expect(await loginForm()).toBeInTheDocument();
    expect(pathname()).toBe('/login');
    expect(screen.queryByText('Inventory page')).not.toBeInTheDocument();
  });

  it('brings them back to the page they asked for after signing in', async () => {
    const { pathname } = renderAdmin({ path: '/inventory/import' });

    await signInWith(staff.email);

    expect(await screen.findByText('Import page')).toBeInTheDocument();
    expect(pathname()).toBe('/inventory/import');
  });

  it('sends an unknown path to the login page too, without saying whether it exists', async () => {
    const { pathname } = renderAdmin({ path: '/no-such-page' });

    expect(await loginForm()).toBeInTheDocument();
    expect(pathname()).toBe('/login');
  });

  it('shows "Loading…" while the earlier sign-in is checked', () => {
    renderAdmin({ path: '/inventory', restored: staff });

    expect(screen.getByRole('status')).toHaveTextContent('Loading…');
  });
});

describe('route guards: roles', () => {
  it('shows Staff the 403 page on a Super-Admin-only section, at the same URL', async () => {
    const { pathname } = renderAdmin({ path: '/payments', restored: staff });

    expect(await forbidden()).toBeInTheDocument();
    expect(screen.queryByText('Payments page')).not.toBeInTheDocument();
    expect(pathname()).toBe('/payments');
  });

  it('shows Staff the 403 page on a Super-Admin-only sub-page of a shared section', async () => {
    renderAdmin({ path: '/inventory/archive', restored: staff });

    expect(await forbidden()).toBeInTheDocument();
    expect(screen.queryByText('Archive page')).not.toBeInTheDocument();
  });

  it('lets a Super Admin open a Super-Admin-only section', async () => {
    renderAdmin({ path: '/payments', restored: superAdmin });

    expect(await screen.findByText('Payments page')).toBeInTheDocument();
  });

  it('lets Staff open a shared section and its shared sub-page', async () => {
    renderAdmin({ path: '/inventory/import', restored: staff });

    expect(await screen.findByText('Import page')).toBeInTheDocument();
  });

  it('opens the first allowed section at /', async () => {
    const { pathname } = renderAdmin({ path: '/', restored: staff });

    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    expect(pathname()).toBe('/dashboard');
  });

  it('shows 403 at / when the role may open no section at all', async () => {
    const superAdminOnly = testSections.filter((section) => section.path === 'payments');
    renderAdmin({ path: '/', restored: staff, sections: superAdminOnly });

    expect(await forbidden()).toBeInTheDocument();
  });

  it('shows the 404 page for an unknown path once signed in', async () => {
    renderAdmin({ path: '/no-such-page', restored: staff });

    expect(
      await screen.findByRole('heading', { name: "This page doesn't exist" }),
    ).toBeInTheDocument();
  });

  it('sends a signed-in user away from the login page', async () => {
    const { pathname } = renderAdmin({ path: '/login', restored: superAdmin });

    expect(await screen.findByText('Dashboard page')).toBeInTheDocument();
    expect(pathname()).toBe('/dashboard');
  });
});

describe('session expiry', () => {
  it('signs the user out on a 401 and brings them back after signing in again', async () => {
    server.use(
      http.get('*/v1/health', () =>
        HttpResponse.json({ code: 'UNAUTHORIZED', message: 'Expired' }, { status: 401 }),
      ),
    );
    const { pathname } = renderAdmin({ path: '/inventory', restored: staff });

    expect(
      await screen.findByText('Your session ended. Sign in again to carry on.'),
    ).toBeInTheDocument();
    expect(pathname()).toBe('/login');

    server.resetHandlers();
    await signInWith(staff.email);

    expect(await screen.findByText('Inventory page')).toBeInTheDocument();
    await waitFor(() => expect(pathname()).toBe('/inventory'));
  });
});
