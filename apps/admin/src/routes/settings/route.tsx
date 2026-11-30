import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';

export default defineRoute({
  path: 'settings',
  title: 'Settings',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'admin', order: 20 },
  Component: placeholder({
    summary: 'Support contacts, pickup slots and delivery failure reasons.',
  }),
});
