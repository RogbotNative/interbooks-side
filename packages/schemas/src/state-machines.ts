import { z } from 'zod';

/**
 * Every status enum and every state machine from docs/PRODUCT.md §4, as data. The API enforces
 * these (hard rule 6) and the mocks follow them, so both read the same tables. Any transition not
 * listed here must be rejected with ILLEGAL_TRANSITION.
 */

/** `from → [allowed targets]` for one state machine. */
export type TransitionTable<S extends string> = Readonly<Record<S, readonly S[]>>;

/** True only when `table` lists `to` as a target of `from`. */
export function canTransition<S extends string>(
  table: TransitionTable<S>,
  from: S,
  to: S,
): boolean {
  return table[from]?.includes(to) ?? false;
}

/* §4.1 Book copy ----------------------------------------------------------------------------- */

export const CopyStatusSchema = z
  .enum(['AVAILABLE', 'RESERVED', 'OUT_WITH_SUBSCRIBER', 'IN_INSPECTION', 'DAMAGED', 'RETIRED'])
  .meta({ id: 'CopyStatus', description: 'Book copy status (PRODUCT.md §4.1)' });
export type CopyStatus = z.infer<typeof CopyStatusSchema>;

export const COPY_TRANSITIONS: TransitionTable<CopyStatus> = {
  AVAILABLE: ['RESERVED', 'RETIRED'], // allocate; manual retire (with note)
  RESERVED: ['OUT_WITH_SUBSCRIBER', 'AVAILABLE'], // deliver; batch cancelled
  OUT_WITH_SUBSCRIBER: ['IN_INSPECTION'], // collect
  IN_INSPECTION: ['AVAILABLE', 'DAMAGED', 'RETIRED'], // good; damaged; missing
  DAMAGED: ['AVAILABLE', 'RETIRED'], // repaired (manual, with note); write-off
  RETIRED: [],
};

/**
 * The copy transitions staff may make by hand from inventory, always with a note. Every other
 * transition happens only through allocation, delivery, pickup or inspection.
 */
export const MANUAL_COPY_TRANSITIONS: TransitionTable<CopyStatus> = {
  AVAILABLE: ['RETIRED'], // manual retire
  RESERVED: [],
  OUT_WITH_SUBSCRIBER: [],
  IN_INSPECTION: [],
  DAMAGED: ['AVAILABLE', 'RETIRED'], // repaired; write-off
  RETIRED: [],
};

/** Physical condition of a copy, recorded on intake and re-graded at inspection. */
// TODO(DECISION-07): confirm the grade names with the client (they may drive damage fees).
export const CopyConditionSchema = z
  .enum(['LIKE_NEW', 'GOOD', 'FAIR'])
  .meta({ id: 'CopyCondition', description: 'Physical condition grade of a copy' });
export type CopyCondition = z.infer<typeof CopyConditionSchema>;

/* §4.2 Batch --------------------------------------------------------------------------------- */

export const BatchStatusSchema = z
  .enum([
    'CONFIRMED',
    'DISPATCHED',
    'DELIVERED',
    'PICKUP_SCHEDULED',
    'RETURNED',
    'CLOSED',
    'CANCELLED',
  ])
  .meta({ id: 'BatchStatus', description: 'Batch status (PRODUCT.md §4.2)' });
export type BatchStatus = z.infer<typeof BatchStatusSchema>;

export const BATCH_TRANSITIONS: TransitionTable<BatchStatus> = {
  CONFIRMED: ['DISPATCHED', 'CANCELLED'],
  DISPATCHED: ['DELIVERED', 'CONFIRMED'], // delivered; delivery failed (awaits rescheduling)
  DELIVERED: ['PICKUP_SCHEDULED'],
  PICKUP_SCHEDULED: ['RETURNED'],
  RETURNED: ['CLOSED'],
  CLOSED: [],
  CANCELLED: [],
};

/**
 * BR-03 as decided on 2026-11-30 so a swap can happen in one visit: a subscriber has at most ONE
 * batch going out or at home (OUTGOING) and at most ONE coming back (RETURNING) at a time. The next
 * batch can be confirmed while the old one waits for pickup or inspection, never while one is
 * still going out or at home. The database enforces both (partial unique indexes on batches).
 */
export const OUTGOING_BATCH_STATUSES: readonly BatchStatus[] = [
  'CONFIRMED',
  'DISPATCHED',
  'DELIVERED',
];

/** Coming back: pickup scheduled, or returned and waiting for inspection. */
export const RETURNING_BATCH_STATUSES: readonly BatchStatus[] = ['PICKUP_SCHEDULED', 'RETURNED'];

/** A batch is open until it is closed or cancelled: outgoing or returning. */
export const OPEN_BATCH_STATUSES: readonly BatchStatus[] = [
  ...OUTGOING_BATCH_STATUSES,
  ...RETURNING_BATCH_STATUSES,
];

/* §4.3 Subscription -------------------------------------------------------------------------- */

export const SubscriptionStatusSchema = z
  .enum(['CREATED', 'ACTIVE', 'PAST_DUE', 'HALTED', 'CANCEL_SCHEDULED', 'CANCELLED', 'EXPIRED'])
  .meta({ id: 'SubscriptionStatus', description: 'Subscription status (PRODUCT.md §4.3)' });
export type SubscriptionStatus = z.infer<typeof SubscriptionStatusSchema>;

