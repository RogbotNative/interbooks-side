import { defineRoute } from '../../router/defineRoute';
import { CategoriesPage } from './CategoriesPage';
import { CopiesPage } from './CopiesPage';
import { NewTitlePage } from './NewTitlePage';
import { TitlePage } from './TitlePage';
import { TitlesPage } from './TitlesPage';

/**
 * Inventory (BKZ-15): titles, copies, categories and tags. Every catalogue endpoint is open to
 * Super Admin and Staff alike (PRODUCT.md §2), so the pages inherit both roles. CSV import is
 * BKZ-16's `import` child. Titles live under `titles/` so no section word is ever read as an id.
 */
export default defineRoute({
  path: 'inventory',
  title: 'Inventory',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'catalogue', order: 10 },
  Component: TitlesPage,
  children: [
    { path: 'titles/new', title: 'Add a title', Component: NewTitlePage },
    { path: 'titles/:titleId', title: 'Title details', Component: TitlePage },
    { path: 'copies', title: 'Copies', Component: CopiesPage },
    { path: 'categories', title: 'Categories and tags', Component: CategoriesPage },
  ],
});
