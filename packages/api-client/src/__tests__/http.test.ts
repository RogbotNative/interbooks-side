import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { ApiError, apiFetch, configureApiClient, resetApiClient } from '../http';

const server = setupServer();

beforeAll(() => server.listen({ onUnhandledRequest: 'error' }));
afterEach(() => {
  server.resetHandlers();
  resetApiClient();
});
afterAll(() => server.close());

async function rejection(promise: Promise<unknown>): Promise<ApiError> {
  const error: unknown = await promise.then(
    () => {
      throw new Error('expected the call to fail');
    },
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return error as ApiError;
}

describe('apiFetch', () => {
  it('refuses to run before configureApiClient() is called', async () => {
    await expect(apiFetch('/v1/health')).rejects.toThrow(/not configured/);
  });

  it('joins the base URL and path, ignoring trailing slashes', async () => {
    let requested = '';
    server.use(
      http.get('https://api.test/v1/health', ({ request }) => {
        requested = request.url;
        return HttpResponse.json({ status: 'ok' });
      }),
    );
    configureApiClient({ baseUrl: 'https://api.test//' });

    await expect(apiFetch('/v1/health')).resolves.toEqual({ status: 'ok' });
    expect(requested).toBe('https://api.test/v1/health');
  });

  it('maps the API error envelope to ApiError', async () => {
    server.use(
      http.post('https://api.test/v1/bucket/submit', () =>
        HttpResponse.json(
          { code: 'BUCKET_LIST_LOCKED', message: 'The bucket list is locked.', details: { n: 1 } },
          { status: 409 },
        ),
      ),
    );
    configureApiClient({ baseUrl: 'https://api.test' });

    const error = await rejection(apiFetch('/v1/bucket/submit', { method: 'POST' }));
    expect(error).toMatchObject({
      status: 409,
      code: 'BUCKET_LIST_LOCKED',
      message: 'The bucket list is locked.',
      details: { n: 1 },
    });
  });

  it('falls back to HTTP_<status> when the error body has no code', async () => {
    server.use(
      http.get('https://api.test/v1/health', () =>
        HttpResponse.text('upstream exploded', { status: 502, statusText: 'Bad Gateway' }),
      ),
    );
    configureApiClient({ baseUrl: 'https://api.test' });

    const error = await rejection(apiFetch('/v1/health'));
    expect(error).toMatchObject({ status: 502, code: 'HTTP_502', message: 'Bad Gateway' });
  });

  it('reports an unreachable API as a NETWORK error with status 0', async () => {
    server.use(http.get('https://api.test/v1/health', () => HttpResponse.error()));
    configureApiClient({ baseUrl: 'https://api.test' });

    const error = await rejection(apiFetch('/v1/health'));
    expect(error).toMatchObject({ status: 0, code: 'NETWORK' });
  });

  it('rejects a success response whose JSON is malformed', async () => {
    server.use(
      http.get(
        'https://api.test/v1/health',
        () =>
          new HttpResponse('{"status": "ok"', {
            status: 200,
            headers: { 'content-type': 'application/json' },
          }),
      ),
    );
    configureApiClient({ baseUrl: 'https://api.test' });

    const error = await rejection(apiFetch('/v1/health'));
    expect(error).toMatchObject({ status: 200, code: 'INVALID_RESPONSE' });
  });

  it('returns undefined for an empty success body (e.g. 204)', async () => {
    server.use(
      http.delete('https://api.test/v1/thing', () => new HttpResponse(null, { status: 204 })),
    );
    configureApiClient({ baseUrl: 'https://api.test' });

    await expect(apiFetch('/v1/thing', { method: 'DELETE' })).resolves.toBeUndefined();
  });
});
