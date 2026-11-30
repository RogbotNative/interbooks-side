import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';

export default defineRoute({
  path: 'replenishment',
  title: 'Replenishment',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'operations', order: 20 },
  Component: placeholder({
    card: 'BKZ-28',
    summary:
      'The replenishment queue: pickup slot, current batch and whether the next list is ready, with a swap-task action.',
  }),
});
