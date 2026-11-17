import type { INestApplication } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import { Test } from '@nestjs/testing';
import { AppModule } from '../../app.module';
import { configureApp } from '../../app.setup';
import { buildOpenApiDocument } from '../document';

describe('OpenAPI document', () => {
  let app: INestApplication;
  let doc: OpenAPIObject;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
    doc = buildOpenApiDocument(app);
  });

  afterAll(async () => {
    await app.close();
  });

  it('documents GET /v1/health as operation "getHealth"', () => {
    expect(doc.paths['/v1/health']?.get?.operationId).toBe('getHealth');
  });

  it('describes the 200 response with the shared HealthResponse schema', () => {
    const response = JSON.stringify(doc.paths['/v1/health']?.get?.responses?.['200']);
    expect(response).toContain('#/components/schemas/HealthResponse');

    expect(doc.components?.schemas?.['HealthResponse']).toMatchObject({
      type: 'object',
      required: expect.arrayContaining(['status', 'version', 'time']),
      additionalProperties: false,
    });
  });

  it('is deterministic, so the generated client only changes when the API does', () => {
    expect(JSON.stringify(buildOpenApiDocument(app))).toBe(JSON.stringify(doc));
  });
});
