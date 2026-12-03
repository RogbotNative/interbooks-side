/**
 * The single HTTP path for every generated hook. Apps call `configureApiClient` once at start-up;
 * generated code calls `apiFetch`. Screens never call `fetch` themselves.
 */

export interface ApiClientConfig {
  /**
   * API origin, e.g. `https://api.bookz.example`, with no trailing `/v1`.
   * An empty string means "same origin" (the admin dev server proxies /v1 to the local API).
   */
  baseUrl: string;
}

let config: ApiClientConfig | undefined;

export function configureApiClient(next: ApiClientConfig): void {
  config = { ...next, baseUrl: next.baseUrl.replace(/\/+$/, '') };
}

/** Forget the configuration (used by tests). */
export function resetApiClient(): void {
  config = undefined;
}

/**
 * Every failed call rejects with an ApiError.
 * `status` is the HTTP status, or 0 when no response arrived (`code` is then "NETWORK").
 * `code` is the API's stable machine code (ARCHITECTURE.md §3), or `HTTP_<status>` when absent.
 */
export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly details?: Record<string, unknown>,
    options?: ErrorOptions,
  ) {
    super(message, options);
  }
}

/** Picked up by orval: every generated hook's error type is ApiError. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export type ErrorType<_Error> = ApiError;

export async function apiFetch<T>(url: string, init: RequestInit = {}): Promise<T> {
  if (!config) {
    throw new Error(
      'API client is not configured: call configureApiClient({ baseUrl }) when the app starts.',
    );
  }

  let response: Response;
  try {
    response = await fetch(`${config.baseUrl}${url}`, init);
  } catch (cause) {
    throw new ApiError(0, 'NETWORK', 'Could not reach the InterBooks Café API.', undefined, {
      cause,
    });
  }

  const body = await readBody(response);
  if (!response.ok) {
    throw toApiError(response, body.value);
  }
  if (!body.ok) {
    throw new ApiError(response.status, 'INVALID_RESPONSE', 'The API sent a malformed response.');
  }
  return body.value as T;
}

type BodyResult = { ok: true; value: unknown } | { ok: false; value: string };

async function readBody(response: Response): Promise<BodyResult> {
  const text = await response.text();
  if (text === '') return { ok: true, value: undefined };

  const isJson = (response.headers.get('content-type') ?? '').includes('json');
  if (!isJson) return { ok: true, value: text };

  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch {
    return { ok: false, value: text };
  }
}

function toApiError(response: Response, body: unknown): ApiError {
  const envelope = isRecord(body) ? body : {};
  const code = typeof envelope['code'] === 'string' ? envelope['code'] : `HTTP_${response.status}`;
  const message =
    typeof envelope['message'] === 'string'
      ? envelope['message']
      : response.statusText || 'The request failed.';
  const details = isRecord(envelope['details']) ? envelope['details'] : undefined;
  return new ApiError(response.status, code, message, details);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}
