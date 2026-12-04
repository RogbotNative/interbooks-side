import { defineRoute } from '../../router/defineRoute';
import { SubscriberDetailPage } from './SubscriberDetailPage';
import { SubscribersPage } from './SubscribersPage';

export default defineRoute({
  path: 'subscribers',
  title: 'Subscribers',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'members', order: 10 },
  Component: SubscribersPage,
  children: [{ path: ':subscriberId', title: 'Subscriber', Component: SubscriberDetailPage }],
});
