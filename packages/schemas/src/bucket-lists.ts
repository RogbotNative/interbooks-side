import { z } from 'zod';
import {
  IsoDateTimeSchema,
  PageQuerySchema,
  pageOf,
  ReasonSchema,
  RefSchema,
  UuidSchema,
} from './common.js';
import { BooksPerBatchSchema } from './plans.js';
import { BatchStatusSchema, BucketListStatusSchema } from './state-machines.js';

/** Bucket lists (BKZ-24): 6–10 titles in priority order, locked on submit (BR-02, BR-04). */

/** BR-02: a bucket list holds 6–10 titles. */
export const BUCKET_LIST_MIN_TITLES = 6;
export const BUCKET_LIST_MAX_TITLES = 10;

export const BucketListItemSchema = z
  .strictObject({
    /** 1 is the subscriber's first choice. */
    priority: z.int().min(1).max(BUCKET_LIST_MAX_TITLES),
    title: RefSchema,
    authors: z.array(z.string()),
    coverUrl: z.url().nullable(),
    /** AVAILABLE copies right now; allocation skips titles with 0 (BR-02). */
    availableCopies: z.int().min(0),
  })
  .meta({ id: 'BucketListItem' });
export type BucketListItem = z.infer<typeof BucketListItemSchema>;

/** A row in the submitted bucket lists queue. */
export const BucketListSummarySchema = z
  .strictObject({
    id: UuidSchema,
    subscriber: RefSchema,
    city: z.string().nullable(),
    planName: z.string().nullable(),
    booksPerBatch: BooksPerBatchSchema.nullable(),
    status: BucketListStatusSchema,
    itemCount: z.int().min(0).max(BUCKET_LIST_MAX_TITLES),
    /** Titles in the list that have at least one AVAILABLE copy. */
    allocatableCount: z.int().min(0).max(BUCKET_LIST_MAX_TITLES),
    submittedAt: IsoDateTimeSchema.nullable(),
    /**
     * The subscriber's batch going out or at home (CONFIRMED, DISPATCHED or DELIVERED), if any.
     * While there is one, confirming another is refused (BR-03, swap rule). A SUBMITTED list with
     * a CONFIRMED batch is already allocated and stays locked until dispatch (BR-04). A batch
     * coming back (PICKUP_SCHEDULED, RETURNED) doesn't count: the next batch can go out with it.
     */
    outgoingBatch: z
      .strictObject({ id: UuidSchema, reference: z.string(), status: BatchStatusSchema })
      .nullable(),
  })
  .meta({ id: 'BucketListSummary' });
export type BucketListSummary = z.infer<typeof BucketListSummarySchema>;

export const BucketListSchema = BucketListSummarySchema.extend({
  items: z.array(BucketListItemSchema).max(BUCKET_LIST_MAX_TITLES),
  /** Staff's note when the list was returned to the subscriber. */
  returnNote: z.string().nullable(),
  updatedAt: IsoDateTimeSchema,
}).meta({ id: 'BucketList' });
export type BucketList = z.infer<typeof BucketListSchema>;

export const BucketListPageSchema = pageOf(BucketListSummarySchema, 'BucketListPage');
export type BucketListPage = z.infer<typeof BucketListPageSchema>;

export const ListBucketListsQuerySchema = PageQuerySchema.extend({
  /** Defaults to SUBMITTED: the allocation queue. */
  status: BucketListStatusSchema.optional(),
  /**
   * AWAITING_ALLOCATION: SUBMITTED lists whose subscriber has no open batch (the dashboard tile).
   * ALLOCATED: SUBMITTED lists whose subscriber has one.
   */
  queue: z.enum(['AWAITING_ALLOCATION', 'ALLOCATED']).optional(),
  /** Matches the subscriber's name or phone. */
  q: z.string().trim().min(1).max(100).optional(),
}).meta({ id: 'ListBucketListsQuery' });
export type ListBucketListsQuery = z.infer<typeof ListBucketListsQuerySchema>;

export const ReturnBucketListSchema = z
  .strictObject({ note: ReasonSchema })
  .meta({ id: 'ReturnBucketList', description: 'Unlocks the list; the subscriber sees the note' });
export type ReturnBucketList = z.infer<typeof ReturnBucketListSchema>;

/**
 * The titles a subscriber submits, in priority order: 6–10, no repeats. Used by the Customer
 * bucket-list contract (mobile, BKZ-09 part 2).
 */
export const BucketListTitlesSchema = z
  .strictObject({
    titleIds: z
      .array(UuidSchema)
      .min(BUCKET_LIST_MIN_TITLES)
      .max(BUCKET_LIST_MAX_TITLES)
      .refine((ids) => new Set(ids).size === ids.length, 'A title can be in the list only once'),
  })
  .meta({ id: 'BucketListTitles' });
export type BucketListTitles = z.infer<typeof BucketListTitlesSchema>;
