import type { AdminRole } from '../lib/auth/roles';
import { canAccess } from '../lib/permissions';
import { NAV_GROUPS, navGroupLabels, type AdminRoute, type NavGroup } from './defineRoute';

export interface NavGroupItems {
  group: NavGroup;
  label: string;
  items: { path: string; label: string }[];
}

/** The sidebar for one role: only sections it may open, grouped, with empty groups left out. */
export function navFor(
  role: AdminRole | null | undefined,
  routes: readonly AdminRoute[],
): NavGroupItems[] {
  return NAV_GROUPS.map((group) => ({
    group,
    label: navGroupLabels[group],
    items: routes
      .filter((route) => route.nav.group === group && canAccess(role, route.roles))
      .map((route) => ({ path: `/${route.path}`, label: route.nav.label ?? route.title })),
  })).filter((group) => group.items.length > 0);
}
