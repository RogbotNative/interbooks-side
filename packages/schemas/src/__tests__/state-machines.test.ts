import { describe, expect, it } from 'vitest';
import {
  BATCH_TRANSITIONS,
  BatchStatusSchema,
  BUCKET_LIST_TRANSITIONS,
  BucketListStatusSchema,
  canTransition,
  COPY_TRANSITIONS,
  CopyStatusSchema,
  DELIVERY_TASK_TRANSITIONS,
  DeliveryTaskStatusSchema,
  INSPECTION_OUTCOME_COPY_STATUS,
  MANUAL_COPY_TRANSITIONS,
  OPEN_BATCH_STATUSES,
  OUTGOING_BATCH_STATUSES,
  RETURNING_BATCH_STATUSES,
  REPLENISHMENT_TRANSITIONS,
  ReplenishmentStatusSchema,
  SUBSCRIBER_TRANSITIONS,
  SubscriberStatusSchema,
  SUBSCRIPTION_TRANSITIONS,
  SubscriptionStatusSchema,
  type TransitionTable,
} from '../state-machines.js';

/**
 * The edges below are copied by hand from docs/PRODUCT.md §4, independently of the tables, so a
 * table edit that adds or drops an edge fails here. Every other pair must be refused.
 */
const MACHINES: [string, TransitionTable<string>, readonly string[], string[]][] = [
  [
    'copy (§4.1)',
    COPY_TRANSITIONS,
    CopyStatusSchema.options,
    [
      'AVAILABLE→RESERVED',
      'AVAILABLE→RETIRED',
      'RESERVED→OUT_WITH_SUBSCRIBER',
      'RESERVED→AVAILABLE',
      'OUT_WITH_SUBSCRIBER→IN_INSPECTION',
      'IN_INSPECTION→AVAILABLE',
      'IN_INSPECTION→DAMAGED',
      'IN_INSPECTION→RETIRED',
      'DAMAGED→AVAILABLE',
      'DAMAGED→RETIRED',
    ],
  ],
  [
    'batch (§4.2)',
    BATCH_TRANSITIONS,
    BatchStatusSchema.options,
    [
      'CONFIRMED→DISPATCHED',
      'CONFIRMED→CANCELLED',
      'DISPATCHED→DELIVERED',
      'DISPATCHED→CONFIRMED',
      'DELIVERED→PICKUP_SCHEDULED',
      'PICKUP_SCHEDULED→RETURNED',
      'RETURNED→CLOSED',
    ],
  ],
  [
    'subscription (§4.3)',
    SUBSCRIPTION_TRANSITIONS,
    SubscriptionStatusSchema.options,
    [
      'CREATED→ACTIVE',
      'CREATED→EXPIRED',
      'ACTIVE→PAST_DUE',
      'PAST_DUE→ACTIVE',
      'PAST_DUE→HALTED',
      'ACTIVE→CANCEL_SCHEDULED',
      'CANCEL_SCHEDULED→ACTIVE',
      'CANCEL_SCHEDULED→CANCELLED',
      'HALTED→CANCELLED',
    ],
  ],
  [
    'subscriber account (§4.4)',
    SUBSCRIBER_TRANSITIONS,
    SubscriberStatusSchema.options,
    [
      'PENDING_APPROVAL→APPROVED',
      'PENDING_APPROVAL→REJECTED',
      'APPROVED→SUSPENDED',
      'SUSPENDED→APPROVED',
      'PENDING_APPROVAL→DELETION_REQUESTED',
      'APPROVED→DELETION_REQUESTED',
      'SUSPENDED→DELETION_REQUESTED',
      'REJECTED→DELETION_REQUESTED',
      'DELETION_REQUESTED→DELETED',
    ],
  ],
  [
    'bucket list (§4.5)',
    BUCKET_LIST_TRANSITIONS,
    BucketListStatusSchema.options,
    [
      'EDITABLE→SUBMITTED',
      'SUBMITTED→EDITABLE',
      'SUBMITTED→RETURNED_TO_SUBSCRIBER',
      'RETURNED_TO_SUBSCRIBER→SUBMITTED',
    ],
  ],
  [
    'delivery task (§4.6)',
    DELIVERY_TASK_TRANSITIONS,
    DeliveryTaskStatusSchema.options,
    ['ASSIGNED→COMPLETED', 'ASSIGNED→FAILED', 'FAILED→ASSIGNED', 'ASSIGNED→CANCELLED'],
  ],
  [
    'replenishment request',
    REPLENISHMENT_TRANSITIONS,
    ReplenishmentStatusSchema.options,
    ['REQUESTED→SCHEDULED', 'REQUESTED→CANCELLED', 'SCHEDULED→COMPLETED', 'SCHEDULED→CANCELLED'],
  ],
];

