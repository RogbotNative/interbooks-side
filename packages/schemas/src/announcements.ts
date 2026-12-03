import { z } from 'zod';
import { IsoDateTimeSchema, PageQuerySchema, pageOf, textSchema, UuidSchema } from './common.js';

/** In-app announcements (BKZ-34). In-app inbox only: no push, SMS or email (hard rule 7). */

export const AnnouncementAudienceSchema = z
  .enum(['ALL_SUBSCRIBERS', 'ALL_AGENTS', 'EVERYONE', 'ONE_USER'])
  .meta({ id: 'AnnouncementAudience' });
export type AnnouncementAudience = z.infer<typeof AnnouncementAudienceSchema>;

export const AnnouncementSchema = z
  .strictObject({
    id: UuidSchema,
    title: z.string().min(1),
    body: z.string().min(1),
    audience: AnnouncementAudienceSchema,
    /** Set only for ONE_USER. */
    recipient: z.strictObject({ id: UuidSchema, name: z.string() }).nullable(),
    recipientCount: z.int().min(0),
    readCount: z.int().min(0),
    createdAt: IsoDateTimeSchema,
    createdByName: z.string().min(1),
  })
  .meta({ id: 'Announcement' });
export type Announcement = z.infer<typeof AnnouncementSchema>;

export const AnnouncementPageSchema = pageOf(AnnouncementSchema, 'AnnouncementPage');
export type AnnouncementPage = z.infer<typeof AnnouncementPageSchema>;

export const ListAnnouncementsQuerySchema = PageQuerySchema.extend({
  audience: AnnouncementAudienceSchema.optional(),
}).meta({ id: 'ListAnnouncementsQuery' });

export const AnnouncementCreateSchema = z
  .strictObject({
    title: textSchema(80),
    body: textSchema(1000),
    audience: AnnouncementAudienceSchema,
    /** Required for ONE_USER; not allowed otherwise. */
    recipientUserId: UuidSchema.optional(),
  })
  .superRefine((value, ctx) => {
    if ((value.audience === 'ONE_USER') !== (value.recipientUserId !== undefined)) {
      ctx.addIssue({
        code: 'custom',
        path: ['recipientUserId'],
        message:
          value.audience === 'ONE_USER'
            ? 'Choose who gets this announcement'
            : 'Only a ONE_USER announcement has a recipient',
      });
    }
  })
  .meta({ id: 'AnnouncementCreate' });
export type AnnouncementCreate = z.infer<typeof AnnouncementCreateSchema>;
