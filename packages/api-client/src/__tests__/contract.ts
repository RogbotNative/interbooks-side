/** Test helpers that read the OpenAPI document and find the Zod schema behind each response. */
import * as schemas from '@bookz/schemas';
import type { RequestHandler } from 'msw';
import type { z } from 'zod';
import openapi from '../../openapi/openapi.json';

export interface ContractOperation {
  method: string;
  /** `/v1/admin/titles/{titleId}` */
  path: string;
  /** `*\/v1/admin/titles/:titleId`, as MSW handlers write it. */
  mswPath: string;
  operationId: string;
  /** The `$ref` name of the 200/201 JSON body, if there is one. */
  responseSchemaId: string | undefined;
  /** The path with every parameter filled with a valid UUID v4. */
  samplePath: string;
}

const SAMPLE_UUID = '3f2a9c1e-8b7d-4e6f-a5c4-1b2d3e4f5a6b';

export function contractOperations(): ContractOperation[] {
  return Object.entries(openapi.paths).flatMap(([path, item]) =>
    Object.entries(item as Record<string, Record<string, unknown>>).map(([method, op]) => {
      const responses = op['responses'] as Record<
        string,
        { content?: Record<string, { schema?: { $ref?: string } }> }
      >;
      const ok = responses['200'] ?? responses['201'];
      const ref = ok?.content?.['application/json']?.schema?.$ref;
      const query = path === '/v1/admin/slots' ? '?from=2026-11-30&to=2026-12-06' : '';
      return {
        method,
        path,
        mswPath: `*${path.replace(/\{(\w+)\}/g, ':$1')}`,
        operationId: op['operationId'] as string,
        responseSchemaId: ref?.split('/').pop(),
        samplePath: `${path.replace(/\{\w+\}/g, SAMPLE_UUID)}${query}`,
      };
    }),
  );
}

/** Every Zod schema in @bookz/schemas that has a meta id, by id. */
const byId = new Map<string, z.ZodType>();
for (const value of Object.values(schemas)) {
  if (typeof value === 'object' && value !== null && 'safeParse' in value && 'meta' in value) {
    const schema = value as z.ZodType;
    const id = (schema.meta() as { id?: string } | undefined)?.id;
    if (id) byId.set(id, schema);
  }
}

export function schemaFor(id: string): z.ZodType {
  const schema = byId.get(id);
  if (!schema) throw new Error(`No Zod schema with meta id "${id}" in @bookz/schemas`);
  return schema;
}

/** The method and path of an MSW handler, e.g. `get` and the titles detail path. */
export function handlerKey(handler: RequestHandler): string {
  const info = handler.info as { method?: unknown; path?: unknown };
  return `${String(info.method).toLowerCase()} ${String(info.path)}`;
}
