import { z } from 'zod';

/**
 * Building blocks every module uses (ARCHITECTURE.md §3). Change these with care: they shape
 * every request and response in the API.
 */

/** Every id in the API is a UUID v4. */
export const UuidSchema = z.uuidv4();

/** An instant, ISO 8601 in UTC (`2026-11-30T10:15:00.000Z`). Apps display it in IST. */
export const IsoDateTimeSchema = z.iso.datetime();

/** A calendar day (`2026-11-30`), used for slots, billing periods and filters. */
export const IsoDateSchema = z.iso.date();

/** A time of day in 24-hour `HH:mm`, IST (slot windows). */
export const TimeOfDaySchema = z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/, 'Use HH:mm');

/** Money as an integer number of paise (AGENTS.md hard rule 3). Never a float. */
export const PaiseSchema = z.int().min(0);

/** Physical copy codes, printed on the copy's label: `BKZ-000123`. */
export const CopyCodeSchema = z.string().regex(/^BKZ-\d{6}$/, 'Use BKZ- followed by 6 digits');

/** An Indian mobile number in E.164: `+91` then 10 digits starting 6–9. */
export const IndianMobileSchema = z
  .string()
  .regex(/^\+91[6-9]\d{9}$/, 'Use +91 followed by a 10-digit mobile number');

/** A six-digit Indian PIN code (never starts with 0). */
export const PincodeSchema = z.string().regex(/^[1-9]\d{5}$/, 'Use a 6-digit PIN code');

/**
 * ISBN-13, digits only. The pattern is the contract; the API also checks the check digit when it
 * stores one (BKZ-12/13).
 */
export const Isbn13Schema = z.string().regex(/^97[89]\d{10}$/, 'Use a 13-digit ISBN');

export const EmailSchema = z.email().max(254);

/** Free text a person typed: trimmed, never empty. */
export const textSchema = (max: number) => z.string().trim().min(1).max(max);

/** A note or reason a staff member must give (rejections, suspensions, write-offs…). */
export const ReasonSchema = z.string().trim().min(3).max(500);

/** A public https link (ad banner targets, gateway dashboard links). */
export const HttpsUrlSchema = z.url({ protocol: /^https$/ }).max(2048);

/**
 * A storage key the API issued with a signed upload URL (see uploads.ts). Apps pass it back
 * unchanged; they never build one.
 */
export const FileKeySchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9/_.-]{2,255}$/, 'Use the fileKey the upload endpoint returned');

/** `{ id, name }` reference shown next to another record. */
export const RefSchema = z.strictObject({ id: UuidSchema, name: z.string().min(1) }).meta({
  id: 'Ref',
  description: 'A short reference to another record',
});
export type Ref = z.infer<typeof RefSchema>;

/**
 * Any JSON object (audit snapshots). A loose object rather than z.record, whose OpenAPI form the
 * client generator rejects when nullable.
 */
export const JsonObjectSchema = z.looseObject({});

/* ------------------------------------------------------------------------------------------ */
/* Cursor pagination: `?cursor=…&limit=…` → `{ items, nextCursor }`                            */
/* ------------------------------------------------------------------------------------------ */

export const PAGE_LIMIT_DEFAULT = 25;
export const PAGE_LIMIT_MAX = 100;

/** Query parameters every list endpoint accepts. Unknown query parameters are ignored. */
export const PageQuerySchema = z.object({
  /** Opaque: pass back `nextCursor` from the previous page unchanged. */
  cursor: z.string().min(1).max(500).optional(),
  limit: z.coerce
    .number<number>()
    .int()
    .min(1)
    .max(PAGE_LIMIT_MAX)
    .default(PAGE_LIMIT_DEFAULT)
    .optional(),
});
export type PageQuery = z.infer<typeof PageQuerySchema>;

/** A page of `item`, named `id` in the OpenAPI document (e.g. `TitlePage`). */
export function pageOf<T extends z.ZodType>(item: T, id: string) {
  return z
    .strictObject({
      items: z.array(item),
      /** null on the last page. */
      nextCursor: z.string().min(1).nullable(),
    })
    .meta({ id, description: `One page of results; nextCursor is null on the last page` });
}

/* ------------------------------------------------------------------------------------------ */
/* Errors: `{ code, message, details? }` with stable machine codes, never a stack trace        */
/* ------------------------------------------------------------------------------------------ */

export const ErrorCodeSchema = z
  .enum([
    // Generic
    'VALIDATION_FAILED',
    'UNAUTHENTICATED',
    'FORBIDDEN',
    'NOT_FOUND',
    'CONFLICT',
    'RATE_LIMITED',
    'NOT_IMPLEMENTED',
    'INTERNAL',
    // State machines (docs/PRODUCT.md §4)
    'ILLEGAL_TRANSITION',
    // Auth (BKZ-10)
    'INVALID_CREDENTIALS',
    'ACCOUNT_LOCKED',
    'ACCOUNT_INACTIVE',
    'TOKEN_INVALID',
    // Catalogue (BKZ-12/13)
    'TITLE_HAS_COPIES_OUT',
    'DUPLICATE_ISBN',
    'IMPORT_HAS_ERRORS',
    // Subscribers and plans (BKZ-20)
    'BOOKS_STILL_OUT',
    'PLAN_INACTIVE',
    // Bucket lists and batches (BKZ-24/26)
    'BUCKET_LIST_LOCKED',
    'BUCKET_LIST_NOT_SUBMITTED',
    'COPY_NOT_AVAILABLE',
    'OPEN_BATCH_EXISTS',
    'BATCH_TOO_LARGE',
    // Deliveries (BKZ-29)
    'SLOT_FULL',
    'TASK_ALREADY_STARTED',
    // Staff (BKZ-11)
    'LAST_SUPER_ADMIN',
    // Customer and Delivery personas (BKZ-10/20/22/24/26/29)
    'OTP_INVALID',
    'OTP_EXPIRED',
    'NOT_APPROVED',
    'SUBSCRIPTION_NOT_ACTIVE',
    'ALREADY_SUBSCRIBED',
    'VISIT_SCHEDULED',
    'REPLENISHMENT_LIMIT',
    'IDEMPOTENCY_KEY_REUSED',
  ])
  .meta({ id: 'ErrorCode', description: 'Stable machine-readable error code' });
export type ErrorCode = z.infer<typeof ErrorCodeSchema>;

export const ApiErrorSchema = z
  .strictObject({
    code: ErrorCodeSchema,
    message: z.string().min(1),
    details: z.record(z.string(), z.unknown()).optional(),
  })
  .meta({ id: 'ApiErrorBody', description: 'Every error response body' });
export type ApiErrorBody = z.infer<typeof ApiErrorSchema>;
