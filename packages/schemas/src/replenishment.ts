import { z } from 'zod';
import {
  IsoDateSchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  pageOf,
  RefSchema,
  TimeOfDaySchema,
  UuidSchema,
} from './common.js';
import { BucketListStatusSchema, ReplenishmentStatusSchema } from './state-machines.js';

/**
 * Replenishment requests (BR-05): a full-batch swap, at most once per billing month.
 * TODO(DECISION-06): the swap rule is the adopted default, still pending client sign-off.
 */

export const SlotWindowSchema = z
  .strictObject({ date: IsoDateSchema, startTime: TimeOfDaySchema, endTime: TimeOfDaySchema })
  .meta({ id: 'SlotWindow', description: 'A pickup or delivery window, in IST' });
export type SlotWindow = z.infer<typeof SlotWindowSchema>;

export const ReplenishmentRequestSchema = z
  .strictObject({
    id: UuidSchema,
    subscriber: RefSchema,
    city: z.string().nullable(),
    /** The batch going back (currently DELIVERED or PICKUP_SCHEDULED). */
    currentBatch: z.strictObject({ id: UuidSchema, reference: z.string() }),
    /** The billing period this request counts against (one per period). */
    billingPeriodStart: IsoDateSchema,
    slot: SlotWindowSchema,
    status: ReplenishmentStatusSchema,
    /** Whether the next batch can be allocated yet. */
    bucketListStatus: BucketListStatusSchema.nullable(),
    /** The SWAP (or PICKUP) task once staff schedules it. */
    taskId: UuidSchema.nullable(),
    requestedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'ReplenishmentRequest' });
export type ReplenishmentRequest = z.infer<typeof ReplenishmentRequestSchema>;

export const ReplenishmentPageSchema = pageOf(ReplenishmentRequestSchema, 'ReplenishmentPage');
export type ReplenishmentPage = z.infer<typeof ReplenishmentPageSchema>;

export const ListReplenishmentsQuerySchema = PageQuerySchema.extend({
  status: ReplenishmentStatusSchema.optional(),
  /** Requests whose slot falls on this day. */
  date: IsoDateSchema.optional(),
  q: z.string().trim().min(1).max(100).optional(),
}).meta({ id: 'ListReplenishmentsQuery' });
export type ListReplenishmentsQuery = z.infer<typeof ListReplenishmentsQuerySchema>;
