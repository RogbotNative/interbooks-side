import { describe, expect, it } from 'vitest';
import { defineRoute, type AdminRoute } from '../defineRoute';
import { navFor } from '../nav';
import { buildRegistry, RouteConfigError, type RouteModule } from '../registry';

const Page = () => null;

/** A route file as import.meta.glob would find it in src/routes/<folder>/route.tsx. */
function routeFile(folder: string, route: Partial<AdminRoute> | Record<string, unknown> = {}) {
  return {
    [`../routes/${folder}/route.tsx`]: {
      default: {
        path: folder,
        title: folder,
        roles: ['SUPER_ADMIN', 'STAFF'],
        nav: { group: 'operations', order: 10 },
        Component: Page,
        ...route,
      },
    },
  } satisfies Record<string, RouteModule>;
}

function labels(nav: ReturnType<typeof navFor>) {
  return nav.flatMap((group) => group.items.map((item) => item.label));
}

describe('buildRegistry: adding a route folder', () => {
  it('adds the section to the navigation for the roles it names, and only those', () => {
    const routes = buildRegistry({
      ...routeFile('inventory', { title: 'Inventory', roles: ['SUPER_ADMIN', 'STAFF'] }),
      ...routeFile('reports', { title: 'Reports', roles: ['SUPER_ADMIN'] }),
    });

    expect(labels(navFor('SUPER_ADMIN', routes))).toEqual(['Inventory', 'Reports']);
    expect(labels(navFor('STAFF', routes))).toEqual(['Inventory']);
  });

  it('shows nothing to someone without a role', () => {
    const routes = buildRegistry(routeFile('inventory'));

    expect(navFor(null, routes)).toEqual([]);
    expect(navFor(undefined, routes)).toEqual([]);
  });

  it('sorts by sidebar group, then order, and hides empty groups', () => {
    const routes = buildRegistry({
      ...routeFile('settings', { roles: ['SUPER_ADMIN'], nav: { group: 'admin', order: 10 } }),
      ...routeFile('batches', { nav: { group: 'operations', order: 20 } }),
      ...routeFile('deliveries', { nav: { group: 'operations', order: 10 } }),
      ...routeFile('dashboard', { nav: { group: 'overview', order: 10 } }),
    });

    expect(routes.map((route) => route.path)).toEqual([
      'dashboard',
      'deliveries',
      'batches',
      'settings',
    ]);
    expect(navFor('STAFF', routes).map((group) => group.label)).toEqual(['Overview', 'Operations']);
  });

  it('uses nav.label in the sidebar when given', () => {
    const routes = buildRegistry(
      routeFile('inspection', {
        title: 'Return inspection',
        nav: { group: 'operations', order: 1, label: 'Returns' },
      }),
    );

    expect(navFor('STAFF', routes)[0]?.items).toEqual([{ path: '/inspection', label: 'Returns' }]);
  });

  it('accepts sub-pages that narrow the roles', () => {
    expect(() =>
      buildRegistry(
        routeFile('inventory', {
          children: [
            { path: 'import', title: 'Import', roles: ['SUPER_ADMIN'], Component: Page },
            { path: ':titleId/edit', title: 'Edit title', Component: Page },
          ],
        }),
      ),
    ).not.toThrow();
  });

  it('works with defineRoute', () => {
    const route = defineRoute({
      path: 'plans',
      title: 'Plans',
      roles: ['SUPER_ADMIN'],
      nav: { group: 'members', order: 20 },
      Component: Page,
    });

    expect(buildRegistry({ '../routes/plans/route.tsx': { default: route } })).toEqual([route]);
  });
});

describe('buildRegistry: mistakes stop the app (deny by default)', () => {
  it.each([
    ['no roles', { roles: undefined }, /at least one role/],
    ['an empty role list', { roles: [] }, /at least one role/],
    ['a non-admin role', { roles: ['AGENT'] }, /"AGENT" isn't an admin role/],
    ['a subscriber role', { roles: ['STAFF', 'SUBSCRIBER'] }, /"SUBSCRIBER" isn't an admin role/],
    ['a misspelt role', { roles: ['super_admin'] }, /isn't an admin role/],
    ['a role listed twice', { roles: ['STAFF', 'STAFF'] }, /twice/],
    ['a path unlike its folder', { path: 'stock' }, /must match its folder name "inventory"/],
    ['an upper-case path', { path: 'Inventory' }, /lower-case/],
    ['no title', { title: '  ' }, /title is required/],
    ['an unknown nav group', { nav: { group: 'misc', order: 1 } }, /nav.group must be one of/],
    ['a nav order that is not a number', { nav: { group: 'overview', order: '1' } }, /nav.order/],
    ['no component', { Component: undefined }, /Component must be a React component/],
  ])('rejects %s', (_case, override, message) => {
    expect(() => buildRegistry(routeFile('inventory', override))).toThrow(message);
  });

  it('names the file that is wrong', () => {
    expect(() => buildRegistry(routeFile('inventory', { roles: [] }))).toThrow(
      new RegExp('routes/inventory/route\\.tsx'),
    );
  });

  it('rejects a route file without a default export', () => {
    expect(() => buildRegistry({ '../routes/inventory/route.tsx': {} })).toThrow(RouteConfigError);
  });

  it('rejects a section that takes the login path', () => {
    expect(() => buildRegistry(routeFile('login'))).toThrow(/used by the shell/);
  });

  it('rejects two sections with the same path', () => {
    const [inventory] = Object.values(routeFile('inventory'));

    expect(() =>
      buildRegistry({
        '../routes/inventory/route.tsx': inventory ?? {},
        '../other/routes/inventory/route.tsx': inventory ?? {},
      }),
    ).toThrow(/Two sections use the path "inventory"/);
  });

  it('rejects a sub-page that lets in a role the section does not', () => {
    expect(() =>
      buildRegistry(
        routeFile('plans', {
          roles: ['SUPER_ADMIN'],
          children: [{ path: 'history', title: 'History', roles: ['STAFF'], Component: Page }],
        }),
      ),
    ).toThrow(/STAFF can't open the section/);
  });

  it.each([
    ['an empty role list', { roles: [] }, /at least one role/],
    ['a bad path', { path: '../payments' }, /path must be like/],
    ['no title', { title: '' }, /title is required/],
    ['no component', { Component: null }, /Component must be a React component/],
  ])('rejects a sub-page with %s', (_case, override, message) => {
    expect(() =>
      buildRegistry(
        routeFile('inventory', {
          children: [{ path: 'import', title: 'Import', Component: Page, ...override }],
        }),
      ),
    ).toThrow(message);
  });
});
