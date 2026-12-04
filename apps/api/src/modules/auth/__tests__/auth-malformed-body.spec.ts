import { BadRequestException, type INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ZodValidationException } from 'nestjs-zod';
import request from 'supertest';
import { z } from 'zod';
import { AppModule } from '../../../app.module';
import { configureApp } from '../../../app.setup';
import { isUnparseableBody, UNPARSEABLE_BODY } from '../unparseable-body.filter';

/**
 * A body that isn't JSON fails in the body parser, before the auth routes and their filter. On
 * current Node, `JSON.parse` errors can quote the text around the mistake, which here would be part
 * of a password. No database: the request never gets that far.
 */
describe('malformed request bodies on auth routes', () => {
  let app: INestApplication;
  const logs: string[] = [];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    const keep = (...parts: unknown[]) => logs.push(parts.map(String).join(' '));
    app = configureApp(
      moduleRef.createNestApplication({
        logger: { log: keep, error: keep, warn: keep, debug: keep, verbose: keep, fatal: keep },
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  // The second body makes V8 quote the text around the bad token: `..."assword": hunter2-ve"...`.
  it.each([
    ['cut off', '{"email":"a@b.test","password":"hunter2-very-secret-password"'],
    ['with an unquoted value', '{"email":"a@b.test","password": hunter2-very-secret-password}'],
  ])('answers a body %s with the envelope, never echoing or logging it', async (_label, body) => {
    const res = await request(app.getHttpServer())
      .post('/v1/auth/login')
      .set('Content-Type', 'application/json')
      .send(body);

    expect(res.status).toBe(400);
    expect(res.body).toEqual(UNPARSEABLE_BODY);
    expect(res.text).not.toContain('hunter2');
    expect(logs.join('\n')).not.toContain('hunter2');
  });
});

describe('isUnparseableBody', () => {
  it('matches what Nest makes of a body-parser SyntaxError', () => {
    expect(
      isUnparseableBody(new BadRequestException('Unexpected token, "x" is not valid JSON')),
    ).toBe(true);
  });

  it('leaves validation errors and other 400s to their own handling', () => {
    const invalid = z.object({ a: z.string() }).safeParse({});
    expect(isUnparseableBody(new ZodValidationException(invalid.error))).toBe(false);
    expect(isUnparseableBody(new BadRequestException('Bucket is full'))).toBe(false);
    expect(isUnparseableBody(new SyntaxError('Unexpected token in JSON'))).toBe(false);
  });
});
