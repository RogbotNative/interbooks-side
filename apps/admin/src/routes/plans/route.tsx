import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { PlansPreview } from './Preview';

export default defineRoute({
  path: 'plans',
  title: 'Plans',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'members', order: 20 },
  Component: placeholder({
    preview: PlansPreview,
    card: 'BKZ-21',
    summary: 'Subscription plans: books per batch, monthly fee and deposit.',
  }),
});
