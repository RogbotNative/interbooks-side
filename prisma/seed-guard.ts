/**
 * Decides whether the seed may write to a database (AGENTS.md §5.10, DECISION-15). Allowed: the
 * local stack, and the shared cloud dev project only with an explicit flag (Mohith's OK first).
 * Never staging or production. Refusal reasons never include the URL: it holds a password.
 */

/** The shared cloud dev project (Mumbai). The only cloud database agents may use. */
export const DEV_PROJECT_REF = 'lboydcdifwywyhuntoqp';

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);

export type SeedTarget = { ok: true; target: 'local' | 'dev' } | { ok: false; reason: string };

export function checkSeedTarget(url: string | undefined, allowDevProject: boolean): SeedTarget {
  if (!url) {
    return { ok: false, reason: 'Set DIRECT_URL (or DATABASE_URL) to the database to seed.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, reason: 'The database URL is not a valid URL.' };
  }
  if (parsed.protocol !== 'postgres:' && parsed.protocol !== 'postgresql:') {
    return { ok: false, reason: 'Only a PostgreSQL database can be seeded.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (LOCAL_HOSTS.has(host)) return { ok: true, target: 'local' };

  // Supabase names the project in the direct host (db.<ref>.supabase.co) or, on the pooler, in the
  // user name (postgres.<ref>).
  const user = decodeURIComponent(parsed.username).toLowerCase();
  const isDevProject =
    host.split('.').includes(DEV_PROJECT_REF) || user.endsWith(`.${DEV_PROJECT_REF}`);
  if (isDevProject && allowDevProject) return { ok: true, target: 'dev' };
  if (isDevProject) {
    return {
      ok: false,
      reason:
        "That's the shared dev project: pass --allow-dev-project, and only with Mohith's OK (AGENTS.md §5.10).",
    };
  }
  return {
    ok: false,
    reason:
      'Only the local stack (pnpm db:up) or the shared dev project can be seeded. Never staging or production.',
  };
}
