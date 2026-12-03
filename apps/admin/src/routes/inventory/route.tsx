import { defineRoute } from '../../router/defineRoute';
import { TitlesPage } from './TitlesPage';

/**
 * Inventory (BKZ-15): titles, copies, categories and tags. Every catalogue endpoint is open to
 * Super Admin and Staff alike (PRODUCT.md §2), so the pages inherit both roles. CSV import is
 * BKZ-16's `import` child.
 */
export default defineRoute({
  path: 'inventory',
  title: 'Inventory',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'catalogue', order: 10 },
  Component: TitlesPage,
});
