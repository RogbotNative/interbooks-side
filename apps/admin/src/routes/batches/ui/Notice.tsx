import type { ReactNode } from 'react';

export type NoticeTone = 'error' | 'warning' | 'success' | 'info';

/** Ink on cream with a coloured edge, so every text pair stays in `textPairs`. */
const edges: Record<NoticeTone, string> = {
  error: 'border-l-terracotta',
  warning: 'border-l-amber',
  success: 'border-l-forest',
  info: 'border-l-sand',
};

/**
 * A message box. `announce` picks how screen readers hear it: "alert" interrupts (errors the user
 * must act on), "status" waits its turn (outcomes), and "none" is read in place (standing
 * conditions). TODO(BKZ-06): use the UI kit's notice once it exists; candidate to share.
 */
export function Notice({
  tone,
  title,
  announce,
  children,
}: {
  tone: NoticeTone;
  title: string;
  announce: 'alert' | 'status' | 'none';
  children?: ReactNode;
}) {
  return (
    <div
      role={announce === 'none' ? undefined : announce}
      className={`rounded-lg border border-sand border-l-4 bg-surface px-4 py-3 text-ink ${edges[tone]}`}
    >
      <p className="text-body font-bold">{title}</p>
      {children ? <div className="mt-1 text-body-small">{children}</div> : null}
    </div>
  );
}
