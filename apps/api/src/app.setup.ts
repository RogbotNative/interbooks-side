import type { INestApplication } from '@nestjs/common';

/** Every route lives under /v1 (ARCHITECTURE.md §3). */
export const API_PREFIX = 'v1';

/** App-wide settings shared by main.ts, the OpenAPI emitter and the e2e tests, so they can't drift. */
export function configureApp<T extends INestApplication>(app: T): T {
  app.setGlobalPrefix(API_PREFIX);
  app.enableShutdownHooks();
  return app;
}