/** Changes only in the payment webhook handler (hard rule 4), never from an app callback. */
export const SUBSCRIPTION_TRANSITIONS: TransitionTable<SubscriptionStatus> = {
  CREATED: ['ACTIVE', 'EXPIRED'],
  ACTIVE: ['PAST_DUE', 'CANCEL_SCHEDULED'],
  PAST_DUE: ['ACTIVE', 'HALTED'],
  HALTED: ['CANCELLED'],
  CANCEL_SCHEDULED: ['ACTIVE', 'CANCELLED'],
  CANCELLED: [],
  EXPIRED: [],
};

/* §4.4 Subscriber account -------------------------------------------------------------------- */

export const SubscriberStatusSchema = z
  .enum(['PENDING_APPROVAL', 'APPROVED', 'REJECTED', 'SUSPENDED', 'DELETION_REQUESTED', 'DELETED'])
  .meta({ id: 'SubscriberStatus', description: 'Subscriber account status (PRODUCT.md §4.4)' });
export type SubscriberStatus = z.infer<typeof SubscriberStatusSchema>;

export const SUBSCRIBER_TRANSITIONS: TransitionTable<SubscriberStatus> = {
  PENDING_APPROVAL: ['APPROVED', 'REJECTED', 'DELETION_REQUESTED'],
  APPROVED: ['SUSPENDED', 'DELETION_REQUESTED'],
  SUSPENDED: ['APPROVED', 'DELETION_REQUESTED'],
  REJECTED: ['DELETION_REQUESTED'],
  DELETION_REQUESTED: ['DELETED'],
  DELETED: [],
};

/* §4.5 Bucket list --------------------------------------------------------------------------- */

export const BucketListStatusSchema = z
  .enum(['EDITABLE', 'SUBMITTED', 'RETURNED_TO_SUBSCRIBER'])
  .meta({ id: 'BucketListStatus', description: 'Bucket list status (PRODUCT.md §4.5)' });
export type BucketListStatus = z.infer<typeof BucketListStatusSchema>;

export const BUCKET_LIST_TRANSITIONS: TransitionTable<BucketListStatus> = {
  EDITABLE: ['SUBMITTED'], // submit locks it
  SUBMITTED: ['EDITABLE', 'RETURNED_TO_SUBSCRIBER'], // after dispatch; staff returns it with a note
  // Returned lists are unlocked for the subscriber to edit; submitting locks them again.
  RETURNED_TO_SUBSCRIBER: ['SUBMITTED'],
};

/* §4.6 Delivery task ------------------------------------------------------------------------- */

export const DeliveryTaskTypeSchema = z
  .enum(['DELIVERY', 'PICKUP', 'SWAP'])
  .meta({ id: 'DeliveryTaskType', description: 'SWAP = pickup then delivery in one visit' });
export type DeliveryTaskType = z.infer<typeof DeliveryTaskTypeSchema>;

export const DeliveryTaskStatusSchema = z
  .enum(['ASSIGNED', 'COMPLETED', 'FAILED', 'CANCELLED'])
  .meta({ id: 'DeliveryTaskStatus', description: 'Delivery task status (PRODUCT.md §4.6)' });
export type DeliveryTaskStatus = z.infer<typeof DeliveryTaskStatusSchema>;

export const DELIVERY_TASK_TRANSITIONS: TransitionTable<DeliveryTaskStatus> = {
  // CANCELLED: staff may cancel only while the task has not started (startedAt is null).
  ASSIGNED: ['COMPLETED', 'FAILED', 'CANCELLED'],
  FAILED: ['ASSIGNED'], // rescheduled
  COMPLETED: [],
  CANCELLED: [],
};

/* Replenishment requests (BR-05) ------------------------------------------------------------- */

/**
 * Not drawn in PRODUCT.md §4: REQUESTED when the subscriber picks a slot, SCHEDULED once staff
 * creates the swap/pickup task, COMPLETED when it is done.
 */
// TODO(DECISION-06): can a cancelled request be made again in the same billing month?
export const ReplenishmentStatusSchema = z
  .enum(['REQUESTED', 'SCHEDULED', 'COMPLETED', 'CANCELLED'])
  .meta({ id: 'ReplenishmentStatus', description: 'Replenishment request status' });
export type ReplenishmentStatus = z.infer<typeof ReplenishmentStatusSchema>;

export const REPLENISHMENT_TRANSITIONS: TransitionTable<ReplenishmentStatus> = {
  REQUESTED: ['SCHEDULED', 'CANCELLED'],
  SCHEDULED: ['COMPLETED', 'CANCELLED'],
  COMPLETED: [],
  CANCELLED: [],
};

/* Inspection and payments -------------------------------------------------------------------- */

/** good → AVAILABLE, damaged → DAMAGED, missing → RETIRED (PRODUCT.md §1 step 7). */
export const InspectionOutcomeSchema = z
  .enum(['GOOD', 'DAMAGED', 'MISSING'])
  .meta({ id: 'InspectionOutcome', description: 'Result of inspecting one returned copy' });
export type InspectionOutcome = z.infer<typeof InspectionOutcomeSchema>;

export const INSPECTION_OUTCOME_COPY_STATUS: Readonly<Record<InspectionOutcome, CopyStatus>> = {
  GOOD: 'AVAILABLE',
  DAMAGED: 'DAMAGED',
  MISSING: 'RETIRED',
};

/** As the payment gateway reports it. Set only by the webhook handler (hard rule 4). */
export const PaymentStatusSchema = z
  .enum(['PENDING', 'CAPTURED', 'FAILED', 'REFUNDED', 'PARTIALLY_REFUNDED'])
  .meta({ id: 'PaymentStatus', description: 'Payment status as reported by the gateway' });
export type PaymentStatus = z.infer<typeof PaymentStatusSchema>;
