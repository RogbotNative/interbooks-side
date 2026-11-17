import { z } from 'zod';

/** An empty value in a copied `.env` (e.g. `PORT=`) means "not set", so defaults still apply. */
const optional = <T extends z.ZodType>(schema: T) =>
  z.preprocess((value) => (value === '' ? undefined : value), schema);

const EnvSchema = z.object({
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
});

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
