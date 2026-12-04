import {
  canTransition,
  OptionalNoteSchema,
  ReasonSchema,
  SUBSCRIBER_TRANSITIONS,
  type SubscriberStatus,
} from '@bookz/schemas';

/**
 * The Super Admin's account actions on a subscriber (PRODUCT.md §2, §4.4). Which ones a status
 * offers comes from the shared state machine, never a local rule; the API enforces it too.
 */
export type SubscriberAction = 'approve' | 'reject' | 'suspend' | 'reinstate';

const ORDER: readonly SubscriberAction[] = ['approve', 'reject', 'suspend', 'reinstate'];

const target: Record<SubscriberAction, SubscriberStatus> = {
  approve: 'APPROVED',
  reject: 'REJECTED',
  suspend: 'SUSPENDED',
  reinstate: 'APPROVED',
};

/** Approve and reinstate both lead to APPROVED; each starts from one status only. */
const onlyFrom: Partial<Record<SubscriberAction, SubscriberStatus>> = {
  approve: 'PENDING_APPROVAL',
  reinstate: 'SUSPENDED',
};

export function availableActions(status: SubscriberStatus): SubscriberAction[] {
  return ORDER.filter(
    (action) =>
      (onlyFrom[action] === undefined || onlyFrom[action] === status) &&
      canTransition(SUBSCRIBER_TRANSITIONS, status, target[action]),
  );
}

/**
 * Whether the assign-plan form shows. Matches the BKZ-09 contract's mock, which refuses DELETED
 * and REJECTED subscribers; the API (BKZ-20) has the final say.
 */
export function canAssignPlan(status: SubscriberStatus): boolean {
  return status !== 'DELETED' && status !== 'REJECTED';
}

export interface ActionCopy {
  /** The button that opens the form. */
  button: string;
  /** The form's submit button. */
  confirm: string;
  /** Announced after it succeeds. */
  done: string;
  /** Reject and suspend need a reason (ReasonInputSchema); the others take an optional note. */
  field: 'reason' | 'note';
  label: string;
}

export const actionCopy: Record<SubscriberAction, ActionCopy> = {
  approve: {
    button: 'Approve',
    confirm: 'Approve subscriber',
    done: 'Subscriber approved. They can now choose a plan and pay.',
    field: 'note',
    label: 'Note (optional)',
  },
  reject: {
    button: 'Reject',
    confirm: 'Reject subscriber',
    done: 'Subscriber rejected.',
    field: 'reason',
    label: 'Reason for rejecting',
  },
  suspend: {
    button: 'Suspend',
    confirm: 'Suspend subscriber',
    done: 'Subscriber suspended.',
    field: 'reason',
    label: 'Reason for suspending',
  },
  reinstate: {
    button: 'Reinstate',
    confirm: 'Reinstate subscriber',
    done: 'Subscriber reinstated.',
    field: 'note',
    label: 'Note (optional)',
  },
};

/** The limits come from the shared schemas, so the form and the API agree. */
export const REASON_MIN = ReasonSchema.minLength ?? 3;
export const REASON_MAX = ReasonSchema.maxLength ?? 500;
export const NOTE_MAX = OptionalNoteSchema.shape.note.unwrap().maxLength ?? 500;

/** Why a reason fails ReasonSchema, in words; null when it passes. */
export function reasonProblem(text: string): string | null {
  if (ReasonSchema.safeParse(text).success) return null;
  const length = text.trim().length;
  if (length === 0) return 'Give a reason.';
  if (length < REASON_MIN) return `Give a reason of at least ${REASON_MIN} characters.`;
  return `Keep the reason to ${REASON_MAX} characters or fewer.`;
}

/** Why an optional note fails OptionalNoteSchema, in words; null when it passes. */
export function noteProblem(text: string): string | null {
  const trimmed = text.trim();
  if (OptionalNoteSchema.safeParse(trimmed === '' ? {} : { note: trimmed }).success) return null;
  return `Keep the note to ${NOTE_MAX} characters or fewer.`;
}
