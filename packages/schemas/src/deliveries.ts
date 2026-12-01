import { z } from 'zod';
import {
  CopyCodeSchema,
  EmailSchema,
  IndianMobileSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  pageOf,
  ReasonSchema,
  RefSchema,
  textSchema,
  TimeOfDaySchema,
  UuidSchema,
} from './common.js';
import { SlotWindowSchema } from './replenishment.js';
import { DeliveryTaskStatusSchema, DeliveryTaskTypeSchema } from './state-machines.js';
import { AddressSchema } from './subscribers.js';

/** Deliveries (BKZ-29): agents, slots, tasks and proofs. */

/* Agents ------------------------------------------------------------------------------------- */

export const AgentSchema = z
  .strictObject({
    id: UuidSchema,
    name: z.string().min(1),
    phone: IndianMobileSchema,
    email: EmailSchema.nullable(),
    /** Inactive agents can't sign in and get no new tasks. */
    active: z.boolean(),
    tasksToday: z.int().min(0),
    createdAt: IsoDateTimeSchema,
  })
  .meta({ id: 'Agent' });
export type Agent = z.infer<typeof AgentSchema>;

export const AgentListSchema = z
  .strictObject({ items: z.array(AgentSchema) })
  .meta({ id: 'AgentList', description: 'Every delivery agent (a short, unpaged list)' });
export type AgentList = z.infer<typeof AgentListSchema>;

/** Agents can't sign up; a Super Admin creates them (PRODUCT.md §2). */
export const AgentCreateSchema = z
  .strictObject({
    name: textSchema(120),
    phone: IndianMobileSchema,
    email: EmailSchema.optional(),
  })
  .meta({ id: 'AgentCreate' });
export type AgentCreate = z.infer<typeof AgentCreateSchema>;

