import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { StaffPreview } from './Preview';

export default defineRoute({
  path: 'staff',
  title: 'Staff accounts',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'admin', order: 10 },
  Component: placeholder({
    preview: StaffPreview,
    summary: 'Add and deactivate Super Admin and Staff accounts.',
  }),
});
