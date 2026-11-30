import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';

export default defineRoute({
  path: 'dashboard',
  title: 'Dashboard',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'overview', order: 10 },
  Component: placeholder({
    card: 'BKZ-38',
    summary: 'Counts that link to filtered lists. Revenue is shown to Super Admins only.',
  }),
});