describe.each(MACHINES)('%s state machine', (_name, table, states, edges) => {
  const allowed = new Set(edges);
  const pairs = states.flatMap((from) => states.map((to) => [from, to] as const));

  it('lists every state, and only known states', () => {
    expect(Object.keys(table).sort()).toEqual([...states].sort());
    for (const targets of Object.values(table)) {
      for (const to of targets) expect(states).toContain(to);
    }
  });

  it.each(pairs)('%s → %s is allowed only if PRODUCT.md says so', (from, to) => {
    expect(canTransition(table, from, to)).toBe(allowed.has(`${from}→${to}`));
  });

  it('refuses unknown states', () => {
    expect(canTransition(table, 'NOT_A_STATE', states[0]!)).toBe(false);
  });
});

describe('copy rules', () => {
  it('only allows repair, retire and write-off by hand, all of them real copy edges', () => {
    const manual = Object.entries(MANUAL_COPY_TRANSITIONS).flatMap(([from, tos]) =>
      tos.map((to) => `${from}→${to}`),
    );
    expect(manual.sort()).toEqual(['AVAILABLE→RETIRED', 'DAMAGED→AVAILABLE', 'DAMAGED→RETIRED']);
    for (const edge of manual) {
      const [from, to] = edge.split('→') as [never, never];
      expect(canTransition(COPY_TRANSITIONS, from, to)).toBe(true);
    }
  });

  it('maps inspection outcomes to IN_INSPECTION edges: good, damaged, missing', () => {
    expect(INSPECTION_OUTCOME_COPY_STATUS).toEqual({
      GOOD: 'AVAILABLE',
      DAMAGED: 'DAMAGED',
      MISSING: 'RETIRED',
    });
    for (const to of Object.values(INSPECTION_OUTCOME_COPY_STATUS)) {
      expect(canTransition(COPY_TRANSITIONS, 'IN_INSPECTION', to)).toBe(true);
    }
  });

  it('splits open batches into going out or at home, and coming back (BR-03 swap rule)', () => {
    expect([...OUTGOING_BATCH_STATUSES]).toEqual(['CONFIRMED', 'DISPATCHED', 'DELIVERED']);
    expect([...RETURNING_BATCH_STATUSES]).toEqual(['PICKUP_SCHEDULED', 'RETURNED']);
    expect(OUTGOING_BATCH_STATUSES.some((s) => RETURNING_BATCH_STATUSES.includes(s))).toBe(false);
    expect([...OPEN_BATCH_STATUSES].sort()).toEqual(
      [...OUTGOING_BATCH_STATUSES, ...RETURNING_BATCH_STATUSES].sort(),
    );
  });

  it('treats a batch as open until it is closed or cancelled (BR-03)', () => {
    expect([...OPEN_BATCH_STATUSES].sort()).toEqual(
      BatchStatusSchema.options.filter((s) => s !== 'CLOSED' && s !== 'CANCELLED').sort(),
    );
  });

  it.each(['UNKNOWN', 'available', '', 7])('rejects the copy status %j', (status) => {
    expect(CopyStatusSchema.safeParse(status).success).toBe(false);
  });
});
