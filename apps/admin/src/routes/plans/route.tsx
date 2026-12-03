import { defineRoute } from '../../router/defineRoute';
import { EditPlanPage, NewPlanPage } from './PlanFormPage';
import { PlansPage } from './PlansPage';

export default defineRoute({
  path: 'plans',
  title: 'Plans',
  roles: ['SUPER_ADMIN'],
  nav: { group: 'members', order: 20 },
  Component: PlansPage,
  children: [
    { path: 'new', title: 'New plan', Component: NewPlanPage },
    { path: ':planId', title: 'Edit plan', Component: EditPlanPage },
  ],
});
