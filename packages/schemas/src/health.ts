import { z } from 'zod';

/**
 * GET /v1/health — liveness probe for CI, uptime checks and the apps' "is the API up?" state.
 * Public by design: when BKZ-11 adds the default-deny role guard, this route must be marked public.
 */
export const HealthResponseSchema = z
  .strictObject({
    status: z.literal('ok'),
    version: z.string().min(1),
    time: z.iso.datetime(),
  })
  .meta({ id: 'HealthResponse', description: 'API liveness status' });

export type HealthResponse = z.infer<typeof HealthResponseSchema>;
