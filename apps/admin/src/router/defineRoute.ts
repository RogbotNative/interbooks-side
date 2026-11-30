import type { ComponentType } from 'react';
import type { AdminRole } from '../lib/auth/roles';

/** Sidebar groups, in the order they appear. */
export const NAV_GROUPS = [
  'overview',
  'catalogue',
  'members',
  'operations',
  'business',
  'admin',
] as const;

export type NavGroup = (typeof NAV_GROUPS)[number];

export const navGroupLabels: Record<NavGroup, string> = {
  overview: 'Overview',
  catalogue: 'Catalogue',
  members: 'Members',
  operations: 'Operations',
  business: 'Business',
  admin: 'Admin',
};

/** A page inside a section, such as /inventory/import. It has no sidebar entry of its own. */
export interface AdminSubRoute {
  /** Relative to the section: `import` becomes /inventory/import. Params like `:id` are allowed. */
  path: string;
  /** Shown in the header and the browser tab. */
  title: string;
  /** Leave out to use the section's roles. May only narrow them, never widen. */
  roles?: readonly AdminRole[];
  Component: ComponentType;
}

/** One admin section: a folder under src/routes with a route.tsx that default-exports this. */
export interface AdminRoute {
  /** The URL segment. Must equal the folder name: routes/inventory → `inventory`. */
  path: string;
  /** Shown in the header and the browser tab. */
  title: string;
  /** Who may open it. Required: a missing or empty list stops the app at start-up. */
  roles: readonly AdminRole[];
  /** Where it sits in the sidebar. `label` defaults to the title. */
  nav: { group: NavGroup; order: number; label?: string };
  /** The section's main page, at /<path>. */
  Component: ComponentType;
  children?: readonly AdminSubRoute[];
}

/**
 * Declares an admin section. Use it as the default export of src/routes/<folder>/route.tsx;
 * see src/routes/README.md.
 */
export function defineRoute(route: AdminRoute): AdminRoute {
  return route;
}
