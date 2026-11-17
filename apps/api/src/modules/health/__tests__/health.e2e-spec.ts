import { HealthResponseSchema } from '@bookz/schemas';
import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../../app.module';
import { configureApp } from '../../../app.setup';

describe('GET /v1/health', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('returns 200 with a body that matches the shared contract', async () => {
    const res = await request(app.getHttpServer()).get('/v1/health').expect(200);

    expect(HealthResponseSchema.parse(res.body)).toEqual(res.body);
    expect(res.body.status).toBe('ok');
  });

  it('is not served without the /v1 prefix', async () => {
    await request(app.getHttpServer()).get('/health').expect(404);
  });

  it.each(['post', 'put', 'patch', 'delete'] as const)('does not accept %s', async (method) => {
    await request(app.getHttpServer())[method]('/v1/health').expect(404);
  });

  it('never leaks a stack trace in an error body', async () => {
    const res = await request(app.getHttpServer()).get('/v1/does-not-exist').expect(404);

    const body = JSON.stringify(res.body);
    expect(body).not.toMatch(/stack/i);
    expect(body).not.toMatch(/\bat .+\.(ts|js):\d+/);
  });
});
