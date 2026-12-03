import { defineRoute } from '../../router/defineRoute';
import { AllocatePage } from './AllocatePage';
import { QueuePage } from './QueuePage';

/**
 * Bucket lists & batches (BKZ-27): the allocation queue, allocation, and batches.
 * Super Admin and Staff both allocate (PRODUCT.md §2); the API enforces the same roles.
 */
export default defineRoute({
  path: 'batches',
  title: 'Bucket lists & batches',
  roles: ['SUPER_ADMIN', 'STAFF'],
  nav: { group: 'operations', order: 10 },
  Component: QueuePage,
  children: [
    { path: 'allocate/:bucketListId', title: 'Allocate a batch', Component: AllocatePage },
  ],
});