export const AgentUpdateSchema = z
  .strictObject({
    name: textSchema(120).optional(),
    phone: IndianMobileSchema.optional(),
    email: EmailSchema.nullable().optional(),
    active: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Send at least one field to change')
  .meta({ id: 'AgentUpdate' });
export type AgentUpdate = z.infer<typeof AgentUpdateSchema>;

/* Slots -------------------------------------------------------------------------------------- */

export const SlotSchema = z
  .strictObject({
    id: UuidSchema,
    date: IsoDateSchema,
    startTime: TimeOfDaySchema,
    endTime: TimeOfDaySchema,
    capacity: z.int().min(0),
    booked: z.int().min(0),
  })
  .meta({ id: 'Slot', description: 'A delivery/pickup window on one day, with its capacity' });
export type Slot = z.infer<typeof SlotSchema>;

export const SlotListSchema = z
  .strictObject({ items: z.array(SlotSchema) })
  .meta({ id: 'SlotList' });
export type SlotList = z.infer<typeof SlotListSchema>;

export const ListSlotsQuerySchema = z
  .object({ from: IsoDateSchema, to: IsoDateSchema })
  .meta({ id: 'ListSlotsQuery' });
export type ListSlotsQuery = z.infer<typeof ListSlotsQuerySchema>;

/* Tasks -------------------------------------------------------------------------------------- */

export const TaskFailureSchema = z
  .strictObject({
    reasonCode: z.string().min(1),
    reasonLabel: z.string().min(1),
    note: z.string().nullable(),
    at: IsoDateTimeSchema,
  })
  .meta({ id: 'TaskFailure' });

/** A row on the assignment board. */
export const DeliveryTaskSchema = z
  .strictObject({
    id: UuidSchema,
    type: DeliveryTaskTypeSchema,
    status: DeliveryTaskStatusSchema,
    subscriber: RefSchema,
    /**
     * null only on old tasks whose subscriber's data was deleted (anonymised, PRODUCT.md §4.4).
     * An open task always has them: deletion is refused while books are out.
     */
    phone: IndianMobileSchema.nullable(),
    address: AddressSchema.nullable(),
    slot: SlotWindowSchema,
    agent: RefSchema,
    /** The batch going out (DELIVERY, SWAP). */
    deliveryBatch: z.strictObject({ id: UuidSchema, reference: z.string() }).nullable(),
    /** The batch coming back (PICKUP, SWAP). */
    pickupBatch: z.strictObject({ id: UuidSchema, reference: z.string() }).nullable(),
    /** Set when the agent starts; staff can't cancel a started task. */
    startedAt: IsoDateTimeSchema.nullable(),
    completedAt: IsoDateTimeSchema.nullable(),
    failure: TaskFailureSchema.nullable(),
    updatedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'DeliveryTask' });
export type DeliveryTask = z.infer<typeof DeliveryTaskSchema>;

/** A SWAP records its pickup and its delivery separately. */
export const ProofLegSchema = z.enum(['DELIVERY', 'PICKUP']).meta({ id: 'ProofLeg' });
export type ProofLeg = z.infer<typeof ProofLegSchema>;

export const ProofSchema = z
  .strictObject({
    id: UuidSchema,
    leg: ProofLegSchema,
    /** Signed URL to the private bucket (valid 10 minutes). */
    photoUrl: z.url(),
    receiverName: z.string().min(1),
    recordedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'Proof' });
export type Proof = z.infer<typeof ProofSchema>;

export const PickupChecklistItemSchema = z
  .strictObject({
    copyId: UuidSchema,
    code: CopyCodeSchema,
    title: RefSchema,
    collected: z.boolean(),
  })
  .meta({ id: 'PickupChecklistItem' });

export const DeliveryTaskDetailSchema = DeliveryTaskSchema.extend({
  proofs: z.array(ProofSchema),
  /** For PICKUP and SWAP once the agent has filled it in; otherwise empty. */
  pickupChecklist: z.array(PickupChecklistItemSchema),
}).meta({ id: 'DeliveryTaskDetail' });
export type DeliveryTaskDetail = z.infer<typeof DeliveryTaskDetailSchema>;

export const DeliveryTaskPageSchema = pageOf(DeliveryTaskSchema, 'DeliveryTaskPage');
export type DeliveryTaskPage = z.infer<typeof DeliveryTaskPageSchema>;

export const ListDeliveryTasksQuerySchema = PageQuerySchema.extend({
  /** The slot's day; the board defaults to today (IST). */
  date: IsoDateSchema.optional(),
  agentId: UuidSchema.optional(),
  status: DeliveryTaskStatusSchema.optional(),
  type: DeliveryTaskTypeSchema.optional(),
}).meta({ id: 'ListDeliveryTasksQuery' });
export type ListDeliveryTasksQuery = z.infer<typeof ListDeliveryTasksQuerySchema>;

/**
 * DELIVERY needs deliveryBatchId, PICKUP needs pickupBatchId, SWAP needs both. Refused with
 * SLOT_FULL when the slot has no capacity left.
 */
export const DeliveryTaskCreateSchema = z
  .strictObject({
    type: DeliveryTaskTypeSchema,
    agentId: UuidSchema,
    slotId: UuidSchema,
    deliveryBatchId: UuidSchema.optional(),
    pickupBatchId: UuidSchema.optional(),
  })
  .superRefine((value, ctx) => {
    const needsDelivery = value.type === 'DELIVERY' || value.type === 'SWAP';
    const needsPickup = value.type === 'PICKUP' || value.type === 'SWAP';
    if (needsDelivery !== (value.deliveryBatchId !== undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['deliveryBatchId'],
        message: needsDelivery
          ? 'A delivery or swap needs the batch going out'
          : 'Only a delivery or swap takes a batch going out',
      });
    }
    if (needsPickup !== (value.pickupBatchId !== undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['pickupBatchId'],
        message: needsPickup
          ? 'A pickup or swap needs the batch coming back'
          : 'Only a pickup or swap takes a batch coming back',
      });
    }
  })
  .meta({ id: 'DeliveryTaskCreate' });
export type DeliveryTaskCreate = z.infer<typeof DeliveryTaskCreateSchema>;

export const ReassignTaskSchema = z
  .strictObject({ agentId: UuidSchema })
  .meta({ id: 'ReassignTask' });
export type ReassignTask = z.infer<typeof ReassignTaskSchema>;

/** FAILED → ASSIGNED in a new slot, optionally with another agent. */
export const RescheduleTaskSchema = z
  .strictObject({ slotId: UuidSchema, agentId: UuidSchema.optional() })
  .meta({ id: 'RescheduleTask' });
export type RescheduleTask = z.infer<typeof RescheduleTaskSchema>;

/** Only while ASSIGNED and not started (TASK_ALREADY_STARTED otherwise). */
export const CancelTaskSchema = z.strictObject({ reason: ReasonSchema }).meta({ id: 'CancelTask' });
export type CancelTask = z.infer<typeof CancelTaskSchema>;
