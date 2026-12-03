import type { BatchStatus, CopyStatus } from '@bookz/api-client';
import type { StatusTone } from '@bookz/ui';
import { humanize } from '../../../components/preview';

/**
 * Status badges in the @bookz/ui status tones (each fg/bg pair is in `textPairs`).
 * TODO(BKZ-06): use the UI kit's badge once it exists; candidate to share.
 */
const toneClasses: Record<StatusTone, string> = {
  success: 'bg-green-soft text-forest',
  pending: 'bg-amber-soft text-ink',
  info: 'bg-slate-soft text-ink',
  danger: 'bg-rose-soft text-terracotta',
  neutral: 'bg-sand-soft text-ink',
};

/** Copy statuses, as the @bookz/ui README maps them (PRODUCT.md §4.1). */
const copyTones: Record<CopyStatus, StatusTone> = {
  AVAILABLE: 'success',
  RESERVED: 'pending',
  OUT_WITH_SUBSCRIBER: 'info',
  IN_INSPECTION: 'neutral',
  DAMAGED: 'danger',
  RETIRED: 'neutral',
};

/** Batch statuses (PRODUCT.md §4.2): waiting on us is pending, out in the world is info. */
const batchTones: Record<BatchStatus, StatusTone> = {
  CONFIRMED: 'pending',
  DISPATCHED: 'info',
  DELIVERED: 'info',
  PICKUP_SCHEDULED: 'pending',
  RETURNED: 'neutral',
  CLOSED: 'success',
  CANCELLED: 'danger',
};

export function Badge({ tone, children }: { tone: StatusTone; children: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-pill px-2.5 py-0.5 text-caption font-bold ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

export function BatchStatusBadge({ status }: { status: BatchStatus }) {
  return <Badge tone={batchTones[status]}>{humanize(status)}</Badge>;
}

export function CopyStatusBadge({ status }: { status: CopyStatus }) {
  return <Badge tone={copyTones[status]}>{humanize(status)}</Badge>;
}
