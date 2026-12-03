import { z } from 'zod';
import {
  CopyCodeSchema,
  FileKeySchema,
  IndianMobileSchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  pageOf,
  RefSchema,
  textSchema,
  UuidSchema,
} from './common.js';
import { FailureReasonSchema } from './settings.js';
import { ProofSchema, TaskFailureSchema } from './deliveries.js';
import { SlotWindowSchema } from './replenishment.js';
import { DeliveryTaskStatusSchema, DeliveryTaskTypeSchema } from './state-machines.js';
import { AddressSchema } from './subscribers.js';
import { UPLOAD_RULES } from './uploads.js';

/**
 * The Delivery persona (`/v1/agent/*`, AGENT only, BKZ-29/31/32). An agent sees only their own
 * tasks; the API answers 404 for anyone else's. Completion, failure and proof upload need an
 * Idempotency-Key header so the offline queue can retry safely.
 */

export const AgentTaskViewSchema = z
  .enum(['TODAY', 'UPCOMING', 'COMPLETED'])
  .meta({ id: 'AgentTaskView' });
export type AgentTaskView = z.infer<typeof AgentTaskViewSchema>;

export const ListMyTasksQuerySchema = PageQuerySchema.extend({
  view: AgentTaskViewSchema.optional(),
  /** Only tasks created or changed after this instant (polling, offline sync). */
  updatedSince: IsoDateTimeSchema.optional(),
}).meta({ id: 'ListMyTasksQuery' });
export type ListMyTasksQuery = z.infer<typeof ListMyTasksQuerySchema>;

const TaskBatchSchema = z.strictObject({
  id: UuidSchema,
  reference: z.string(),
  copies: z.array(z.strictObject({ copyId: UuidSchema, code: CopyCodeSchema, title: RefSchema })),
});

export const AgentTaskSchema = z
  .strictObject({
    id: UuidSchema,
    type: DeliveryTaskTypeSchema,
    status: DeliveryTaskStatusSchema,
    slot: SlotWindowSchema,
    subscriber: RefSchema,
    /** For the call button; null only on old tasks of a deleted subscriber. */
    phone: IndianMobileSchema.nullable(),
    address: AddressSchema.nullable(),
    /** Going out (DELIVERY, SWAP). */
    deliveryBatch: TaskBatchSchema.nullable(),
    /** Coming back (PICKUP, SWAP): the pickup checklist lists these copies. */
    pickupBatch: TaskBatchSchema.nullable(),
    startedAt: IsoDateTimeSchema.nullable(),
    completedAt: IsoDateTimeSchema.nullable(),
    failure: TaskFailureSchema.nullable(),
    proofs: z.array(ProofSchema),
    updatedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'AgentTask' });
export type AgentTask = z.infer<typeof AgentTaskSchema>;

export const AgentTaskPageSchema = pageOf(AgentTaskSchema, 'AgentTaskPage');
export type AgentTaskPage = z.infer<typeof AgentTaskPageSchema>;

export const ProofInputSchema = z
  .strictObject({
    /** From createProofUpload. */
    photoKey: FileKeySchema,
    receiverName: textSchema(120),
  })
  .meta({ id: 'ProofInput' });
export type ProofInput = z.infer<typeof ProofInputSchema>;

/**
 * Completes a task. A DELIVERY needs `deliveryProof`; a PICKUP needs `pickupChecklist` and
 * `pickupProof`; a SWAP needs all three (its legs are recorded separately). The API checks the
 * legs against the task's type; this schema checks their shape.
 */
export const CompleteTaskSchema = z
  .strictObject({
    deliveryProof: ProofInputSchema.optional(),
    pickupProof: ProofInputSchema.optional(),
    /** Every copy in the pickup batch, ticked or not. Unticked copies need the agent's confirm. */
    pickupChecklist: z
      .array(z.strictObject({ copyId: UuidSchema, collected: z.boolean() }))
      .min(1)
      .max(10)
      .refine(
        (items) => new Set(items.map((i) => i.copyId)).size === items.length,
        'List each copy once',
      )
      .optional(),
  })
  .superRefine((value, ctx) => {
    if (!value.deliveryProof && !value.pickupProof) {
      ctx.addIssue({ code: 'custom', message: 'Send the proof for at least one leg' });
    }
    if ((value.pickupProof === undefined) !== (value.pickupChecklist === undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['pickupChecklist'],
        message: 'A pickup needs both its checklist and its proof',
      });
    }
  })
  .meta({ id: 'CompleteTask' });
export type CompleteTask = z.infer<typeof CompleteTaskSchema>;

/** ASSIGNED → FAILED with a reason code from settings (PRODUCT.md §4.6). */
export const FailTaskSchema = z
  .strictObject({
    reasonCode: z.string().regex(/^[A-Z][A-Z0-9_]{1,39}$/),
    note: z.string().trim().max(500).optional(),
  })
  .meta({ id: 'FailTask' });
export type FailTask = z.infer<typeof FailTaskSchema>;

/** Proof photos go to the private bucket and are served only by signed URLs. */
export const PROOF_UPLOAD_RULES = UPLOAD_RULES.INSPECTION_PHOTO;

export const ProofUploadRequestSchema = z
  .strictObject({
    taskId: UuidSchema,
    fileName: z.string().trim().min(1).max(200),
    contentType: z.string().min(1).max(100),
    sizeBytes: z.int().min(1),
  })
  .superRefine((value, ctx) => {
    if (!PROOF_UPLOAD_RULES.contentTypes.includes(value.contentType)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contentType'],
        message: `Use one of: ${PROOF_UPLOAD_RULES.contentTypes.join(', ')}`,
      });
    }
    if (value.sizeBytes > PROOF_UPLOAD_RULES.maxBytes) {
      ctx.addIssue({ code: 'custom', path: ['sizeBytes'], message: 'The photo is too large' });
    }
  })
  .meta({ id: 'ProofUploadRequest' });
export type ProofUploadRequest = z.infer<typeof ProofUploadRequestSchema>;

/** Only the active reasons an agent can pick. */
export const FailureReasonListSchema = z
  .strictObject({ items: z.array(FailureReasonSchema) })
  .meta({ id: 'FailureReasonList' });
export type FailureReasonList = z.infer<typeof FailureReasonListSchema>;
