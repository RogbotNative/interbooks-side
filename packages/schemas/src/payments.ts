import { z } from 'zod';
import {
  HttpsUrlSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  PaiseSchema,
  pageOf,
  RefSchema,
  UuidSchema,
} from './common.js';
import { PaymentStatusSchema } from './state-machines.js';
import { SubscriptionSummarySchema } from './subscribers.js';

/**
 * The payments view (BKZ-22). Super Admin only; read-only. Every row comes from the gateway's
 * webhooks (hard rule 4). Refunds happen in the gateway dashboard and arrive here by webhook.
 * No card data ever reaches InterBooks Café (BR-09): only the gateway's ids and the method family.
 */

export const PaymentKindSchema = z
  .enum(['SUBSCRIPTION_CHARGE', 'DEPOSIT'])
  .meta({ id: 'PaymentKind' });
export type PaymentKind = z.infer<typeof PaymentKindSchema>;

export const PaymentMethodSchema = z
  .enum(['UPI', 'CARD', 'NETBANKING', 'WALLET', 'OTHER'])
  .meta({ id: 'PaymentMethod', description: 'Method family only; never card details' });
export type PaymentMethod = z.infer<typeof PaymentMethodSchema>;

export const PaymentSchema = z
  .strictObject({
    id: UuidSchema,
    subscriber: RefSchema,
    kind: PaymentKindSchema,
    status: PaymentStatusSchema,
    amountPaise: PaiseSchema,
    refundedPaise: PaiseSchema,
    method: PaymentMethodSchema.nullable(),
    gatewayPaymentId: z.string().min(1),
    /** "Refund in gateway": opens this payment in the gateway dashboard. */
    gatewayDashboardUrl: HttpsUrlSchema,
    /** The billing period a subscription charge pays for. */
    billingPeriodStart: IsoDateSchema.nullable(),
    failureReason: z.string().nullable(),
    paidAt: IsoDateTimeSchema.nullable(),
    createdAt: IsoDateTimeSchema,
  })
  .meta({ id: 'Payment' });
export type Payment = z.infer<typeof PaymentSchema>;

export const RefundSchema = z
  .strictObject({
    id: UuidSchema,
    amountPaise: PaiseSchema.min(1),
    gatewayRefundId: z.string().min(1),
    createdAt: IsoDateTimeSchema,
  })
  .meta({ id: 'Refund' });
export type Refund = z.infer<typeof RefundSchema>;

export const PaymentDetailSchema = PaymentSchema.extend({
  refunds: z.array(RefundSchema),
  subscription: SubscriptionSummarySchema.nullable(),
}).meta({ id: 'PaymentDetail' });
export type PaymentDetail = z.infer<typeof PaymentDetailSchema>;

export const PaymentPageSchema = pageOf(PaymentSchema, 'PaymentPage');
export type PaymentPage = z.infer<typeof PaymentPageSchema>;

export const ListPaymentsQuerySchema = PageQuerySchema.extend({
  status: PaymentStatusSchema.optional(),
  kind: PaymentKindSchema.optional(),
  subscriberId: UuidSchema.optional(),
  /** Matches the subscriber's name or the gateway payment id. */
  q: z.string().trim().min(1).max(100).optional(),
  /** Created on or after this day (IST). */
  from: IsoDateSchema.optional(),
  /** Created on or before this day (IST). */
  to: IsoDateSchema.optional(),
}).meta({ id: 'ListPaymentsQuery' });
export type ListPaymentsQuery = z.infer<typeof ListPaymentsQuerySchema>;
