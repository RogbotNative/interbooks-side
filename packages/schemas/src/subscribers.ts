import { z } from 'zod';
import {
  EmailSchema,
  IndianMobileSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  pageOf,
  PincodeSchema,
  ReasonSchema,
  RefSchema,
  UuidSchema,
} from './common.js';
import {
  BatchStatusSchema,
  BucketListStatusSchema,
  SubscriberStatusSchema,
  SubscriptionStatusSchema,
} from './state-machines.js';

/** Subscribers (BKZ-20). Staff can read; only Super Admin can approve, suspend or assign plans. */

export const AddressSchema = z
  .strictObject({
    line1: z.string().min(1).max(200),
    line2: z.string().max(200).nullable(),
    landmark: z.string().max(200).nullable(),
    city: z.string().min(1).max(100),
    state: z.string().min(1).max(100),
    pincode: PincodeSchema,
  })
  .meta({ id: 'Address' });
export type Address = z.infer<typeof AddressSchema>;

/** What a subscriber accepts during onboarding (BKZ-18): terms, privacy and the damage policy. */
export const ConsentKindSchema = z
  .enum(['TERMS', 'PRIVACY', 'DAMAGE_POLICY'])
  .meta({ id: 'ConsentKind' });
export type ConsentKind = z.infer<typeof ConsentKindSchema>;

export const ConsentSchema = z
  .strictObject({
    kind: ConsentKindSchema,
    version: z.string().min(1),
    acceptedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'Consent' });
export type Consent = z.infer<typeof ConsentSchema>;

export const SubscriptionSummarySchema = z
  .strictObject({
    id: UuidSchema,
    plan: RefSchema,
    status: SubscriptionStatusSchema,
    currentPeriodStart: IsoDateSchema.nullable(),
    currentPeriodEnd: IsoDateSchema.nullable(),
    /** Set while CANCEL_SCHEDULED: the day the cancellation takes effect (BR-07). */
    cancelAt: IsoDateSchema.nullable(),
  })
  .meta({ id: 'SubscriptionSummary' });
export type SubscriptionSummary = z.infer<typeof SubscriptionSummarySchema>;

/** A row in the subscribers list. */
export const SubscriberSummarySchema = z
  .strictObject({
    id: UuidSchema,
    /** null until the subscriber does the onboarding profile step (OTP sign-ups); show the phone. */
    name: z.string().min(1).nullable(),
    /** null once the account is DELETED (personal data anonymised). */
    phone: IndianMobileSchema.nullable(),
    email: EmailSchema.nullable(),
    status: SubscriberStatusSchema,
    city: z.string().nullable(),
    planName: z.string().nullable(),
    subscriptionStatus: SubscriptionStatusSchema.nullable(),
    openBatchStatus: BatchStatusSchema.nullable(),
    joinedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'SubscriberSummary' });
export type SubscriberSummary = z.infer<typeof SubscriberSummarySchema>;

export const SubscriberSchema = SubscriberSummarySchema.extend({
  address: AddressSchema.nullable(),
  consents: z.array(ConsentSchema),
  /** The plan Super Admin assigned for the subscriber's next checkout. */
  assignedPlan: RefSchema.nullable(),
  subscription: SubscriptionSummarySchema.nullable(),
  openBatch: z
    .strictObject({ id: UuidSchema, reference: z.string(), status: BatchStatusSchema })
    .nullable(),
  bucketList: z
    .strictObject({ id: UuidSchema, status: BucketListStatusSchema, itemCount: z.int().min(0) })
    .nullable(),
  /** Copies the subscriber has right now (OUT_WITH_SUBSCRIBER). */
  booksOut: z.int().min(0),
  /** The reason given for the last rejection or suspension. */
  statusReason: z.string().nullable(),
  approvedAt: IsoDateTimeSchema.nullable(),
  deletionRequestedAt: IsoDateTimeSchema.nullable(),
}).meta({ id: 'Subscriber', description: 'A subscriber with everything the detail page shows' });
export type Subscriber = z.infer<typeof SubscriberSchema>;

export const SubscriberPageSchema = pageOf(SubscriberSummarySchema, 'SubscriberPage');
export type SubscriberPage = z.infer<typeof SubscriberPageSchema>;

export const ListSubscribersQuerySchema = PageQuerySchema.extend({
  /** Matches name, phone or email. */
  q: z.string().trim().min(1).max(100).optional(),
  status: SubscriberStatusSchema.optional(),
  subscriptionStatus: SubscriptionStatusSchema.optional(),
  planId: UuidSchema.optional(),
}).meta({ id: 'ListSubscribersQuery' });
export type ListSubscribersQuery = z.infer<typeof ListSubscribersQuerySchema>;

/** Approve and reinstate take an optional note; reject and suspend need a reason. */
export const OptionalNoteSchema = z
  .strictObject({ note: z.string().trim().max(500).optional() })
  .meta({ id: 'OptionalNote' });
export type OptionalNote = z.infer<typeof OptionalNoteSchema>;

export const ReasonInputSchema = z.strictObject({ reason: ReasonSchema }).meta({
  id: 'ReasonInput',
  description: 'A reason the subscriber or the audit log will see',
});
export type ReasonInput = z.infer<typeof ReasonInputSchema>;

/**
 * Sets the plan for the subscriber's next checkout. It never changes a subscription's state: only
 * the payment webhook does (hard rule 4).
 * TODO(BKZ-22): switching an ACTIVE subscription to another plan goes through the gateway.
 */
export const AssignPlanSchema = z.strictObject({ planId: UuidSchema }).meta({ id: 'AssignPlan' });
export type AssignPlan = z.infer<typeof AssignPlanSchema>;
