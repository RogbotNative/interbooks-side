import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { AnnouncementsPreview } from './Preview';

export default defineRoute({
  path: 'announcements',
  title: 'Announcements',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'business', order: 20 },
  Component: placeholder({
    preview: AnnouncementsPreview,
    card: 'BKZ-35',
    summary: 'In-app announcements to subscribers and agents.',
  }),
});
