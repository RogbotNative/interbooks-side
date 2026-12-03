import { z } from 'zod';
import { FileKeySchema, IsoDateTimeSchema } from './common.js';

/**
 * Signed upload URLs (DECISION-14): the API issues a short-lived URL, the app PUTs the file to it,
 * then sends the returned fileKey in the form. Apps never hold storage keys or URLs of their own.
 */

export const UploadPurposeSchema = z
  .enum(['TITLE_IMAGE', 'AD_BANNER_IMAGE', 'INSPECTION_PHOTO', 'CSV_IMPORT'])
  .meta({ id: 'UploadPurpose', description: 'Decides the bucket, allowed types and size limit' });
export type UploadPurpose = z.infer<typeof UploadPurposeSchema>;

const MB = 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** What each purpose accepts. Technical limits, not business rules. */
export const UPLOAD_RULES: Readonly<
  Record<UploadPurpose, { contentTypes: readonly string[]; maxBytes: number }>
> = {
  TITLE_IMAGE: { contentTypes: IMAGE_TYPES, maxBytes: 5 * MB },
  AD_BANNER_IMAGE: { contentTypes: IMAGE_TYPES, maxBytes: 5 * MB },
  INSPECTION_PHOTO: { contentTypes: IMAGE_TYPES, maxBytes: 8 * MB },
  CSV_IMPORT: { contentTypes: ['text/csv'], maxBytes: 10 * MB },
};

export const UploadRequestSchema = z
  .strictObject({
    purpose: UploadPurposeSchema,
    fileName: z.string().trim().min(1).max(200),
    contentType: z.string().min(1).max(100),
    sizeBytes: z.int().min(1),
  })
  .superRefine((value, ctx) => {
    const rules = UPLOAD_RULES[value.purpose];
    if (!rules.contentTypes.includes(value.contentType)) {
      ctx.addIssue({
        code: 'custom',
        path: ['contentType'],
        message: `Use one of: ${rules.contentTypes.join(', ')}`,
      });
    }
    if (value.sizeBytes > rules.maxBytes) {
      ctx.addIssue({
        code: 'custom',
        path: ['sizeBytes'],
        message: `The file must be at most ${rules.maxBytes / MB} MB`,
      });
    }
  })
  .meta({ id: 'UploadRequest' });
export type UploadRequest = z.infer<typeof UploadRequestSchema>;

export const UploadTicketSchema = z
  .strictObject({
    /** Send this back in the form once the upload succeeds. */
    fileKey: FileKeySchema,
    uploadUrl: z.url(),
    method: z.literal('PUT'),
    /** Send exactly these headers with the PUT. */
    headers: z.record(z.string(), z.string()),
    expiresAt: IsoDateTimeSchema,
  })
  .meta({ id: 'UploadTicket', description: 'A signed URL to PUT one file to (valid 10 minutes)' });
export type UploadTicket = z.infer<typeof UploadTicketSchema>;
