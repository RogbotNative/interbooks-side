/**
 * The demo layer: consistent, stateful mock data for every admin and auth operation. It answers
 * before the generated (random) mocks, so a list row and its detail page always agree and actions
 * stick until the page reloads. Hand-written on purpose; the generated layer stays untouched.
 */
import { adminHandlers } from './handlers/admin';
import { batchHandlers } from './handlers/batches';
import { catalogueHandlers } from './handlers/catalogue';
import { deliveryHandlers } from './handlers/deliveries';
import { peopleHandlers } from './handlers/people';

export { DEMO_ROLE_HEADER, setDemoRole } from './respond';
export { buildDemoStore, demoStore, resetDemoStore } from './store';

export const demoHandlers = [
  ...peopleHandlers,
  ...catalogueHandlers,
  ...batchHandlers,
  ...deliveryHandlers,
  ...adminHandlers,
];
