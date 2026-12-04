/**
 * A one-line outcome after an action: success is a polite status, an error is an alert, so screen
 * readers announce both. TODO(BKZ-06): a candidate for the UI kit.
 */
import type { ReactNode } from 'react';

export function Notice({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  return tone === 'success' ? (
    <p role="status" className="rounded-md bg-green-soft px-4 py-3 text-body text-forest">
      {children}
    </p>
  ) : (
    <p role="alert" className="rounded-md bg-rose-soft px-4 py-3 text-body text-terracotta">
      {children}
    </p>
  );
}
