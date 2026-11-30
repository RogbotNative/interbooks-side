import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';

export default defineRoute({
  path: 'payments',
  title: 'Payments',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'business', order: 10 },
  Component: placeholder({
    summary: 'Payments with a link to refund in the payment gateway.',
  }),
});
