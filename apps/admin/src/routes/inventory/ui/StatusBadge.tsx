/**
 * Status badges in the UI kit's tones. The word is always there: colour never carries the meaning
 * alone. TODO(BKZ-06): replace with the UI kit's Badge once it exists.
 */
import type { CopyStatus, TitleStatus } from '@bookz/schemas';
import type { StatusTone } from '@bookz/ui';
import type { ReactNode } from 'react';
import { copyStatusLabels, copyStatusTones, titleStatusLabels, titleStatusTones } from '../labels';

/** Each pair is in @bookz/ui's textPairs, so it reaches 4.5:1. */
const toneClass: Record<StatusTone, string> = {
  success: 'bg-green-soft text-forest',
  pending: 'bg-amber-soft text-ink',
  info: 'bg-slate-soft text-ink',
  danger: 'bg-rose-soft text-terracotta',
  neutral: 'bg-sand-soft text-ink',
};

export function Badge({ tone, children }: { tone: StatusTone; children: ReactNode }) {
  return (
    <span
      data-tone={tone}
      className={`inline-flex whitespace-nowrap rounded-pill px-2.5 py-1 text-caption font-bold ${toneClass[tone]}`}
    >
      {children}
    </span>
  );
}

export function CopyStatusBadge({ status }: { status: CopyStatus }) {
  return <Badge tone={copyStatusTones[status]}>{copyStatusLabels[status]}</Badge>;
}

export function TitleStatusBadge({ status }: { status: TitleStatus }) {
  return <Badge tone={titleStatusTones[status]}>{titleStatusLabels[status]}</Badge>;
}
