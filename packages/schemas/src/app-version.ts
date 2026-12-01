import { z } from 'zod';
import { HttpsUrlSchema } from './common.js';

/**
 * App versions for website distribution (BKZ-40, BR-12). Below `minimumSupported` the app shows
 * only the update screen; below `latest` it offers a dismissible prompt.
 * TODO(DECISION-12): the policy (block versions older than the last two releases) is the adopted
 * default, still pending client sign-off. The numbers live in the database, never in the app.
 */

export const AppPlatformSchema = z.enum(['ANDROID', 'IOS']).meta({ id: 'AppPlatform' });
export type AppPlatform = z.infer<typeof AppPlatformSchema>;

/** `major.minor.patch`, e.g. 1.4.0. */
export const SemverSchema = z
  .string()
  .regex(/^\d{1,4}\.\d{1,4}\.\d{1,4}$/, 'Use a version like 1.4.0');

/** -1, 0 or 1, comparing two semver strings numerically (1.10.0 is after 1.9.0). */
export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i += 1) {
    const diff = (pa[i] ?? 0) - (pb[i] ?? 0);
    if (diff !== 0) return Math.sign(diff);
  }
  return 0;
}

export const AppVersionQuerySchema = z
  .object({ platform: AppPlatformSchema })
  .meta({ id: 'AppVersionQuery' });
export type AppVersionQuery = z.infer<typeof AppVersionQuerySchema>;

export const AppVersionSchema = z
  .strictObject({
    platform: AppPlatformSchema,
    latest: SemverSchema,
    minimumSupported: SemverSchema,
    /** The website download page (APK) or the unlisted App Store link. */
    downloadUrl: HttpsUrlSchema,
  })
  .refine((v) => compareVersions(v.minimumSupported, v.latest) <= 0, {
    path: ['minimumSupported'],
    message: 'The minimum supported version cannot be newer than the latest',
  })
  .meta({ id: 'AppVersion' });
export type AppVersion = z.infer<typeof AppVersionSchema>;
