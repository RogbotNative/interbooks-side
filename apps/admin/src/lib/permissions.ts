import type { AdminRole } from './auth/roles';
import { useSession } from './auth/session';

/**
 * Whether a role may open something. Denies by default: no role, no list or an empty list all
 * mean no. This only decides what the admin app shows; the API enforces the same rule
 * (AGENTS.md hard rule 2).
 */
export function canAccess(
  role: AdminRole | null | undefined,
  allowed: readonly AdminRole[] | null | undefined,
): boolean {
  if (!role || !allowed || allowed.length === 0) return false;
  return allowed.includes(role);
}

/**
 * For checks inside a page, such as hiding a Super-Admin-only button or the revenue tile.
 * The API must refuse the action too.
 */
export function useCan(allowed: readonly AdminRole[]): boolean {
  return canAccess(useSession().user?.role, allowed);
}
