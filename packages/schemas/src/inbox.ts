import { z } from 'zod';
import { IsoDateTimeSchema, PageQuerySchema, pageOf, UuidSchema } from './common.js';

/**
 * The in-app inbox (BKZ-34, BKZ-51) for subscribers and agents. In-app only: no push, SMS or email
 * (hard rule 7). The app refreshes it on open, on returning to the foreground and every 60 s while
 * open (BR-11), asking only for what changed with `updatedSince`.
 */

export const NotificationKindSchema = z
  .enum(['ANNOUNCEMENT', 'ACCOUNT', 'SUBSCRIPTION', 'BATCH', 'DELIVERY', 'TASK'])
  .meta({ id: 'NotificationKind', description: 'What an inbox item is about' });
export type NotificationKind = z.infer<typeof NotificationKindSchema>;

/** An app route such as `/my-books` or `/task/<id>`; never an external URL. */
export const DeepLinkSchema = z
  .string()
  .regex(/^\/[a-z0-9/_-]*$/i, 'Use an app route like /my-books');

export const NotificationSchema = z
  .strictObject({
    id: UuidSchema,
    kind: NotificationKindSchema,
    title: z.string().min(1),
    body: z.string().min(1),
    deepLink: DeepLinkSchema.nullable(),
    readAt: IsoDateTimeSchema.nullable(),
    createdAt: IsoDateTimeSchema,
    updatedAt: IsoDateTimeSchema,
  })
  .meta({ id: 'Notification' });
export type Notification = z.infer<typeof NotificationSchema>;

export const NotificationPageSchema = pageOf(NotificationSchema, 'NotificationPage');
export type NotificationPage = z.infer<typeof NotificationPageSchema>;

export const ListNotificationsQuerySchema = PageQuerySchema.extend({
  /** Only items created or changed after this instant (polling). */
  updatedSince: IsoDateTimeSchema.optional(),
}).meta({ id: 'ListNotificationsQuery' });
export type ListNotificationsQuery = z.infer<typeof ListNotificationsQuerySchema>;

export const UnreadCountSchema = z
  .strictObject({ unread: z.int().min(0) })
  .meta({ id: 'UnreadCount', description: 'The number on the bell badge' });
export type UnreadCount = z.infer<typeof UnreadCountSchema>;
