import { z } from 'zod';

/** Who someone is to InterBooks Café (docs/PRODUCT.md §2). The role in the access token decides everything. */
export const RoleSchema = z
  .enum(['SUPER_ADMIN', 'STAFF', 'SUBSCRIBER', 'AGENT'])
  .meta({ id: 'Role', description: 'Account role (docs/PRODUCT.md §2)' });
export type Role = z.infer<typeof RoleSchema>;

/** The roles that may use the admin web app. SUBSCRIBER and AGENT never get in (hard rule 8). */
export const ADMIN_ROLES = ['SUPER_ADMIN', 'STAFF'] as const;

export const AdminRoleSchema = RoleSchema.extract(ADMIN_ROLES).meta({
  id: 'AdminRole',
  description: 'A role that may use the admin web app',
});
export type AdminRole = z.infer<typeof AdminRoleSchema>;

export function isAdminRole(value: unknown): value is AdminRole {
  return AdminRoleSchema.safeParse(value).success;
}

/** How each role is named on screen. */
export const ROLE_LABELS: Record<Role, string> = {
  SUPER_ADMIN: 'Super Admin',
  STAFF: 'Staff',
  SUBSCRIBER: 'Subscriber',
  AGENT: 'Delivery agent',
};
