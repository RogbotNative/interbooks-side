import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { SettingsPreview } from './Preview';

export default defineRoute({
  path: 'settings',
  title: 'Settings',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'admin', order: 20 },
  Component: placeholder({
    preview: SettingsPreview,
    summary: 'Support contacts, pickup slots and delivery failure reasons.',
  }),
});
