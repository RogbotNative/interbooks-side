import { z } from 'zod';

/** An empty value in a copied `.env` (e.g. `PORT=`) means "not set", so defaults still apply. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema);

/** Where the admin web app runs in local dev (apps/admin/vite.config.ts). */
export const LOCAL_ADMIN_WEB_URL = 'http://localhost:5173';

/** Minimum length of AUTH_SECRET: at least 256 bits if it's random base64 or hex. */
export const AUTH_SECRET_MIN_LENGTH = 32;

const EnvSchema = z
  .object({
    NODE_ENV: optional(z.enum(['development', 'test', 'production']).default('development')),
    PORT: optional(z.coerce.number().int().min(1).max(65_535).default(3000)),
    /** Comma-separated browser origins allowed to call the API. Local dev doesn't need it: Vite proxies /v1. */
    CORS_ORIGINS: optional(
      z
        .string()
        .default('')
        .transform((raw) =>
          raw
            .split(',')
            .map((origin) => origin.trim())
            .filter(Boolean),
        )
        .pipe(z.array(z.url({ protocol: /^https?$/ }))),
    ),
    APP_VERSION: optional(z.string().min(1).default('dev')),
    /**
     * The pooled Postgres connection the API uses at runtime (DECISION-14). Required in production;
     * elsewhere the API still boots without it (OpenAPI emit, contract tests) and only fails when
     * something first needs the database.
     */
    DATABASE_URL: optional(
      z
        .string()
        .regex(/^postgres(?:ql)?:\/\//, 'Use a postgres:// connection URL')
        .optional(),
    ),
    /**
     * Signs access tokens and keys OTP hashes (BKZ-10). Required in production. Without it, dev and
     * tests use a random key per process, so tokens don't survive a restart.
     */
    AUTH_SECRET: optional(z.string().min(AUTH_SECRET_MIN_LENGTH).optional()),
    /** The admin web app's origin, for links in password-reset emails. Required in production. */
    ADMIN_WEB_URL: optional(z.url({ protocol: /^https?$/ }).optional()),
  })
  .superRefine((env, ctx) => {
    if (env.NODE_ENV !== 'production') return;
    for (const name of ['DATABASE_URL', 'AUTH_SECRET', 'ADMIN_WEB_URL'] as const) {
      if (env[name] === undefined) {
        ctx.addIssue({ code: 'custom', path: [name], message: 'Required in production' });
      }
    }
    if (env.ADMIN_WEB_URL !== undefined && !env.ADMIN_WEB_URL.startsWith('https://')) {
      ctx.addIssue({ code: 'custom', path: ['ADMIN_WEB_URL'], message: 'Use https in production' });
    }
  })
  .transform((env) => ({ ...env, ADMIN_WEB_URL: env.ADMIN_WEB_URL ?? LOCAL_ADMIN_WEB_URL }));

export type Env = z.infer<typeof EnvSchema>;

/**
 * Validates the process environment once at start-up and fails fast with a readable message.
 * The message names the variables and the rule they broke, never their values (they may be secrets).
 */
export function loadEnv(source: NodeJS.ProcessEnv = process.env): Env {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues
      .map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${problems}`);
  }
  return result.data;
}
