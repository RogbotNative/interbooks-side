import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';

export default defineRoute({
  path: 'inspection',
  title: 'Return inspection',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'operations', order: 30, label: 'Returns' },
  Component: placeholder({
    card: 'BKZ-28',
    summary: 'Check every returned copy as good, damaged or missing, with a note.',
  }),
});
