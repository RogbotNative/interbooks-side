import { z } from 'zod';
import {
  FileKeySchema,
  HttpsUrlSchema,
  IsoDateTimeSchema,
  textSchema,
  UuidSchema,
} from './common.js';

/**
 * The ad banner (BKZ-36): one banner in the Customer app's home slot, shown only inside its
 * window. The client's own promotions only, no ad network (DECISION-09). Super Admin only.
 */

export const AdBannerSchema = z
  .strictObject({
    id: UuidSchema,
    imageKey: FileKeySchema,
    imageUrl: z.url(),
    altText: z.string().min(1),
    linkUrl: HttpsUrlSchema.nullable(),
    startsAt: IsoDateTimeSchema,
    endsAt: IsoDateTimeSchema,
    /** True when now is inside the window: subscribers see it. */
    live: z.boolean(),
    updatedAt: IsoDateTimeSchema,
    updatedByName: z.string().min(1),
  })
  .meta({ id: 'AdBanner' });
export type AdBanner = z.infer<typeof AdBannerSchema>;

export const AdBannerStateSchema = z
  .strictObject({ banner: AdBannerSchema.nullable() })
  .meta({ id: 'AdBannerState', description: 'The banner, or null when none is set' });
export type AdBannerState = z.infer<typeof AdBannerStateSchema>;

export const AdBannerInputSchema = z
  .strictObject({
    /** From an upload with purpose AD_BANNER_IMAGE. */
    imageKey: FileKeySchema,
    altText: textSchema(200),
    linkUrl: HttpsUrlSchema.nullable(),
    startsAt: IsoDateTimeSchema,
    endsAt: IsoDateTimeSchema,
  })
  .refine((value) => Date.parse(value.endsAt) > Date.parse(value.startsAt), {
    path: ['endsAt'],
    message: 'The banner must end after it starts',
  })
  .meta({ id: 'AdBannerInput' });
export type AdBannerInput = z.infer<typeof AdBannerInputSchema>;
