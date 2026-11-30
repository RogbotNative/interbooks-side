import { HealthResponseSchema } from '@bookz/schemas';
import { setupServer } from 'msw/node';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { demoHandlers, generatedHandlers, handlers } from '../../mocks';
import openapi from '../../openapi/openapi.json';
import { configureApiClient, getHealth } from '../index';
import { contractOperations, handlerKey, schemaFor } from './contract';

const server = setupServer(...generatedHandlers);

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' });
  configureApiClient({ baseUrl: 'http://mock.bookz.test' });
});
afterAll(() => server.close());

const operations = contractOperations();

describe('generated MSW mocks', () => {
  it('provide one handler per documented API operation', () => {
    const count = Object.values(openapi.paths).flatMap((pathItem) => Object.keys(pathItem)).length;
    expect(generatedHandlers).toHaveLength(count);
  });

  it('put the demo layer first, so it answers before the random fallback', () => {
    expect(handlers.slice(0, demoHandlers.length)).toEqual(demoHandlers);
    expect(handlers).toHaveLength(demoHandlers.length + generatedHandlers.length);
  });

  it('only ever return health bodies that satisfy the shared Zod contract', async () => {
    // Mock data is random: sample it repeatedly so a drifting generator can't slip through.
    for (let i = 0; i < 25; i += 1) {
      const body = await getHealth();
      expect(HealthResponseSchema.safeParse(body).success).toBe(true);
    }
  });

  // Schemas with cross-field rules (refinements) the generator can't know about.
  const REFINED = new Set(['getSettings']);

  it.each(operations.filter((op) => op.method === 'get' && op.responseSchemaId && !REFINED.has(op.operationId)))(
    'GET $path returns bodies that match $responseSchemaId',
    async (op) => {
      const schema = schemaFor(op.responseSchemaId!);
      for (let i = 0; i < 5; i += 1) {
        const res = await fetch(`http://mock.bookz.test${op.samplePath}`);
        expect(res.status).toBe(200);
        const result = schema.safeParse(await res.json());
        expect(result.error?.issues ?? []).toEqual([]);
      }
    },
  );
});

describe('demo layer coverage', () => {
  it.each(operations.filter((op) => op.path.startsWith('/v1/admin') || op.path.startsWith('/v1/auth')))(
    '$method $path has a demo handler',
    (op) => {
      const keys = new Set(demoHandlers.map((h) => handlerKey(h)));
      expect(keys).toContain(`${op.method} ${op.mswPath}`);
    },
  );
});
