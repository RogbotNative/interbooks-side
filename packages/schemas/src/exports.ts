import type { z } from 'zod';
import { ListCopiesQuerySchema } from './catalogue.js';
import { ListPaymentsQuerySchema } from './payments.js';
import { ListSubscribersQuerySchema } from './subscribers.js';

/**
 * CSV exports (BKZ-37) take the same filters as the list they export, without paging. Each answers
 * `text/csv` (UTF-8, header row). Payments are Super Admin only.
 */

const NO_PAGING = { cursor: true, limit: true } as const;

export const ExportSubscribersQuerySchema = ListSubscribersQuerySchema.omit(NO_PAGING).meta({
  id: 'ExportSubscribersQuery',
});
export type ExportSubscribersQuery = z.infer<typeof ExportSubscribersQuerySchema>;

export const ExportInventoryQuerySchema = ListCopiesQuerySchema.omit(NO_PAGING).meta({
  id: 'ExportInventoryQuery',
});
export type ExportInventoryQuery = z.infer<typeof ExportInventoryQuerySchema>;

export const ExportPaymentsQuerySchema = ListPaymentsQuerySchema.omit(NO_PAGING).meta({
  id: 'ExportPaymentsQuery',
});
export type ExportPaymentsQuery = z.infer<typeof ExportPaymentsQuerySchema>;

/** The column headers of each export, in order, so the API and its tests can't drift. */
export const EXPORT_COLUMNS = {
  subscribers: [
    'id',
    'name',
    'phone',
    'email',
    'status',
    'city',
    'plan',
    'subscription_status',
    'joined_at',
  ],
  inventory: ['code', 'title', 'status', 'condition', 'acquired_on', 'current_batch'],
  payments: [
    'id',
    'subscriber',
    'kind',
    'status',
    'amount_paise',
    'refunded_paise',
    'method',
    'gateway_payment_id',
    'paid_at',
  ],
} as const;
