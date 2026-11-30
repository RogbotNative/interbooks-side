import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';

export default defineRoute({
  path: 'exports',
  title: 'Exports',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'business', order: 40 },
  Component: placeholder({
    card: 'BKZ-38',
    summary: 'CSV exports of the current filtered lists.',
  }),
});
