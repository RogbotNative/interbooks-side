import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { DeliveriesPreview } from './Preview';

export default defineRoute({
  path: 'deliveries',
  title: 'Deliveries',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'operations', order: 40 },
  Component: placeholder({
    preview: DeliveriesPreview,
    card: 'BKZ-30',
    summary:
      'Delivery agents, the assignment board by date and agent, proofs and failed-task rescheduling.',
  }),
});
