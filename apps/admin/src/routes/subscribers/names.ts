import { SubscriberStatusSchema, type SubscriberStatus } from '@bookz/schemas';

/** OTP sign-ups have no name until onboarding, so fall back to the phone number. */
export function subscriberName(subscriber: { name: string | null; phone: string | null }): string {
  return subscriber.name ?? subscriber.phone ?? 'Name not given yet';
}

/** The list filter: one status, or every subscriber. */
export type StatusFilter = SubscriberStatus | 'ALL';

/** The approval queue is where the section opens. */
export const DEFAULT_STATUS_FILTER: StatusFilter = 'PENDING_APPROVAL';

/** Reads `?status=` from the URL; anything unknown means the default. */
export function parseStatusFilter(value: string | null): StatusFilter {
  if (value === 'ALL') return 'ALL';
  const parsed = SubscriberStatusSchema.safeParse(value);
  return parsed.success ? parsed.data : DEFAULT_STATUS_FILTER;
}

/** Where the list sends the detail page's "Back" link: the list's own `?…` query. */
export function backSearch(state: unknown): string {
  if (typeof state !== 'object' || state === null) return '';
  const from = (state as Record<string, unknown>)['from'];
  return typeof from === 'string' && from.startsWith('?') ? from : '';
}
