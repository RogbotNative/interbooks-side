import { z } from 'zod';
import { IsoDateTimeSchema, PaiseSchema, textSchema, UuidSchema } from './common.js';

/** Subscription plans (BKZ-20). Super Admin only. */

/** BR-01: a plan's books per batch, N, is between 6 and 10. */
export const BOOKS_PER_BATCH_MIN = 6;
export const BOOKS_PER_BATCH_MAX = 10;

export const BooksPerBatchSchema = z.int().min(BOOKS_PER_BATCH_MIN).max(BOOKS_PER_BATCH_MAX);

/**
 * The monthly fee, in paise. Configurable per plan, with no ceiling here.
 * TODO(DECISION-10): fees are still pending with the client. Above ₹15,000 a month, UPI AutoPay
 * renewals need the customer's approval each time; should the admin warn when a fee crosses it?
 */
export const MonthlyFeePaiseSchema = PaiseSchema.min(1);

/**
 * Optional refundable deposit, charged once with the first payment. 0 means no deposit.
 * TODO(DECISION-07): deposit and damage-fee policy is still pending with the client.
 */
export const DepositPaiseSchema = PaiseSchema;

export const PlanSchema = z
  .strictObject({
    id: UuidSchema,
    name: z.string().min(1),
    description: z.string().nullable(),
    booksPerBatch: BooksPerBatchSchema,
    monthlyFeePaise: MonthlyFeePaiseSchema,
    depositPaise: DepositPaiseSchema,
    /** Inactive plans can't be chosen by new subscribers; existing subscriptions continue. */
    active: z.boolean(),
    activeSubscriberCount: z.int().min(0),
    createdAt: IsoDateTimeSchema,
    updatedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'Plan' });
export type Plan = z.infer<typeof PlanSchema>;

export const PlanListSchema = z
  .strictObject({ items: z.array(PlanSchema) })
  .meta({ id: 'PlanList', description: 'Every plan (a short, unpaged list)' });
export type PlanList = z.infer<typeof PlanListSchema>;

export const PlanCreateSchema = z
  .strictObject({
    name: textSchema(60),
    description: z.string().trim().max(500).optional(),
    booksPerBatch: BooksPerBatchSchema,
    monthlyFeePaise: MonthlyFeePaiseSchema,
    depositPaise: DepositPaiseSchema,
  })
  .meta({ id: 'PlanCreate' });
export type PlanCreate = z.infer<typeof PlanCreateSchema>;

/**
 * TODO(BKZ-22): a fee change needs a new gateway plan; existing subscriptions keep the old fee
 * until the client decides otherwise (DECISION-10).
 */
export const PlanUpdateSchema = PlanCreateSchema.partial()
  .refine((value) => Object.keys(value).length > 0, 'Send at least one field to change')
  .meta({ id: 'PlanUpdate' });
export type PlanUpdate = z.infer<typeof PlanUpdateSchema>;
