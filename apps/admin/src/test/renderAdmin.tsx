import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter } from 'react-router';
import { App } from '../App';
import type { SignedInAccount } from '../lib/auth/adapter';
import { defineRoute, type AdminRoute } from '../router/defineRoute';
import { buildRoutes } from '../router/routes';
import { fakeAuthAdapter } from './fakeAuthAdapter';

/**
 * Renders the whole admin app (session, query client, routes, guards) at `path`, with a fake
 * auth adapter. `restored` is who is already signed in.
 */
export function renderAdmin({
  path = '/',
  sections = testSections,
  restored = null,
}: {
  path?: string;
  sections?: readonly AdminRoute[];
  restored?: SignedInAccount | null;
} = {}) {
  const adapter = fakeAuthAdapter({ restored });
  const router = createMemoryRouter(buildRoutes(sections), { initialEntries: [path] });
  const view = render(<App router={router} adapter={adapter} />);
  return { ...view, router, adapter, pathname: () => router.state.location.pathname };
}

/** Fills in and submits the login form. */
export async function signInWith(email: string, password = 'secret') {
  fireEvent.change(await screen.findByLabelText('Email'), { target: { value: email } });
  fireEvent.change(screen.getByLabelText('Password'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));
}

function page(text: string) {
  return function TestPage() {
    return <p>{text}</p>;
  };
}

/** A small set of sections for shell tests; the real ones are tested in routes/__tests__. */
export const testSections: AdminRoute[] = [
  defineRoute({
    path: 'dashboard',
    title: 'Dashboard',
    roles: ['SUPER_ADMIN', 'STAFF'],
    nav: { group: 'overview', order: 10 },
    Component: page('Dashboard page'),
  }),
  defineRoute({
    path: 'inventory',
    title: 'Inventory',
    roles: ['SUPER_ADMIN', 'STAFF'],
    nav: { group: 'catalogue', order: 10 },
    Component: page('Inventory page'),
    children: [
      { path: 'import', title: 'Import titles', Component: page('Import page') },
      {
        path: 'archive',
        title: 'Archive',
        roles: ['SUPER_ADMIN'],
        Component: page('Archive page'),
      },
    ],
  }),
  defineRoute({
    path: 'payments',
    title: 'Payments',
    roles: ['SUPER_ADMIN'],
    nav: { group: 'business', order: 10 },
    Component: page('Payments page'),
  }),
];
