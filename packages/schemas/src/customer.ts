import { z } from 'zod';
import { BUCKET_LIST_MAX_TITLES, BUCKET_LIST_MIN_TITLES } from './bucket-lists.js';
import {
  CopyCodeSchema,
  EmailSchema,
  HttpsUrlSchema,
  IndianMobileSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  PaiseSchema,
  pageOf,
  PincodeSchema,
  RefSchema,
  textSchema,
  TimeOfDaySchema,
  UuidSchema,
} from './common.js';
import { TitleAvailabilitySchema } from './catalogue.js';
import { PaymentKindSchema, PaymentMethodSchema } from './payments.js';
import { BooksPerBatchSchema, DepositPaiseSchema, MonthlyFeePaiseSchema } from './plans.js';
import { SlotWindowSchema } from './replenishment.js';
import {
  BatchStatusSchema,
  BucketListStatusSchema,
  DeliveryTaskStatusSchema,
  DeliveryTaskTypeSchema,
  PaymentStatusSchema,
  ReplenishmentStatusSchema,
  SubscriberStatusSchema,
  SubscriptionStatusSchema,
} from './state-machines.js';
import { AddressSchema, ConsentKindSchema, ConsentSchema } from './subscribers.js';

/**
 * The Customer persona (`/v1/customer/*`, SUBSCRIBER only): onboarding, catalogue, subscription,
 * bucket list and My books. Everything is the signed-in subscriber's own data; the API takes the
 * subscriber from the token, never from the request (hard rule 8).
 */

/* Profile and onboarding (BKZ-18, BKZ-39) --------------------------------------------------- */

/** Where onboarding stands: the app shows the screen for the first unfinished step. */
export const OnboardingStepSchema = z
  .enum(['PROFILE', 'ADDRESS', 'CONSENTS', 'PENDING_APPROVAL', 'DONE'])
  .meta({ id: 'OnboardingStep' });
export type OnboardingStep = z.infer<typeof OnboardingStepSchema>;

/** A policy the subscriber still has to accept, in its current version. */
export const RequiredConsentSchema = z
  .strictObject({
    kind: ConsentKindSchema,
    version: z.string().min(1),
    documentUrl: HttpsUrlSchema,
  })
  .meta({ id: 'RequiredConsent' });
export type RequiredConsent = z.infer<typeof RequiredConsentSchema>;

export const CustomerProfileSchema = z
  .strictObject({
    id: UuidSchema,
    /** null until the profile step is done (an OTP sign-up has only a phone). */
    name: z.string().min(1).nullable(),
    phone: IndianMobileSchema.nullable(),
    email: EmailSchema.nullable(),
    status: SubscriberStatusSchema,
    /** The reason for a rejection or suspension, shown to the subscriber. */
    statusReason: z.string().nullable(),
    onboardingStep: OnboardingStepSchema,
    address: AddressSchema.nullable(),
    consents: z.array(ConsentSchema),
    consentsRequired: z.array(RequiredConsentSchema),
    /** True while a delivery or pickup is scheduled: the address can't change until it's done. */
    addressLocked: z.boolean(),
    deletionRequestedAt: IsoDateTimeSchema.nullable(),
  })
  .meta({ id: 'CustomerProfile' });
export type CustomerProfile = z.infer<typeof CustomerProfileSchema>;

