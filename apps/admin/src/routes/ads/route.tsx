import { placeholder } from '../../components/shell/placeholder';
import { defineRoute } from '../../router/defineRoute';
import { AdBannerPreview } from './Preview';

export default defineRoute({
  path: 'ads',
  title: 'Ad banner',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'business', order: 30 },
  Component: placeholder({
    preview: AdBannerPreview,
    card: 'BKZ-36',
    summary: 'The client’s own promotion in the Customer app’s home slot.',
  }),
});
