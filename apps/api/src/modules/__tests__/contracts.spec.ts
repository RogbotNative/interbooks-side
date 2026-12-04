import { ApiErrorSchema, RoleSchema } from '@bookz/schemas';
import type { INestApplication } from '@nestjs/common';
import type { OpenAPIObject } from '@nestjs/swagger';
import { Reflector } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../../app.module';
import { configureApp } from '../../app.setup';
import { PUBLIC_EXTENSION, ROLES_EXTENSION, ROLES_KEY } from '../../common/route.contract';
import { buildOpenApiDocument } from '../../openapi/document';
import { AuthController } from '../auth/auth.controller';
import { CONTRACT_CONTROLLERS } from '../contracts.contract';

interface Operation {
  method: string;
  path: string;
  operationId: string;
  roles: string[] | undefined;
  isPublic: boolean;
  responses: Record<string, unknown>;
  parameters: { in: string; required?: boolean }[];
}

describe('route contracts (BKZ-09)', () => {
  let app: INestApplication;
  let doc: OpenAPIObject;
  let operations: Operation[];

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = configureApp(moduleRef.createNestApplication({ logger: false }));
    await app.init();
    doc = buildOpenApiDocument(app);
    operations = Object.entries(doc.paths).flatMap(([path, item]) =>
      Object.entries(item as Record<string, Record<string, unknown>>).map(([method, op]) => ({
        method,
        path,
        operationId: op['operationId'] as string,
        roles: op[ROLES_EXTENSION] as string[] | undefined,
        isPublic: op[PUBLIC_EXTENSION] === true,
        responses: op['responses'] as Record<string, unknown>,
        parameters: (op['parameters'] as Operation['parameters']) ?? [],
      })),
    );
  });

  afterAll(async () => {
    await app.close();
  });

  const contractOps = () => operations.filter((op) => op.operationId !== 'getHealth');
  /** Operations still answered by a contract stub (built ones moved to their own controllers). */
  const stubIds = new Set(
    CONTRACT_CONTROLLERS.flatMap((controller) => Object.getOwnPropertyNames(controller.prototype)),
  );
  const byId = (id: string) => operations.find((op) => op.operationId === id)!;

  it('gives every operation a unique id (the generated hook names)', () => {
    const ids = operations.map((op) => op.operationId);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('says for every operation who may call it: roles, or public, never both or neither', () => {
    for (const op of contractOps()) {
      expect({ id: op.operationId, either: Boolean(op.roles) !== op.isPublic }).toEqual({
        id: op.operationId,
        either: true,
      });
    }
  });

  it('makes only sign-in, sign-up, refresh, password reset and the version check public', () => {
    expect(
      contractOps()
        .filter((op) => op.isPublic)
        .map((op) => op.operationId)
        .sort(),
    ).toEqual([
      'confirmPasswordReset',
      'getAppVersion',
      'login',
      'refreshSession',
      'requestOtp',
      'requestPasswordReset',
      'signUpWithEmail',
      'verifyOtp',
    ]);
  });

  describe('persona gating (hard rule 8)', () => {
    it.each([
      ['/v1/customer', ['SUBSCRIBER']],
      ['/v1/agent', ['AGENT']],
      ['/v1/inbox', ['SUBSCRIBER', 'AGENT']],
    ])('keeps every %s route to %j', (prefix, roles) => {
      const ops = operations.filter((op) => op.path.startsWith(`${prefix}/`) || op.path === prefix);
      expect(ops.length).toBeGreaterThan(0);
      for (const op of ops) {
        expect({ id: op.operationId, roles: op.roles }).toEqual({ id: op.operationId, roles });
      }
    });

    it('never lets a subscriber or an agent near /v1/admin', () => {
      for (const op of operations.filter((o) => o.path.startsWith('/v1/admin'))) {
        expect(op.roles).not.toContain('SUBSCRIBER');
        expect(op.roles).not.toContain('AGENT');
      }
    });

    it('takes the subscriber from the token: no customer route names a subscriber or user id', () => {
      for (const op of operations.filter((o) => o.path.startsWith('/v1/customer'))) {
        expect(op.path).not.toMatch(/{(subscriberId|userId)}/);
        for (const p of op.parameters) {
          expect((p as { name?: string }).name).not.toMatch(/^(subscriberId|userId)$/);
        }
      }
    });
  });

  it.each(['startCheckout', 'completeMyTask', 'failMyTask', 'createProofUpload'])(
    'requires an Idempotency-Key header on %s',
    (operationId) => {
      const header = byId(operationId).parameters.find(
        (p) => p.in === 'header' && (p as { name?: string }).name === 'Idempotency-Key',
      );
      expect(header?.required).toBe(true);
    },
  );

  it('only lets admin roles near /v1/admin (hard rule 8)', () => {
    for (const op of operations.filter((o) => o.path.startsWith('/v1/admin'))) {
      expect(op.roles?.length).toBeGreaterThan(0);
      for (const role of op.roles ?? []) {
        expect(RoleSchema.safeParse(role).success).toBe(true);
        expect(['SUPER_ADMIN', 'STAFF']).toContain(role);
      }
    }
  });

  it.each([
    // Staff can't see revenue or payments, or manage plans, staff, settings, ads, announcements
    // (PRODUCT.md §2), and can't approve, suspend or assign plans (BKZ-20).
    ...['listPlans', 'createPlan', 'getPlan', 'updatePlan', 'activatePlan', 'deactivatePlan'],
    ...['listPayments', 'getPayment', 'exportPayments'],
    ...['listStaff', 'createStaff', 'updateStaff', 'getSettings', 'updateSettings'],
    ...['getAdBanner', 'saveAdBanner', 'deleteAdBanner', 'listAnnouncements', 'createAnnouncement'],
    ...['approveSubscriber', 'rejectSubscriber', 'suspendSubscriber', 'reinstateSubscriber'],
    ...['assignPlan', 'completeSubscriberDeletion', 'createAgent', 'updateAgent'],
  ])('keeps %s Super Admin only', (operationId) => {
    expect(byId(operationId).roles).toEqual(['SUPER_ADMIN']);
  });

  it.each([
    'getDashboard',
    'listTitles',
    'listCopies',
    'listSubscribers',
    'getSubscriber',
    'confirmAllocation',
    'recordInspection',
    'listDeliveryTasks',
    'createDeliveryTask',
    'exportInventory',
    'listAuditLog',
  ])('lets Staff do %s', (operationId) => {
    expect(byId(operationId).roles).toEqual(['SUPER_ADMIN', 'STAFF']);
  });

  it('documents 401, 403 and 501 with the error envelope on every role-checked operation', () => {
    for (const op of contractOps().filter((o) => o.roles)) {
      for (const status of ['401', '403', '501']) {
        expect(JSON.stringify(op.responses[status])).toContain('#/components/schemas/ApiErrorBody');
      }
    }
  });

  it('puts the same roles in the route metadata that BKZ-11’s guard will read', () => {
    const reflector = new Reflector();
    for (const controller of [...CONTRACT_CONTROLLERS, AuthController]) {
      const proto = controller.prototype as unknown as Record<string, unknown>;
      for (const name of Object.getOwnPropertyNames(proto)) {
        // AuthController's private deliver() is a helper, not a route.
        if (name === 'constructor' || name === 'deliver') continue;
        const roles = reflector.get<string[] | undefined>(ROLES_KEY, proto[name] as () => void);
        const documented = byId(name);
        expect({ name, roles }).toEqual({ name, roles: documented.roles });
      }
    }
  });

  it('answers every argument-free GET with 501 NOT_IMPLEMENTED in the error envelope', async () => {
    const simple = contractOps()
      .filter((op) => stubIds.has(op.operationId))
      .filter(
        (op) => op.method === 'get' && op.parameters.every((p) => p.in !== 'path' && !p.required),
      );
    expect(simple.length).toBeGreaterThan(10);
    for (const op of simple) {
      const res = await request(app.getHttpServer()).get(op.path).expect(501);
      expect(ApiErrorSchema.parse(res.body)).toMatchObject({ code: 'NOT_IMPLEMENTED' });
    }
  });

  it('validates input before the stub runs: a bad body is a 400, not a 501', async () => {
    await request(app.getHttpServer())
      .post('/v1/admin/plans')
      .send({ name: 'Too big', booksPerBatch: 11, monthlyFeePaise: 100, depositPaise: 0 })
      .expect(400);
    await request(app.getHttpServer()).get('/v1/admin/titles/not-a-uuid').expect(400);
  });

  it('answers a valid write with 501, never pretending it worked', async () => {
    const res = await request(app.getHttpServer())
      .post('/v1/admin/plans')
      .send({ name: 'Reader', booksPerBatch: 6, monthlyFeePaise: 149_900, depositPaise: 0 })
      .expect(501);
    expect(res.body).toMatchObject({ code: 'NOT_IMPLEMENTED' });
  });
});
