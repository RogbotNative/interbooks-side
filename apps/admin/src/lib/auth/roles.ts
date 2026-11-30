/**
 * The roles that may use the admin app (docs/PRODUCT.md §2). SUBSCRIBER and AGENT accounts are
 * refused at sign-in (AGENTS.md hard rule 8).
 *
 * TODO(CONTRACT): replace AdminRole with the Role enum from @bookz/schemas once BKZ-09 adds it.
 * This is the only file in the admin app that names roles; everything else imports from here.
 */
export const ADMIN_ROLES = ['SUPER_ADMIN', 'STAFF'] as const;

export type AdminRole = (typeof ADMIN_ROLES)[number];

export function isAdminRole(value: unknown): value is AdminRole {
  return typeof value === 'string' && (ADMIN_ROLES as readonly string[]).includes(value);
}

/** How each role is named on screen. */
export const roleLabels: Record<AdminRole, string> = {
  SUPER_ADMIN: 'Super Admin',
  STAFF: 'Staff',
};
