import { HealthResponseSchema } from '@bookz/schemas';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { handlers } from '../../mocks';
import openapi from '../../openapi/openapi.json';
import { configureApiClient, getHealth } from '../index';

const server = setupServer(...handlers);

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  configureApiClient({ baseUrl: 'http://mock.bookz.test' });
});
afterAll(() => server.close());

describe('generated MSW mocks', () => {
  it('provide one handler per documented API operation', () => {
    const operations = Object.values(openapi.paths).flatMap((pathItem) => Object.keys(pathItem));
    expect(handlers).toHaveLength(operations.length);
  });

  it('only ever return health bodies that satisfy the shared Zod contract', async () => {
    // Mock data is random: sample it repeatedly so a drifting generator can't slip through.
    for (let i = 0; i < 25; i += 1) {
      const body = await getHealth();
      expect(HealthResponseSchema.safeParse(body).success).toBe(true);
    }
  });
});
