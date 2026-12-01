import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as contract from '@bookz/schemas';
import { describe, expect, it } from 'vitest';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const schema = readFileSync(join(root, 'schema.prisma'), 'utf8');
const migration = readFileSync(join(root, 'migrations/20261130000000_init/migration.sql'), 'utf8');
const HAND_WRITTEN = '-- Hand-written (BKZ-09).';

const prismaEnums = Object.fromEntries(
  [...schema.matchAll(/^enum (\w+) \{([^}]*)\}/gm)].map(([, name, body]) => [
    name!,
    body!
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line !== '' && !line.startsWith('//')),
  ]),
);

describe('Prisma enums', () => {
  it.each(Object.keys(prismaEnums))('%s has exactly the values of its Zod enum', (name) => {
    const zod = (contract as Record<string, unknown>)[`${name}Schema`] as
      { options: readonly string[] } | undefined;
    expect(zod, `@bookz/schemas has no ${name}Schema`).toBeDefined();
    expect(prismaEnums[name]).toEqual([...zod!.options]);
  });

  it('covers every status the API exposes', () => {
    for (const name of [
      'Role',
      'SubscriberStatus',
      'SubscriptionStatus',
      'CopyStatus',
      'BatchStatus',
      'BucketListStatus',
      'DeliveryTaskStatus',
      'ReplenishmentStatus',
      'PaymentStatus',
      'InspectionOutcome',
    ]) {
      expect(prismaEnums).toHaveProperty(name);
    }
  });
});

describe('init migration', () => {
  it('is exactly what Prisma generates from schema.prisma, plus the hand-written block', () => {
    const generated = execFileSync(
      process.execPath,
      [
        join(root, 'node_modules/prisma/build/index.js'),
        'migrate',
        'diff',
        '--from-empty',
        '--to-schema',
        'schema.prisma',
        '--script',
      ],
      { cwd: root, encoding: 'utf8', env: { ...process.env, PRISMA_HIDE_UPDATE_MESSAGE: '1' } },
    );
    const committed = migration.slice(0, migration.indexOf('\n-- ====')).trimEnd();
    expect(committed).toBe(generated.trimEnd());
    expect(migration).toContain(HAND_WRITTEN);
  });

  it.each([
    // BR-03 swap rule: one batch going out or at home, one coming back.
    [
      'batches_one_outgoing_per_subscriber',
      `ON "batches"("subscriber_id") WHERE (status IN ('CONFIRMED', 'DISPATCHED', 'DELIVERED'))`,
    ],
    [
      'batches_one_returning_per_subscriber',
      `ON "batches"("subscriber_id") WHERE (status IN ('PICKUP_SCHEDULED', 'RETURNED'))`,
    ],
    // Hard rule 5 / BR-08: a copy is in at most one open batch.
    [
      'batch_items_one_open_batch_per_copy',
      `ON "batch_items"("copy_id") WHERE (released_at IS NULL)`,
    ],
    // BR-05: one replenishment per billing period.
    [
      'replenishment_requests_one_per_period',
      `ON "replenishment_requests"("subscriber_id", "billing_period_start") WHERE (status <> 'CANCELLED')`,
    ],
    [
      'subscriptions_one_live_per_subscriber',
      `ON "subscriptions"("subscriber_id") WHERE (status NOT IN ('CANCELLED', 'EXPIRED'))`,
    ],
  ])('creates the partial unique index %s', (name, body) => {
    expect(migration).toContain(`CREATE UNIQUE INDEX "${name}" ${body};`);
  });

  it.each([
    ['webhook_events_gateway_event_id_key', 'webhook_events', 'gateway_event_id'],
    ['copies_code_key', 'copies', 'code'],
    ['refresh_tokens_token_hash_key', 'refresh_tokens', 'token_hash'],
    ['payments_gateway_payment_id_key', 'payments', 'gateway_payment_id'],
  ])('deduplicates with the unique index %s', (name, table, column) => {
    expect(migration).toContain(`CREATE UNIQUE INDEX "${name}" ON "${table}"("${column}");`);
  });

  it('also enables RLS on Prisma’s own _prisma_migrations table when it exists', () => {
    expect(migration).toMatch(
      /IF to_regclass\('public\._prisma_migrations'\) IS NOT NULL THEN\s+EXECUTE 'ALTER TABLE "_prisma_migrations" ENABLE ROW LEVEL SECURITY';/,
    );
  });

  it('enables Row Level Security on every table it creates (DECISION-14)', () => {
    const tables = [...migration.matchAll(/CREATE TABLE "([a-z_]+)"/g)].map((m) => m[1]);
    expect(tables.length).toBeGreaterThan(30);
    for (const table of tables) {
      expect(migration).toContain(`ALTER TABLE "${table}" ENABLE ROW LEVEL SECURITY;`);
    }
  });

  it.each([
    ['plans_books_per_batch_check', `CHECK ("books_per_batch" BETWEEN 6 AND 10)`],
    ['plans_monthly_fee_paise_check', `CHECK ("monthly_fee_paise" > 0)`],
    ['plans_deposit_paise_check', `CHECK ("deposit_paise" >= 0)`],
    ['payments_amount_paise_check', `CHECK ("amount_paise" >= 0)`],
    ['payments_refunded_paise_check', `CHECK ("refunded_paise" BETWEEN 0 AND "amount_paise")`],
    ['refunds_amount_paise_check', `CHECK ("amount_paise" > 0)`],
    ['bucket_list_items_priority_check', `CHECK ("priority" BETWEEN 1 AND 10)`],
    ['copies_code_check', `CHECK ("code" ~ '^BKZ-[0-9]{6}$')`],
  ])('adds the check constraint %s', (name, check) => {
    expect(migration).toContain(`ADD CONSTRAINT "${name}" ${check};`);
  });

  it('ties a delivery task’s batches to its type (DELIVERY, PICKUP, SWAP)', () => {
    expect(migration).toContain('"delivery_tasks_batches_match_type_check"');
    expect(migration).toMatch(
      /"type" = 'SWAP' AND "delivery_batch_id" IS NOT NULL AND "pickup_batch_id" IS NOT NULL/,
    );
  });

  it('stores money only as integers in *_paise columns (hard rule 3)', () => {
    // Column definitions only (indented lines inside CREATE TABLE), not the CHECK constraints.
    const moneyColumns = [...migration.matchAll(/^\s+"(\w+_paise)" (\w+)/gm)];
    // plans: fee, deposit; payments: amount, refunded; refunds: amount.
    expect(moneyColumns.map(([, column]) => column)).toEqual([
      'monthly_fee_paise',
      'deposit_paise',
      'amount_paise',
      'refunded_paise',
      'amount_paise',
    ]);
    for (const [, column, type] of moneyColumns) {
      expect({ column, type }).toEqual({ column, type: 'INTEGER' });
    }
    expect(migration).not.toMatch(/DOUBLE PRECISION|REAL|NUMERIC|DECIMAL/);
  });
});
