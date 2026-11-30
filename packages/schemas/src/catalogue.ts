import { z } from 'zod';
import {
  CopyCodeSchema,
  FileKeySchema,
  Isbn13Schema,
  IsoDateSchema,
  IsoDateTimeSchema,
  PageQuerySchema,
  pageOf,
  ReasonSchema,
  RefSchema,
  textSchema,
  UuidSchema,
} from './common.js';
import { CopyConditionSchema, CopyStatusSchema } from './state-machines.js';

/** Catalogue and inventory (BKZ-12): titles, copies, categories, tags and title images. */

/* Categories and tags ------------------------------------------------------------------------ */

export const CategorySchema = z
  .strictObject({
    id: UuidSchema,
    name: z.string().min(1),
    slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    titleCount: z.int().min(0),
  })
  .meta({ id: 'Category' });
export type Category = z.infer<typeof CategorySchema>;

export const CategoryListSchema = z
  .strictObject({ items: z.array(CategorySchema) })
  .meta({ id: 'CategoryList', description: 'Every category (a short, unpaged list)' });
export type CategoryList = z.infer<typeof CategoryListSchema>;

export const CategoryInputSchema = z
  .strictObject({ name: textSchema(60) })
  .meta({ id: 'CategoryInput' });
export type CategoryInput = z.infer<typeof CategoryInputSchema>;

export const TagSchema = z
  .strictObject({ id: UuidSchema, name: z.string().min(1), titleCount: z.int().min(0) })
  .meta({ id: 'Tag' });
export type Tag = z.infer<typeof TagSchema>;

export const TagListSchema = z
  .strictObject({ items: z.array(TagSchema) })
  .meta({ id: 'TagList', description: 'Every tag (a short, unpaged list)' });
export type TagList = z.infer<typeof TagListSchema>;

export const TagInputSchema = z.strictObject({ name: textSchema(40) }).meta({ id: 'TagInput' });
export type TagInput = z.infer<typeof TagInputSchema>;

/* Titles ------------------------------------------------------------------------------------- */

export const TitleStatusSchema = z
  .enum(['ACTIVE', 'ARCHIVED'])
  .meta({ id: 'TitleStatus', description: 'Archived titles are hidden from subscribers' });
export type TitleStatus = z.infer<typeof TitleStatusSchema>;

/** How many copies of a title are in each status. */
export const CopyCountsSchema = z
  .strictObject({
    total: z.int().min(0),
    available: z.int().min(0),
    reserved: z.int().min(0),
    outWithSubscriber: z.int().min(0),
    inInspection: z.int().min(0),
    damaged: z.int().min(0),
    retired: z.int().min(0),
  })
  .meta({ id: 'CopyCounts' });
export type CopyCounts = z.infer<typeof CopyCountsSchema>;

export const TitleImageSchema = z
  .strictObject({
    fileKey: FileKeySchema,
    url: z.url(),
    alt: z.string().max(200),
    /** 0 is the cover. */
    position: z.int().min(0),
  })
  .meta({ id: 'TitleImage' });
export type TitleImage = z.infer<typeof TitleImageSchema>;

/** A row in the inventory list. */
export const TitleSummarySchema = z
  .strictObject({
    id: UuidSchema,
    name: z.string().min(1),
    authors: z.array(z.string().min(1)).min(1),
    publisher: z.string().min(1),
    isbn13: Isbn13Schema.nullable(),
    coverUrl: z.url().nullable(),
    status: TitleStatusSchema,
    categories: z.array(RefSchema),
    copyCounts: CopyCountsSchema,
    updatedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'TitleSummary' });
export type TitleSummary = z.infer<typeof TitleSummarySchema>;

export const TitleSchema = TitleSummarySchema.extend({
  subtitle: z.string().nullable(),
  edition: z.string().nullable(),
  publishedYear: z.int().min(1450).max(2100).nullable(),
  pageCount: z.int().min(1).max(5000).nullable(),
  description: z.string().nullable(),
  tags: z.array(RefSchema),
  images: z.array(TitleImageSchema),
  createdAt: IsoDateTimeSchema,
}).meta({ id: 'Title', description: 'A title with everything the edit form needs' });
export type Title = z.infer<typeof TitleSchema>;

export const TitlePageSchema = pageOf(TitleSummarySchema, 'TitlePage');
export type TitlePage = z.infer<typeof TitlePageSchema>;

export const TitleAvailabilitySchema = z
  .enum(['IN_STOCK', 'OUT_OF_STOCK'])
  .meta({ id: 'TitleAvailability', description: 'IN_STOCK = at least one AVAILABLE copy' });

export const ListTitlesQuerySchema = PageQuerySchema.extend({
  /** Matches name, author, publisher or ISBN. */
  q: z.string().trim().min(1).max(100).optional(),
  categoryId: UuidSchema.optional(),
  tagId: UuidSchema.optional(),
  status: TitleStatusSchema.optional(),
  availability: TitleAvailabilitySchema.optional(),
}).meta({ id: 'ListTitlesQuery' });
export type ListTitlesQuery = z.infer<typeof ListTitlesQuerySchema>;

