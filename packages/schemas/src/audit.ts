import { z } from 'zod';
import { IsoDateSchema, IsoDateTimeSchema, PageQuerySchema, pageOf, UuidSchema } from './common.js';
import { RoleSchema } from './roles.js';

/**
 * Audit log (BKZ-11): append-only, written in the same transaction as the change.
 * TODO(BKZ-11): Staff can open the audit log but must never see payment amounts (PRODUCT.md §2):
 * the API strips before/after for PAYMENT and SUBSCRIPTION entries when the caller is STAFF.
 */

export const AuditEntityTypeSchema = z
  .enum([
    'TITLE',
    'COPY',
    'CATEGORY',
    'TAG',
    'CATALOGUE_IMPORT',
    'SUBSCRIBER',
    'PLAN',
    'SUBSCRIPTION',
    'PAYMENT',
    'BUCKET_LIST',
    'BATCH',
    'DELIVERY_TASK',
    'AGENT',
    'STAFF',
    'ANNOUNCEMENT',
    'AD_BANNER',
    'SETTINGS',
  ])
  .meta({ id: 'AuditEntityType' });
export type AuditEntityType = z.infer<typeof AuditEntityTypeSchema>;

export const AuditEntrySchema = z
  .strictObject({
    id: UuidSchema,
    at: IsoDateTimeSchema,
    /** null for system actions (webhooks, jobs). */
    actor: z.strictObject({ id: UuidSchema, name: z.string(), role: RoleSchema }).nullable(),
    /** `<entity>.<verb>`, e.g. `subscriber.approve`, `copy.retire`. */
    action: z.string().regex(/^[a-z_]+\.[a-z_]+$/),
    entityType: AuditEntityTypeSchema,
    entityId: UuidSchema,
    /** One line for the list, e.g. "Approved Priya Raghavan". */
    summary: z.string().min(1),
    before: z.record(z.string(), z.unknown()).nullable(),
    after: z.record(z.string(), z.unknown()).nullable(),
    ip: z.string().nullable(),
  })
  .meta({ id: 'AuditEntry' });
export type AuditEntry = z.infer<typeof AuditEntrySchema>;

export const AuditPageSchema = pageOf(AuditEntrySchema, 'AuditPage');
export type AuditPage = z.infer<typeof AuditPageSchema>;

export const ListAuditQuerySchema = PageQuerySchema.extend({
  actorId: UuidSchema.optional(),
  entityType: AuditEntityTypeSchema.optional(),
  entityId: UuidSchema.optional(),
  from: IsoDateSchema.optional(),
  to: IsoDateSchema.optional(),
}).meta({ id: 'ListAuditQuery' });
export type ListAuditQuery = z.infer<typeof ListAuditQuerySchema>;
