import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { SubscribersPreview } from './Preview';

export default defineRoute({
  path: 'subscribers',
  title: 'Subscribers',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'members', order: 10 },
  Component: placeholder({
    preview: SubscribersPreview,
    card: 'BKZ-21',
    summary:
      'The approval queue and each subscriber’s profile, address, plan, subscription, bucket list and batches. Approving, rejecting and suspending stay with Super Admins.',
  }),
});