const TitleImageInputSchema = z.strictObject({
  fileKey: FileKeySchema,
  alt: z.string().trim().max(200).optional(),
});

export const TitleCreateSchema = z
  .strictObject({
    name: textSchema(200),
    subtitle: z.string().trim().max(200).optional(),
    authors: z.array(textSchema(120)).min(1).max(10),
    publisher: textSchema(120),
    isbn13: Isbn13Schema.optional(),
    edition: z.string().trim().max(60).optional(),
    publishedYear: z.int().min(1450).max(2100).optional(),
    pageCount: z.int().min(1).max(5000).optional(),
    description: z.string().trim().max(4000).optional(),
    /** Missing means none. No defaults here on purpose: TitleUpdate reuses these fields. */
    categoryIds: z.array(UuidSchema).max(10).optional(),
    tagIds: z.array(UuidSchema).max(20).optional(),
    /** In display order; the first is the cover. */
    images: z.array(TitleImageInputSchema).max(12).optional(),
  })
  .meta({ id: 'TitleCreate' });
export type TitleCreate = z.infer<typeof TitleCreateSchema>;

/** Only the fields sent change; a field left out stays as it is. Arrays replace the whole list. */
export const TitleUpdateSchema = TitleCreateSchema.partial()
  .refine((value) => Object.keys(value).length > 0, 'Send at least one field to change')
  .meta({ id: 'TitleUpdate' });
export type TitleUpdate = z.infer<typeof TitleUpdateSchema>;

/* Copies ------------------------------------------------------------------------------------- */

export const CopyBatchRefSchema = z
  .strictObject({ id: UuidSchema, reference: z.string().min(1), subscriberName: z.string() })
  .meta({ id: 'CopyBatchRef', description: 'The open batch a copy belongs to' });

export const CopySchema = z
  .strictObject({
    id: UuidSchema,
    code: CopyCodeSchema,
    title: RefSchema,
    status: CopyStatusSchema,
    condition: CopyConditionSchema,
    acquiredOn: IsoDateSchema,
    notes: z.string().nullable(),
    /** Set while the copy is RESERVED, OUT_WITH_SUBSCRIBER or IN_INSPECTION (BR-08). */
    currentBatch: CopyBatchRefSchema.nullable(),
    updatedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'Copy' });
export type Copy = z.infer<typeof CopySchema>;

export const CopyHistoryEntrySchema = z
  .strictObject({
    at: IsoDateTimeSchema,
    from: CopyStatusSchema.nullable(),
    to: CopyStatusSchema,
    note: z.string().nullable(),
    actorName: z.string().nullable(),
  })
  .meta({ id: 'CopyHistoryEntry', description: 'One status change; from is null on intake' });

export const CopyDetailSchema = CopySchema.extend({
  history: z.array(CopyHistoryEntrySchema),
}).meta({ id: 'CopyDetail' });
export type CopyDetail = z.infer<typeof CopyDetailSchema>;

export const CopyPageSchema = pageOf(CopySchema, 'CopyPage');
export type CopyPage = z.infer<typeof CopyPageSchema>;

export const ListCopiesQuerySchema = PageQuerySchema.extend({
  /** Matches the copy code or the title name. */
  q: z.string().trim().min(1).max(100).optional(),
  titleId: UuidSchema.optional(),
  status: CopyStatusSchema.optional(),
  condition: CopyConditionSchema.optional(),
}).meta({ id: 'ListCopiesQuery' });
export type ListCopiesQuery = z.infer<typeof ListCopiesQuerySchema>;

/** Adds new copies of a title; the API assigns the next BKZ codes. */
export const AddCopiesSchema = z
  .strictObject({
    count: z.int().min(1).max(50),
    condition: CopyConditionSchema,
    acquiredOn: IsoDateSchema.optional(),
    notes: z.string().trim().max(500).optional(),
  })
  .meta({ id: 'AddCopies' });
export type AddCopies = z.infer<typeof AddCopiesSchema>;

export const AddedCopiesSchema = z
  .strictObject({ items: z.array(CopySchema).min(1) })
  .meta({ id: 'AddedCopies' });
export type AddedCopies = z.infer<typeof AddedCopiesSchema>;

export const CopyUpdateSchema = z
  .strictObject({
    condition: CopyConditionSchema.optional(),
    notes: z.string().trim().max(500).nullable().optional(),
  })
  .meta({ id: 'CopyUpdate' });
export type CopyUpdate = z.infer<typeof CopyUpdateSchema>;

/**
 * A manual status change from inventory: repair (DAMAGED → AVAILABLE), retire
 * (AVAILABLE → RETIRED) or write-off (DAMAGED → RETIRED). Always with a note. The API checks the
 * pair against MANUAL_COPY_TRANSITIONS and answers ILLEGAL_TRANSITION otherwise.
 */
export const CopyStatusChangeSchema = z
  .strictObject({
    to: CopyStatusSchema.extract(['AVAILABLE', 'RETIRED']),
    note: ReasonSchema,
  })
  .meta({ id: 'CopyStatusChange' });
export type CopyStatusChange = z.infer<typeof CopyStatusChangeSchema>;