export const CustomerProfileUpdateSchema = z
  .strictObject({
    name: textSchema(120).optional(),
    email: EmailSchema.nullable().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Send at least one field to change')
  .meta({ id: 'CustomerProfileUpdate' });
export type CustomerProfileUpdate = z.infer<typeof CustomerProfileUpdateSchema>;

/** The delivery address. Refused with VISIT_SCHEDULED while a visit is scheduled. */
export const AddressInputSchema = z
  .strictObject({
    line1: textSchema(200),
    line2: z.string().trim().max(200).optional(),
    landmark: z.string().trim().max(200).optional(),
    city: textSchema(100),
    state: textSchema(100),
    pincode: PincodeSchema,
  })
  .meta({ id: 'AddressInput' });
export type AddressInput = z.infer<typeof AddressInputSchema>;

export const AcceptConsentsSchema = z
  .strictObject({
    accepted: z
      .array(z.strictObject({ kind: ConsentKindSchema, version: z.string().min(1).max(40) }))
      .min(1)
      .max(3)
      .refine(
        (items) => new Set(items.map((i) => i.kind)).size === items.length,
        'Accept each policy once',
      ),
  })
  .meta({ id: 'AcceptConsents' });
export type AcceptConsents = z.infer<typeof AcceptConsentsSchema>;

/** Any account may ask to be deleted; it completes once no books are out (BKZ-20). */
export const DeletionRequestInputSchema = z
  .strictObject({ reason: z.string().trim().max(500).optional() })
  .meta({ id: 'DeletionRequestInput' });
export type DeletionRequestInput = z.infer<typeof DeletionRequestInputSchema>;

/* Catalogue (BKZ-19) ----------------------------------------------------------------------- */

/** A title as subscribers see it: availability, never copy counts or codes. */
export const CatalogueTitleSchema = z
  .strictObject({
    id: UuidSchema,
    name: z.string().min(1),
    authors: z.array(z.string().min(1)).min(1),
    coverUrl: z.url().nullable(),
    categories: z.array(RefSchema),
    /** At least one AVAILABLE copy right now. */
    available: z.boolean(),
    inBucketList: z.boolean(),
  })
  .meta({ id: 'CatalogueTitle' });
export type CatalogueTitle = z.infer<typeof CatalogueTitleSchema>;

export const CatalogueTitleDetailSchema = CatalogueTitleSchema.extend({
  subtitle: z.string().nullable(),
  publisher: z.string().min(1),
  publishedYear: z.int().nullable(),
  pageCount: z.int().min(1).nullable(),
  description: z.string().nullable(),
  /** In display order; the first is the cover. */
  images: z.array(z.strictObject({ url: z.url(), alt: z.string() })),
  tags: z.array(RefSchema),
}).meta({ id: 'CatalogueTitleDetail' });
export type CatalogueTitleDetail = z.infer<typeof CatalogueTitleDetailSchema>;

export const CatalogueTitlePageSchema = pageOf(CatalogueTitleSchema, 'CatalogueTitlePage');
export type CatalogueTitlePage = z.infer<typeof CatalogueTitlePageSchema>;

/** Archived titles never appear. */
export const BrowseCatalogueQuerySchema = PageQuerySchema.extend({
  /** Matches name or author. */
  q: z.string().trim().min(1).max(100).optional(),
  categoryId: UuidSchema.optional(),
  tagId: UuidSchema.optional(),
  availability: TitleAvailabilitySchema.optional(),
}).meta({ id: 'BrowseCatalogueQuery' });
export type BrowseCatalogueQuery = z.infer<typeof BrowseCatalogueQuerySchema>;

export const CustomerHomeSchema = z
  .strictObject({
    /** The live ad banner, or null outside its window (BKZ-36). */
    banner: z
      .strictObject({ imageUrl: z.url(), altText: z.string(), linkUrl: HttpsUrlSchema.nullable() })
      .nullable(),
    categories: z.array(
      z.strictObject({
        id: UuidSchema,
        name: z.string(),
        slug: z.string(),
        titleCount: z.int().min(0),
      }),
    ),
    newArrivals: z.array(CatalogueTitleSchema),
  })
  .meta({ id: 'CustomerHome' });
export type CustomerHome = z.infer<typeof CustomerHomeSchema>;

/* Plans, subscription and payments (BKZ-22, BKZ-23) ---------------------------------------- */

/** An active plan a subscriber can choose. Fees are placeholders until DECISION-10. */
export const AvailablePlanSchema = z
  .strictObject({
    id: UuidSchema,
    name: z.string().min(1),
    description: z.string().nullable(),
    booksPerBatch: BooksPerBatchSchema,
    monthlyFeePaise: MonthlyFeePaiseSchema,
    depositPaise: DepositPaiseSchema,
  })
  .meta({ id: 'AvailablePlan' });
export type AvailablePlan = z.infer<typeof AvailablePlanSchema>;

export const AvailablePlanListSchema = z
  .strictObject({ items: z.array(AvailablePlanSchema) })
  .meta({ id: 'AvailablePlanList' });
export type AvailablePlanList = z.infer<typeof AvailablePlanListSchema>;

/**
 * Starts the gateway checkout. Only the plan: amounts always come from the server, never from the
 * app. Needs an Idempotency-Key header. It never changes subscription state (hard rule 4).
 */
export const CheckoutRequestSchema = z
  .strictObject({ planId: UuidSchema })
  .meta({ id: 'CheckoutRequest' });
export type CheckoutRequest = z.infer<typeof CheckoutRequestSchema>;

/** What the gateway's checkout sheet needs. No secret: the key id is public. */
export const CheckoutSessionSchema = z
  .strictObject({
    subscriptionId: UuidSchema,
    gateway: z.literal('RAZORPAY'),
    gatewayKeyId: z.string().min(1),
    gatewaySubscriptionId: z.string().min(1),
    /** First month plus the deposit, if the plan has one (DECISION-07). */
    firstChargePaise: PaiseSchema.min(1),
    prefill: z.strictObject({
      name: z.string().nullable(),
      email: EmailSchema.nullable(),
      phone: IndianMobileSchema.nullable(),
    }),
  })
  .meta({ id: 'CheckoutSession' });
export type CheckoutSession = z.infer<typeof CheckoutSessionSchema>;

export const MySubscriptionSchema = z
  .strictObject({
    id: UuidSchema,
    plan: RefSchema,
    booksPerBatch: BooksPerBatchSchema,
    monthlyFeePaise: MonthlyFeePaiseSchema,
    status: SubscriptionStatusSchema,
    currentPeriodStart: IsoDateSchema.nullable(),
    currentPeriodEnd: IsoDateSchema.nullable(),
    /** The day a scheduled cancellation takes effect (BR-07). */
    cancelAt: IsoDateSchema.nullable(),
    /** While PAST_DUE: the gateway page to retry the payment. */
    retryPaymentUrl: HttpsUrlSchema.nullable(),
  })
  .meta({ id: 'MySubscription' });
export type MySubscription = z.infer<typeof MySubscriptionSchema>;

/** Poll this after checkout: the status changes only when the gateway's webhook arrives. */
export const MySubscriptionStateSchema = z
  .strictObject({ subscription: MySubscriptionSchema.nullable() })
  .meta({ id: 'MySubscriptionState' });
export type MySubscriptionState = z.infer<typeof MySubscriptionStateSchema>;

export const MyPaymentSchema = z
  .strictObject({
    id: UuidSchema,
    kind: PaymentKindSchema,
    status: PaymentStatusSchema,
    amountPaise: PaiseSchema,
    refundedPaise: PaiseSchema,
    method: PaymentMethodSchema.nullable(),
    billingPeriodStart: IsoDateSchema.nullable(),
    paidAt: IsoDateTimeSchema.nullable(),
    createdAt: IsoDateTimeSchema,
  })
  .meta({ id: 'MyPayment' });
export type MyPayment = z.infer<typeof MyPaymentSchema>;

export const MyPaymentPageSchema = pageOf(MyPaymentSchema, 'MyPaymentPage');
export type MyPaymentPage = z.infer<typeof MyPaymentPageSchema>;

/* Bucket list (BKZ-24, BKZ-25) ------------------------------------------------------------- */

/** Why submitting is not possible right now, or null when it is. */
export const BucketListBlockSchema = z
  .enum(['LOCKED', 'TOO_FEW_TITLES', 'TOO_MANY_TITLES', 'NOT_APPROVED', 'SUBSCRIPTION_NOT_ACTIVE'])
  .meta({ id: 'BucketListBlock' });

export const MyBucketListSchema = z
  .strictObject({
    id: UuidSchema,
    status: BucketListStatusSchema,
    items: z
      .array(z.strictObject({ priority: z.int().min(1), title: CatalogueTitleSchema }))
      .max(BUCKET_LIST_MAX_TITLES),
    minTitles: z.literal(BUCKET_LIST_MIN_TITLES),
    maxTitles: z.literal(BUCKET_LIST_MAX_TITLES),
    /** The plan's N, when there is a subscription. */
    booksPerBatch: BooksPerBatchSchema.nullable(),
    submittedAt: IsoDateTimeSchema.nullable(),
    /** Staff's note when the list was returned. */
    returnNote: z.string().nullable(),
    submitBlockedBy: BucketListBlockSchema.nullable(),
  })
  .meta({ id: 'MyBucketList' });
export type MyBucketList = z.infer<typeof MyBucketListSchema>;

/**
 * Saves the list while it's editable: add, remove and reorder in one call (priority = position).
 * 0–10 titles while drafting; submitting needs 6–10 (BR-02). Refused with BUCKET_LIST_LOCKED while
 * SUBMITTED (BR-04).
 */
export const BucketListDraftSchema = z
  .strictObject({
    titleIds: z
      .array(UuidSchema)
      .max(BUCKET_LIST_MAX_TITLES)
      .refine((ids) => new Set(ids).size === ids.length, 'A title can be in the list only once'),
  })
  .meta({ id: 'BucketListDraft' });
export type BucketListDraft = z.infer<typeof BucketListDraftSchema>;

/* My books (BKZ-33) ------------------------------------------------------------------------ */

export const MyVisitSchema = z
  .strictObject({
    type: DeliveryTaskTypeSchema,
    status: DeliveryTaskStatusSchema,
    slot: SlotWindowSchema,
  })
  .meta({ id: 'MyVisit', description: 'The next delivery or pickup for a batch' });

export const MyBatchSchema = z
  .strictObject({
    id: UuidSchema,
    reference: z.string(),
    status: BatchStatusSchema,
    items: z.array(
      z.strictObject({ title: RefSchema, coverUrl: z.url().nullable(), code: CopyCodeSchema }),
    ),
    /** Confirmed → Dispatched → Delivered → Pickup scheduled → Returned, with times. */
    timeline: z.array(z.strictObject({ status: BatchStatusSchema, at: IsoDateTimeSchema })),
    nextVisit: MyVisitSchema.nullable(),
  })
  .meta({ id: 'MyBatch' });
export type MyBatch = z.infer<typeof MyBatchSchema>;

/** Why a replenishment can't be requested right now, or null when it can. */
export const ReplenishmentBlockSchema = z
  .enum(['NO_BATCH_AT_HOME', 'ALREADY_REQUESTED', 'LIMIT_THIS_PERIOD', 'SUBSCRIPTION_NOT_ACTIVE'])
  .meta({ id: 'ReplenishmentBlock' });

export const MyReplenishmentSchema = z
  .strictObject({
    id: UuidSchema,
    status: ReplenishmentStatusSchema,
    slot: SlotWindowSchema,
    billingPeriodStart: IsoDateSchema,
    requestedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'MyReplenishment' });
export type MyReplenishment = z.infer<typeof MyReplenishmentSchema>;

/**
 * The My books tab. With a swap (BR-03 swap rule) a subscriber can briefly have the batch at home
 * or on its way (`current`) and the previous one coming back (`returning`).
 */
export const MyBooksSchema = z
  .strictObject({
    current: MyBatchSchema.nullable(),
    returning: MyBatchSchema.nullable(),
    replenishment: MyReplenishmentSchema.nullable(),
    replenishmentBlockedBy: ReplenishmentBlockSchema.nullable(),
  })
  .meta({ id: 'MyBooks' });
export type MyBooks = z.infer<typeof MyBooksSchema>;

export const MyBatchSummarySchema = z
  .strictObject({
    id: UuidSchema,
    reference: z.string(),
    status: BatchStatusSchema,
    copyCount: z.int().min(1),
    deliveredAt: IsoDateTimeSchema.nullable(),
    closedAt: IsoDateTimeSchema.nullable(),
  })
  .meta({ id: 'MyBatchSummary' });
export const MyBatchPageSchema = pageOf(MyBatchSummarySchema, 'MyBatchPage');
export type MyBatchPage = z.infer<typeof MyBatchPageSchema>;

/** A pickup or delivery window as subscribers see it: available or not, never capacity numbers. */
export const CustomerSlotSchema = z
  .strictObject({
    id: UuidSchema,
    date: IsoDateSchema,
    startTime: TimeOfDaySchema,
    endTime: TimeOfDaySchema,
    available: z.boolean(),
  })
  .meta({ id: 'CustomerSlot' });
export const CustomerSlotListSchema = z
  .strictObject({ items: z.array(CustomerSlotSchema) })
  .meta({ id: 'CustomerSlotList' });
export type CustomerSlotList = z.infer<typeof CustomerSlotListSchema>;

export const ListCustomerSlotsQuerySchema = z
  .object({ from: IsoDateSchema, to: IsoDateSchema })
  .meta({ id: 'ListCustomerSlotsQuery' });

/**
 * Asks for a full-batch swap in a slot. Refused with REPLENISHMENT_LIMIT (one per billing period,
 * BR-05), SLOT_FULL, or SUBSCRIPTION_NOT_ACTIVE (BR-06).
 */
export const ReplenishmentCreateSchema = z
  .strictObject({ slotId: UuidSchema })
  .meta({ id: 'ReplenishmentCreate' });
export type ReplenishmentCreate = z.infer<typeof ReplenishmentCreateSchema>;
