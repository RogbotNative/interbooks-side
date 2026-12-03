import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { PaymentsPreview } from './Preview';

export default defineRoute({
  path: 'payments',
  title: 'Payments',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'business', order: 10 },
  Component: placeholder({
    preview: PaymentsPreview,
    summary: 'Payments with a link to refund in the payment gateway.',
  }),
});
