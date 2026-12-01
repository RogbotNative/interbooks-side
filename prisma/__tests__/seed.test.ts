import { CopyCodeSchema, OUTGOING_BATCH_STATUSES, RoleSchema } from '@bookz/schemas';
import { describe, expect, it } from 'vitest';
import { buildSeedRows } from '../seed-data.ts';
import { checkSeedTarget, DEV_PROJECT_REF } from '../seed-guard.ts';

const PASSWORD = 'not-a-real-password-123';

describe('seed guard (AGENTS.md §5.10)', () => {
  it.each([
    `postgresql://postgres:${PASSWORD}@127.0.0.1:54322/postgres`,
    `postgresql://postgres:${PASSWORD}@localhost:54322/postgres`,
    `postgres://postgres:${PASSWORD}@[::1]:54322/postgres`,
  ])('allows the local stack: %s', (url) => {
    expect(checkSeedTarget(url, false)).toEqual({ ok: true, target: 'local' });
  });

  it.each([
    `postgresql://postgres:${PASSWORD}@db.${DEV_PROJECT_REF}.supabase.co:5432/postgres`,
    `postgresql://postgres.${DEV_PROJECT_REF}:${PASSWORD}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`,
  ])('allows the shared dev project only with --allow-dev-project: %s', (url) => {
    expect(checkSeedTarget(url, true)).toEqual({ ok: true, target: 'dev' });
    const refused = checkSeedTarget(url, false);
    expect(refused.ok).toBe(false);
  });

  it.each([
    [
      'another Supabase project (staging, production)',
      `postgresql://postgres:${PASSWORD}@db.abcdefghijklmnopqrst.supabase.co:5432/postgres`,
    ],
    [
      'another project on the pooler',
      `postgresql://postgres.abcdefghijklmnopqrst:${PASSWORD}@aws-0-ap-south-1.pooler.supabase.com:5432/postgres`,
    ],
    ['any other host', `postgresql://postgres:${PASSWORD}@db.example.com:5432/postgres`],
    [
      'a host that only contains the dev ref',
      `postgresql://postgres:${PASSWORD}@${DEV_PROJECT_REF}x.example.com/postgres`,
    ],
    ['a MySQL URL', `mysql://root:${PASSWORD}@127.0.0.1:3306/bookz`],
    ['something that is not a URL', 'not a url'],
    ['no URL at all', undefined],
  ])('refuses %s, even with --allow-dev-project', (_label, url) => {
    const result = checkSeedTarget(url, true);
    expect(result.ok).toBe(false);
  });

  it('never repeats the URL (or its password) in a refusal', () => {
    for (const url of [
      `postgresql://postgres:${PASSWORD}@db.example.com:5432/postgres`,
      `postgresql://postgres:${PASSWORD}@db.${DEV_PROJECT_REF}.supabase.co:5432/postgres`,
    ]) {
      const result = checkSeedTarget(url, false);
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.reason).not.toContain(PASSWORD);
        expect(result.reason).not.toContain('example.com');
      }
    }
  });
});

describe('seed rows', () => {
  const rows = buildSeedRows(new Date('2026-11-30T05:30:00.000Z'));

  it('has the card’s catalogue: 50 titles and 200 copies with unique BKZ codes', () => {
    expect(rows.titles).toHaveLength(50);
    expect(rows.copies).toHaveLength(200);
    expect(new Set(rows.copies.map((c) => c.code)).size).toBe(200);
    for (const c of rows.copies) expect(CopyCodeSchema.safeParse(c.code).success).toBe(true);
  });

  it('has users for every role', () => {
    const roles = new Set(rows.users.map((u) => u.role));
    expect([...roles].sort()).toEqual([...RoleSchema.options].sort());
  });

  it('gives every subscriber a profile, and only subscribers', () => {
    const subscriberIds = rows.users.filter((u) => u.role === 'SUBSCRIBER').map((u) => u.id);
    expect(rows.subscriberProfiles.map((p) => p.userId).sort()).toEqual([...subscriberIds].sort());
  });

  it('seeds no copy that would need a batch (batches only come from real allocation)', () => {
    for (const c of rows.copies) {
      expect(['AVAILABLE', 'DAMAGED', 'RETIRED']).toContain(c.status);
    }
    expect(OUTGOING_BATCH_STATUSES.length).toBeGreaterThan(0);
  });

  it('keeps at most one live subscription per subscriber', () => {
    const live = rows.subscriptions.filter(
      (s) => s.status !== 'CANCELLED' && s.status !== 'EXPIRED',
    );
    expect(new Set(live.map((s) => s.subscriberId)).size).toBe(live.length);
  });

  it('keeps plans inside BR-01 and money in integer paise', () => {
    for (const p of rows.plans) {
      expect(p.booksPerBatch).toBeGreaterThanOrEqual(6);
      expect(p.booksPerBatch).toBeLessThanOrEqual(10);
      expect(Number.isInteger(p.monthlyFeePaise) && p.monthlyFeePaise > 0).toBe(true);
      expect(Number.isInteger(p.depositPaise) && (p.depositPaise ?? 0) >= 0).toBe(true);
    }
  });

  it('only points at rows it also seeds', () => {
    const ids = (list: { id?: string | null }[]) => new Set(list.map((r) => r.id));
    const titles = ids(rows.titles);
    const categories = ids(rows.categories);
    const plans = ids(rows.plans);
    const subscribers = new Set(rows.subscriberProfiles.map((p) => p.userId));
    for (const r of rows.titleCategories) {
      expect(titles.has(r.titleId) && categories.has(r.categoryId)).toBe(true);
    }
    for (const c of rows.copies) expect(titles.has(c.titleId)).toBe(true);
    for (const s of rows.subscriptions) {
      expect(subscribers.has(s.subscriberId) && plans.has(s.planId)).toBe(true);
    }
    for (const a of rows.addresses) expect(subscribers.has(a.subscriberId)).toBe(true);
  });

  it('leaves every password unset until real sign-in exists (BKZ-10)', () => {
    for (const u of rows.users) expect(u.passwordHash ?? null).toBeNull();
  });
});
