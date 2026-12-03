import { demoStore, resetDemoStore } from '@bookz/api-client/mocks';
import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it } from 'vitest';
import type { SignedInAccount } from '../../../lib/auth/adapter';
import { agent, staff, subscriber, superAdmin } from '../../../test/fakeAuthAdapter';
import inventory from '../route';
import { renderInventory } from './helpers';

beforeEach(() => {
  resetDemoStore();
});

/**
 * Every catalogue endpoint is open to Super Admin and Staff alike (PRODUCT.md §2 gives Staff
 * "Inventory"), so inventory has no Super-Admin-only action: both roles get every page and every
 * action, and only the API's own 403 can take one away (see each page's "refuses the role" tests).
 */
describe('who may open inventory', () => {
  it('is Super Admin and Staff', () => {
    expect(inventory.roles).toEqual(['SUPER_ADMIN', 'STAFF']);
  });

  it('has no page that narrows or widens that', () => {
    expect(inventory.children?.map((page) => page.roles)).toEqual(
      inventory.children?.map(() => undefined),
    );
  });

  it('keeps titles under titles/, so another page’s name is never read as a title id', () => {
    const paths = inventory.children?.map((page) => page.path) ?? [];
    expect(paths.filter((path) => path.includes(':'))).toEqual(['titles/:titleId']);
  });
});

const monsoonId = () => demoStore().titles.find((title) => title.name === 'Monsoon Palaces')!.id;

/** Each page, and the actions both roles must see on it. */
const pages: [string, () => string, () => Promise<void>][] = [
  [
    'the titles list',
    () => '/inventory',
    async () => {
      expect(await screen.findByRole('table', { name: 'Titles' })).toBeInTheDocument();
      expect(screen.getByRole('link', { name: 'Add a title' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Next page' })).toBeInTheDocument();
    },
  ],
  [
    'add a title',
    () => '/inventory/titles/new',
    async () => {
      expect(await screen.findByRole('button', { name: 'Add title' })).toBeInTheDocument();
    },
  ],
  [
    'a title',
    () => `/inventory/titles/${monsoonId()}`,
    async () => {
      expect(await screen.findByRole('button', { name: 'Save changes' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Archive title' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Add copies' })).toBeInTheDocument();
    },
  ],
  [
    'the copies list',
    () => '/inventory/copies',
    async () => {
      expect(await screen.findByRole('table', { name: 'Copies' })).toBeInTheDocument();
      expect(screen.getByRole('searchbox', { name: 'Search copies' })).toBeInTheDocument();
    },
  ],
  [
    'categories and tags',
    () => '/inventory/categories',
    async () => {
      expect(await screen.findByRole('table', { name: 'All categories' })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Add category' })).toBeInTheDocument();
      expect(screen.getAllByRole('button', { name: /^Rename category / }).length).toBeGreaterThan(
        0,
      );
      expect(screen.getByRole('button', { name: 'Add tag' })).toBeInTheDocument();
      expect(await screen.findAllByRole('button', { name: /^Delete tag / })).not.toHaveLength(0);
    },
  ],
];

describe.each<[string, SignedInAccount]>([
  ['a Super Admin', superAdmin],
  ['a Staff member', staff],
])('%s', (_who, account) => {
  it.each(pages)('opens %s with every action', async (_page, path, expectActions) => {
    renderInventory(path(), account);

    // A slow first render also loads the page's modules.
    expect(
      await screen.findByRole('navigation', { name: 'Inventory' }, { timeout: 5000 }),
    ).toBeInTheDocument();
    await expectActions();
    expect(screen.queryByRole('region', { name: 'Preview' })).toBeNull();
    expect(screen.queryByText(/permission/i)).toBeNull();
  });
});

describe.each<[string, SignedInAccount]>([
  ['a delivery agent', agent],
  ['a subscriber', subscriber],
])('%s', (_who, account) => {
  it.each(pages)('is sent to sign in instead of seeing %s', async (_page, path) => {
    const { pathname } = renderInventory(path(), account);

    await waitFor(() => expect(pathname()).toBe('/login'));
    expect(screen.queryByRole('navigation', { name: 'Inventory' })).toBeNull();
  });
});
