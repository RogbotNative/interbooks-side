import type { StatusTone } from '@bookz/ui';
import { humanize } from '../../../components/preview';

/**
 * A status chip in one of the design's status tones (packages/ui README). Each tone is a tested
 * `textPairs` pair. TODO(BKZ-06): replace with the UI kit's Badge.
 */
const toneClasses: Record<StatusTone, string> = {
  success: 'bg-green-soft text-forest',
  pending: 'bg-amber-soft text-ink',
  info: 'bg-slate-soft text-ink',
  danger: 'bg-rose-soft text-terracotta',
  neutral: 'bg-sand-soft text-ink',
};

export function StatusBadge({ tone, children }: { tone: StatusTone; children: string }) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-pill px-2.5 py-0.5 text-caption font-bold ${toneClasses[tone]}`}
    >
      {children}
    </span>
  );
}

/** A badge for a status value, with its tone from a map in tones.ts; "—" for null. */
export function StatusOf<S extends string>({
  status,
  tones,
}: {
  status: S | null;
  tones: Record<S, StatusTone>;
}) {
  if (status === null) return <span className="text-muted">—</span>;
  return <StatusBadge tone={tones[status]}>{humanize(status)}</StatusBadge>;
}
