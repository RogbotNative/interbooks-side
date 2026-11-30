import { z } from 'zod';
import {
  CopyCodeSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  pageOf,
  ReasonSchema,
  RefSchema,
  UuidSchema,
} from './common.js';
import { BOOKS_PER_BATCH_MAX, BooksPerBatchSchema } from './plans.js';
import {
  BatchStatusSchema,
  CopyConditionSchema,
  CopyStatusSchema,
  DeliveryTaskStatusSchema,
  DeliveryTaskTypeSchema,
  InspectionOutcomeSchema,
} from './state-machines.js';

/**
 * Allocation and batches (BKZ-26). Copies are allocated only by the batch service, in one
 * transaction with row locks (hard rule 5); these are the shapes it reads and writes.
 */

/* Allocation --------------------------------------------------------------------------------- */

export const AllocationProposalItemSchema = z
  .strictObject({
    priority: z.int().min(1),
    title: RefSchema,
    /** The best AVAILABLE copy by condition, or null when there is none (the title is skipped). */
    copy: z
      .strictObject({ id: UuidSchema, code: CopyCodeSchema, condition: CopyConditionSchema })
      .nullable(),
    skippedReason: z.enum(['NO_AVAILABLE_COPY', 'BATCH_FULL']).nullable(),
  })
  .meta({ id: 'AllocationProposalItem' });
export type AllocationProposalItem = z.infer<typeof AllocationProposalItemSchema>;

/** A suggestion only: nothing is reserved until staff confirms it. */
export const AllocationProposalSchema = z
  .strictObject({
    bucketListId: UuidSchema,
    subscriber: RefSchema,
    booksPerBatch: BooksPerBatchSchema,
    items: z.array(AllocationProposalItemSchema),
    proposedCopyIds: z.array(UuidSchema).max(BOOKS_PER_BATCH_MAX),
    /** booksPerBatch minus the proposed copies; > 0 means the batch would go out short. */
    shortBy: z.int().min(0),
    /** BR-03 (swap rule): confirming is refused while a batch is going out or at home. */
    hasOutgoingBatch: z.boolean(),
  })
  .meta({ id: 'AllocationProposal' });
export type AllocationProposal = z.infer<typeof AllocationProposalSchema>;

/**
 * Confirms an allocation: copies go AVAILABLE → RESERVED and a CONFIRMED batch is created, all in
 * one transaction. Refused with COPY_NOT_AVAILABLE if any copy was taken meanwhile, with
 * OPEN_BATCH_EXISTS while a batch is going out or at home (BR-03; one coming back is fine, so
 * the next batch can go out in a swap) or with BATCH_TOO_LARGE (more copies than the plan's N, BR-01).
 */
export const ConfirmAllocationSchema = z
  .strictObject({
    bucketListId: UuidSchema,
    copyIds: z
      .array(UuidSchema)
      .min(1)
      .max(BOOKS_PER_BATCH_MAX)
      .refine((ids) => new Set(ids).size === ids.length, 'A copy can be in the batch only once'),
    /** Must be true to confirm fewer copies than the plan's books per batch (dispatch short). */
    allowShort: z.boolean(),
  })
  .meta({ id: 'ConfirmAllocation' });
export type ConfirmAllocation = z.infer<typeof ConfirmAllocationSchema>;

/* Batches ------------------------------------------------------------------------------------ */

/** A row in the batches list. */
export const BatchSummarySchema = z
  .strictObject({
    id: UuidSchema,
    /** Human-friendly, e.g. `B-00042`. */
    reference: z.string().regex(/^B-\d{5}$/),
    subscriber: RefSchema,
    city: z.string().nullable(),
    status: BatchStatusSchema,
    copyCount: z.int().min(1).max(BOOKS_PER_BATCH_MAX),
    createdAt: IsoDateTimeSchema,
    deliveredAt: IsoDateTimeSchema.nullable(),
    updatedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'BatchSummary' });
export type BatchSummary = z.infer<typeof BatchSummarySchema>;

export const CopyInspectionSchema = z
  .strictObject({
    outcome: InspectionOutcomeSchema,
    note: z.string().nullable(),
    photoUrl: z.url().nullable(),
    inspectedAt: IsoDateTimeSchema,
    inspectedByName: z.string().min(1),
  })
  .meta({ id: 'CopyInspection' });
export type CopyInspection = z.infer<typeof CopyInspectionSchema>;

export const BatchItemSchema = z
  .strictObject({
    copyId: UuidSchema,
    code: CopyCodeSchema,
    title: RefSchema,
    copyStatus: CopyStatusSchema,
    condition: CopyConditionSchema,
    /** null until the copy is inspected after return. */
    inspection: CopyInspectionSchema.nullable(),
  })
  .meta({ id: 'BatchItem' });
export type BatchItem = z.infer<typeof BatchItemSchema>;

export const BatchTimelineEntrySchema = z
  .strictObject({ status: BatchStatusSchema, at: IsoDateTimeSchema, note: z.string().nullable() })
  .meta({ id: 'BatchTimelineEntry' });

export const BatchTaskRefSchema = z
  .strictObject({
    id: UuidSchema,
    type: DeliveryTaskTypeSchema,
    status: DeliveryTaskStatusSchema,
    date: IsoDateSchema,
    agentName: z.string(),
  })
  .meta({ id: 'BatchTaskRef' });

export const BatchSchema = BatchSummarySchema.extend({
  bucketListId: UuidSchema.nullable(),
  items: z.array(BatchItemSchema).min(1).max(BOOKS_PER_BATCH_MAX),
  timeline: z.array(BatchTimelineEntrySchema),
  tasks: z.array(BatchTaskRefSchema),
  cancelReason: z.string().nullable(),
}).meta({ id: 'Batch', description: 'A batch with its copies, timeline and delivery tasks' });
export type Batch = z.infer<typeof BatchSchema>;

export const BatchPageSchema = pageOf(BatchSummarySchema, 'BatchPage');
export type BatchPage = z.infer<typeof BatchPageSchema>;

export const ListBatchesQuerySchema = PageQuerySchema.extend({
  status: BatchStatusSchema.optional(),
  subscriberId: UuidSchema.optional(),
  /** Matches the batch reference or the subscriber's name. */
  q: z.string().trim().min(1).max(100).optional(),
}).meta({ id: 'ListBatchesQuery' });
export type ListBatchesQuery = z.infer<typeof ListBatchesQuerySchema>;

/** Only CONFIRMED batches can be cancelled; their copies go back to AVAILABLE. */
export const CancelBatchSchema = z
  .strictObject({ reason: ReasonSchema })
  .meta({ id: 'CancelBatch' });
export type CancelBatch = z.infer<typeof CancelBatchSchema>;
