import { describe, expect, it } from 'vitest';
import { HealthResponseSchema } from '../health.js';

const valid = { status: 'ok', version: '0.1.0', time: '2026-11-17T10:00:00.000Z' };

describe('HealthResponseSchema', () => {
  it('accepts a healthy response', () => {
    expect(HealthResponseSchema.parse(valid)).toEqual(valid);
  });

  it.each([
    ['a status other than "ok"', { ...valid, status: 'down' }],
    ['a missing time', { status: 'ok', version: '0.1.0' }],
    ['a non-ISO time', { ...valid, time: '17/11/2026 10:00' }],
    ['an empty version', { ...valid, version: '' }],
    ['unknown extra fields', { ...valid, debug: true }],
    ['a non-object body', 'ok'],
  ])('rejects %s', (_label, input) => {
    expect(HealthResponseSchema.safeParse(input).success).toBe(false);
  });
});
