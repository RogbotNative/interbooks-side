import { z } from 'zod';
import { FileKeySchema, IsoDateTimeSchema, PageQuerySchema, pageOf, UuidSchema } from './common.js';

/**
 * CSV catalogue import (BKZ-13): upload → dry run with row-level errors → commit the valid rows.
 * Rows upsert by ISBN + edition. Commit is idempotent.
 */

export const CatalogueImportStatusSchema = z
  .enum(['VALIDATING', 'READY', 'HAS_ERRORS', 'COMMITTING', 'COMMITTED', 'FAILED'])
  .meta({
    id: 'CatalogueImportStatus',
    description: 'READY = no errors; HAS_ERRORS = only the valid rows can be committed',
  });
export type CatalogueImportStatus = z.infer<typeof CatalogueImportStatusSchema>;

export const ImportRowErrorSchema = z
  .strictObject({
    /** 1-based, counting the header as row 1. */
    row: z.int().min(2),
    column: z.string().nullable(),
    message: z.string().min(1),
  })
  .meta({ id: 'ImportRowError' });
export type ImportRowError = z.infer<typeof ImportRowErrorSchema>;

export const CatalogueImportSchema = z
  .strictObject({
    id: UuidSchema,
    fileName: z.string().min(1),
    status: CatalogueImportStatusSchema,
    totalRows: z.int().min(0),
    validRows: z.int().min(0),
    errorRows: z.int().min(0),
    /** Titles the commit would create and update. */
    newTitles: z.int().min(0),
    updatedTitles: z.int().min(0),
    errors: z.array(ImportRowErrorSchema),
    createdAt: IsoDateTimeSchema,
    createdByName: z.string().min(1),
    committedAt: IsoDateTimeSchema.nullable(),
  })
  .meta({ id: 'CatalogueImport' });
export type CatalogueImport = z.infer<typeof CatalogueImportSchema>;

export const CatalogueImportPageSchema = pageOf(CatalogueImportSchema, 'CatalogueImportPage');
export type CatalogueImportPage = z.infer<typeof CatalogueImportPageSchema>;

export const ListImportsQuerySchema = PageQuerySchema.meta({ id: 'ListImportsQuery' });

export const CatalogueImportCreateSchema = z
  .strictObject({
    /** From an upload with purpose CSV_IMPORT. */
    fileKey: FileKeySchema,
    fileName: z.string().trim().min(1).max(200),
  })
  .meta({ id: 'CatalogueImportCreate' });
export type CatalogueImportCreate = z.infer<typeof CatalogueImportCreateSchema>;
