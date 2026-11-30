import { z } from 'zod';
import {
  FileKeySchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  pageOf,
  RefSchema,
  UuidSchema,
} from './common.js';
import { BatchItemSchema } from './batches.js';
import { CopyConditionSchema, InspectionOutcomeSchema } from './state-machines.js';

/**
 * Return inspection (BKZ-26): staff check every returned copy. good → AVAILABLE,
 * damaged → DAMAGED, missing → RETIRED. When every copy is inspected the batch closes.
 */

/** A returned batch waiting for (or part-way through) inspection. */
export const InspectionBatchSchema = z
  .strictObject({
    batchId: UuidSchema,
    reference: z.string(),
    subscriber: RefSchema,
    returnedAt: IsoDateTimeSchema,
    items: z.array(BatchItemSchema).min(1),
    pendingCount: z.int().min(0),
  })
  .meta({ id: 'InspectionBatch' });
export type InspectionBatch = z.infer<typeof InspectionBatchSchema>;

export const InspectionQueuePageSchema = pageOf(InspectionBatchSchema, 'InspectionQueuePage');
export type InspectionQueuePage = z.infer<typeof InspectionQueuePageSchema>;

export const ListInspectionQueueQuerySchema = PageQuerySchema.extend({
  q: z.string().trim().min(1).max(100).optional(),
}).meta({ id: 'ListInspectionQueueQuery' });
export type ListInspectionQueueQuery = z.infer<typeof ListInspectionQueueQuerySchema>;

/**
 * One copy's result. A note is required for DAMAGED and MISSING.
 * TODO(DECISION-05): who pays for a MISSING copy, and when is the deposit released?
 * TODO(DECISION-07): damage fees are charged through the gateway dashboard, not here.
 */
export const RecordInspectionSchema = z
  .strictObject({
    outcome: InspectionOutcomeSchema,
    note: z.string().trim().max(500).optional(),
    /** From an upload with purpose INSPECTION_PHOTO. */
    photoKey: FileKeySchema.optional(),
    /** Re-grade a GOOD copy; ignored for other outcomes. */
    condition: CopyConditionSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if (value.outcome !== 'GOOD' && (value.note === undefined || value.note.length < 3)) {
      ctx.addIssue({
        code: 'custom',
        path: ['note'],
        message: 'Say what is damaged or missing',
      });
    }
  })
  .meta({ id: 'RecordInspection' });
export type RecordInspection = z.infer<typeof RecordInspectionSchema>;
