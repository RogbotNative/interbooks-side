import type { Role } from '@bookz/schemas';
import type { INestApplication, LoggerService } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { randomBytes } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';
import request from 'supertest';
import { AppModule } from '../../../../app.module';
import { configureApp } from '../../../../app.setup';
import { ENV } from '../../../../config/config.module';
import { loadEnv } from '../../../../config/env';
import { DevEmailSender, EmailSender } from '../../adapters/email-sender';
import { DevSmsSender, SmsSender } from '../../adapters/sms-sender';
import { PasswordHasher } from '../../crypto/password-hasher';

/**
 * The auth integration harness: the whole Nest app over HTTP (supertest) against a throwaway
 * Postgres 17 in Docker (Testcontainers, ARCHITECTURE.md §1), migrated with the real init SQL.
 *
 * Never any other database: the URL comes from the container and must point at this machine, and
 * nothing here reads `.env` or the shell's DATABASE_URL (AGENTS.md §5.10).
 */

const MIGRATIONS_DIR = join(__dirname, '../../../../../../../prisma/migrations');
const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '::1', '[::1]']);
export const ADMIN_WEB_URL = 'https://admin.bookz.example';

/** Containers take a while to start the first time (image pull). */
export const STARTUP_TIMEOUT_MS = 180_000;

export interface Harness {
  app: INestApplication;
  http: () => ReturnType<typeof request>;
  db: Client;
  sms: DevSmsSender;
  email: DevEmailSender;
  /** Every line the app logged, and everything written to the console, while the suite ran. */
  logs: string[];
  createUser(user: TestUser): Promise<string>;
  close(): Promise<void>;
}

export interface TestUser {
  role: Role;
  email?: string;
  phone?: string;
  password?: string;
  name?: string;
  active?: boolean;
}

/** Throttler storage that never blocks: per-IP limits are tested on their own app. */
const unlimitedStorage = {
  increment: async () => ({
    totalHits: 1,
    timeToExpire: 60,
    isBlocked: false,
    timeToBlockExpire: 0,
  }),
};

function captureLogger(logs: string[]): LoggerService {
  const keep = (...parts: unknown[]) => logs.push(parts.map((part) => String(part)).join(' '));
  return { log: keep, error: keep, warn: keep, debug: keep, verbose: keep, fatal: keep };
}

async function startDatabase(): Promise<StartedPostgreSqlContainer> {
  try {
    return await new PostgreSqlContainer('postgres:17-alpine').start();
  } catch (error) {
    throw new Error(
      'The auth integration tests need Docker (Testcontainers). Start Docker Desktop and run them again.',
      { cause: error },
    );
  }
}

function assertLocal(url: string): void {
  const host = new URL(url).hostname.toLowerCase();
  if (!LOCAL_HOSTS.has(host)) {
    throw new Error(
      'Refusing to run auth integration tests against a database not on this machine.',
    );
  }
}

async function migrate(db: Client): Promise<void> {
  const folders = readdirSync(MIGRATIONS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  for (const folder of folders) {
    await db.query(readFileSync(join(MIGRATIONS_DIR, folder, 'migration.sql'), 'utf8'));
  }
}

export async function startHarness({ realThrottler = false } = {}): Promise<Harness> {
  const container = await startDatabase();
  const url = container.getConnectionUri();
  assertLocal(url);

  const db = new Client({ connectionString: url });
  await db.connect();
  await migrate(db);

  const env = loadEnv({
    NODE_ENV: 'test',
    DATABASE_URL: url,
    AUTH_SECRET: randomBytes(32).toString('base64url'),
    ADMIN_WEB_URL,
  });

  const builder = Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(ENV)
    .useValue(env);
  if (!realThrottler) builder.overrideProvider(ThrottlerStorage).useValue(unlimitedStorage);
  const moduleRef = await builder.compile();

  const logs: string[] = [];
  const app = configureApp(moduleRef.createNestApplication({ logger: captureLogger(logs) }));
  await app.init();

  const consoleSpies = (['log', 'info', 'warn', 'error', 'debug'] as const).map((method) =>
    jest.spyOn(console, method).mockImplementation((...parts: unknown[]) => {
      logs.push(parts.map((part) => String(part)).join(' '));
    }),
  );

  const hasher = new PasswordHasher();

  return {
    app,
    http: () => request(app.getHttpServer()),
    db,
    sms: app.get(SmsSender) as DevSmsSender,
    email: app.get(EmailSender) as DevEmailSender,
    logs,
    async createUser(user) {
      const passwordHash = user.password ? await hasher.hash(user.password) : null;
      const { rows } = await db.query<{ id: string }>(
        `INSERT INTO "users" ("role", "name", "email", "phone", "password_hash", "active", "updated_at")
         VALUES ($1, $2, $3, $4, $5, $6, now()) RETURNING "id"`,
        [
          user.role,
          user.name ?? 'Test User',
          user.email ?? null,
          user.phone ?? null,
          passwordHash,
          user.active ?? true,
        ],
      );
      const id = rows[0]!.id;
      if (user.role === 'SUBSCRIBER') {
        await db.query(
          `INSERT INTO "subscriber_profiles" ("user_id", "updated_at") VALUES ($1, now())`,
          [id],
        );
      }
      return id;
    },
    async close() {
      for (const spy of consoleSpies) spy.mockRestore();
      await app.close();
      await db.end();
      await container.stop();
    },
  };
}

/**
 * Fakes only `Date`, so tests can jump the clock (lockouts, expiries) while the database driver,
 * HTTP and the container keep their real timers.
 */
export function fakeDateOnly(now = new Date('2026-12-03T10:00:00.000Z')): void {
  jest.useFakeTimers({
    now,
    doNotFake: [
      'hrtime',
      'nextTick',
      'performance',
      'queueMicrotask',
      'requestAnimationFrame',
      'cancelAnimationFrame',
      'requestIdleCallback',
      'cancelIdleCallback',
      'setImmediate',
      'clearImmediate',
      'setInterval',
      'clearInterval',
      'setTimeout',
      'clearTimeout',
    ],
  });
}

/** Moves the faked clock forward. */
export function advanceSeconds(seconds: number): void {
  jest.setSystemTime(Date.now() + seconds * 1000);
}

/** The value of the refresh cookie a response set, if any. */
export function refreshCookieFrom(res: { headers: Record<string, unknown> }): string | undefined {
  const cookies = res.headers['set-cookie'];
  const list = Array.isArray(cookies) ? (cookies as string[]) : [];
  const line = list.find((cookie) => cookie.startsWith('bookz_refresh='));
  const value = line?.split(';')[0]?.slice('bookz_refresh='.length);
  return value || undefined;
}

/** Fails if any secret appears in any captured log line. */
export function expectNoSecretsLogged(logs: string[], secrets: Iterable<string>): void {
  const text = logs.join('\n');
  for (const secret of secrets) {
    if (secret.length >= 6 && text.includes(secret)) {
      throw new Error(`A secret value appeared in the logs (${secret.length} characters long).`);
    }
  }
}
