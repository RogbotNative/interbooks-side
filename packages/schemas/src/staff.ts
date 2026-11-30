import { z } from 'zod';
import { EmailSchema, IsoDateTimeSchema, textSchema, UuidSchema } from './common.js';
import { AdminRoleSchema } from './roles.js';

/**
 * Staff accounts (BKZ-11). Super Admin only. A new account gets a single-use set-password link by
 * email (the auth email channel, hard rule 7). The last active Super Admin can't be demoted or
 * deactivated (LAST_SUPER_ADMIN).
 */

export const StaffAccountSchema = z
  .strictObject({
    id: UuidSchema,
    name: z.string().min(1),
    email: EmailSchema,
    role: AdminRoleSchema,
    active: z.boolean(),
    lastSignInAt: IsoDateTimeSchema.nullable(),
    createdAt: IsoDateTimeSchema,
  })
  .meta({ id: 'StaffAccount' });
export type StaffAccount = z.infer<typeof StaffAccountSchema>;

export const StaffListSchema = z
  .strictObject({ items: z.array(StaffAccountSchema) })
  .meta({ id: 'StaffList', description: 'Every admin account (a short, unpaged list)' });
export type StaffList = z.infer<typeof StaffListSchema>;

export const StaffCreateSchema = z
  .strictObject({ name: textSchema(120), email: EmailSchema, role: AdminRoleSchema })
  .meta({ id: 'StaffCreate' });
export type StaffCreate = z.infer<typeof StaffCreateSchema>;

export const StaffUpdateSchema = z
  .strictObject({
    name: textSchema(120).optional(),
    role: AdminRoleSchema.optional(),
    active: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, 'Send at least one field to change')
  .meta({ id: 'StaffUpdate' });
export type StaffUpdate = z.infer<typeof StaffUpdateSchema>;
