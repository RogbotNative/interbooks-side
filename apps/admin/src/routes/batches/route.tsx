import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { BatchesPreview } from './Preview';

export default defineRoute({
  path: 'batches',
  title: 'Bucket lists & batches',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'operations', order: 10 },
  Component: placeholder({
    preview: BatchesPreview,
    card: 'BKZ-27',
    summary: 'Submitted bucket lists, copy allocation and batches.',
  }),
});
