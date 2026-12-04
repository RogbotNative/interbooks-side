import type {
  BatchStatus,
  BucketListStatus,
  SubscriberStatus,
  SubscriptionStatus,
} from '@bookz/schemas';
import type { StatusTone } from '@bookz/ui';

/** Which design status tone each domain status shows in (packages/ui README). */

/** Subscriber account (PRODUCT.md §4.4). */
export const subscriberTones: Record<SubscriberStatus, StatusTone> = {
  PENDING_APPROVAL: 'pending',
  APPROVED: 'success',
  SUSPENDED: 'danger',
  REJECTED: 'danger',
  DELETION_REQUESTED: 'neutral',
  DELETED: 'neutral',
};

/** Subscription (PRODUCT.md §4.3). */
export const subscriptionTones: Record<SubscriptionStatus, StatusTone> = {
  CREATED: 'pending',
  ACTIVE: 'success',
  PAST_DUE: 'danger',
  HALTED: 'danger',
  CANCEL_SCHEDULED: 'pending',
  CANCELLED: 'neutral',
  EXPIRED: 'neutral',
};

/** Batch (PRODUCT.md §4.2). */
export const batchTones: Record<BatchStatus, StatusTone> = {
  CONFIRMED: 'pending',
  DISPATCHED: 'info',
  DELIVERED: 'info',
  PICKUP_SCHEDULED: 'pending',
  RETURNED: 'neutral',
  CLOSED: 'neutral',
  CANCELLED: 'neutral',
};

/** Bucket list (PRODUCT.md §4.5). */
export const bucketListTones: Record<BucketListStatus, StatusTone> = {
  EDITABLE: 'neutral',
  SUBMITTED: 'info',
  RETURNED_TO_SUBSCRIBER: 'pending',
};
