import { configureApiClient } from '@bookz/api-client';

/**
 * Points the generated client at the API. In local dev VITE_API_URL is empty, so calls go to
 * the same origin and Vite proxies /v1 to the API on :3000 (see vite.config.ts).
 */
export function initApi(): void {
  configureApiClient({ baseUrl: import.meta.env.VITE_API_URL ?? '' });
}
