import { z } from 'zod';
import { IsoDateTimeSchema, PaiseSchema } from './common.js';

/** Dashboard counts (BKZ-37). Each count links to a filtered list in the admin. */
export const DashboardSchema = z
  .strictObject({
    activeSubscribers: z.int().min(0),
    pendingApprovals: z.int().min(0),
    /** SUBMITTED lists with no open batch: the allocation queue (?queue=AWAITING_ALLOCATION). */
    bucketListsAwaitingAllocation: z.int().min(0),
    booksOut: z.int().min(0),
    booksAvailable: z.int().min(0),
    pendingReplenishments: z.int().min(0),
    deliveriesToday: z.int().min(0),
    awaitingInspection: z.int().min(0),
    failedPaymentsThisMonth: z.int().min(0).nullable(),
    /**
     * Captured payments this calendar month (IST), minus refunds. **null for Staff**: Staff never
     * sees revenue or payments (PRODUCT.md §2); the API leaves these out, not just the UI.
     */
    revenueThisMonthPaise: PaiseSchema.nullable(),
    asOf: IsoDateTimeSchema,
  })
  .meta({ id: 'Dashboard' });
export type Dashboard = z.infer<typeof DashboardSchema>;
