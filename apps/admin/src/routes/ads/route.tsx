import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';

export default defineRoute({
  path: 'ads',
  title: 'Ad banner',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'business', order: 30 },
  Component: placeholder({
    card: 'BKZ-36',
    summary: 'The client’s own promotion in the Customer app’s home slot.',
  }),
});
