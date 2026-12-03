import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { AuditPreview } from './Preview';

export default defineRoute({
  path: 'audit',
  title: 'Audit log',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'admin', order: 30 },
  Component: placeholder({
    preview: AuditPreview,
    summary: 'Who changed what and when, for inventory and payment-related admin actions.',
  }),
});
