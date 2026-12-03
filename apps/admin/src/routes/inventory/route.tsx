import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { InventoryPreview } from './Preview';

export default defineRoute({
  path: 'inventory',
  title: 'Inventory',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'catalogue', order: 10 },
  Component: placeholder({
    preview: InventoryPreview,
    card: 'BKZ-15',
    summary:
      'Titles, copies, categories and tags, with search and filters. CSV import follows in BKZ-16.',
  }),
});
