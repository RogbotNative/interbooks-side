import { SubscriberStatusSchema } from '@bookz/schemas';
import { describe, expect, it } from 'vitest';
import { availableActions, canAssignPlan, noteProblem, reasonProblem } from '../actions';

describe('availableActions follows PRODUCT.md §4.4', () => {
  it.each([
    ['PENDING_APPROVAL', ['approve', 'reject']],
    ['APPROVED', ['suspend']],
    ['SUSPENDED', ['reinstate']],
    ['REJECTED', []],
    ['DELETION_REQUESTED', []],
    ['DELETED', []],
  ] as const)('%s offers %j', (status, expected) => {
    expect(availableActions(status)).toEqual(expected);
  });

  it('covers every subscriber status', () => {
    for (const status of SubscriberStatusSchema.options) {
      expect(Array.isArray(availableActions(status))).toBe(true);
    }
  });
});

describe('canAssignPlan', () => {
  it('refuses deleted and rejected subscribers', () => {
    expect(canAssignPlan('DELETED')).toBe(false);
    expect(canAssignPlan('REJECTED')).toBe(false);
  });

  it('allows pending, approved and suspended subscribers', () => {
    expect(canAssignPlan('PENDING_APPROVAL')).toBe(true);
    expect(canAssignPlan('APPROVED')).toBe(true);
    expect(canAssignPlan('SUSPENDED')).toBe(true);
  });
});

describe('reasonProblem uses ReasonSchema (3–500 characters, trimmed)', () => {
  it('accepts a reason of 3 to 500 characters', () => {
    expect(reasonProblem('abc')).toBeNull();
    expect(reasonProblem('  abc  ')).toBeNull();
    expect(reasonProblem('x'.repeat(500))).toBeNull();
  });

  it.each([
    ['', 'Give a reason.'],
    ['    ', 'Give a reason.'],
    ['ab', 'Give a reason of at least 3 characters.'],
    ['  ab  ', 'Give a reason of at least 3 characters.'],
    ['x'.repeat(501), 'Keep the reason to 500 characters or fewer.'],
  ])('refuses %j', (text, message) => {
    expect(reasonProblem(text)).toBe(message);
  });
});

describe('noteProblem uses OptionalNoteSchema (optional, up to 500)', () => {
  it('accepts no note, a blank note and a 500-character note', () => {
    expect(noteProblem('')).toBeNull();
    expect(noteProblem('   ')).toBeNull();
    expect(noteProblem('n'.repeat(500))).toBeNull();
  });

  it('refuses a note over 500 characters', () => {
    expect(noteProblem('n'.repeat(501))).toBe('Keep the note to 500 characters or fewer.');
  });
});
