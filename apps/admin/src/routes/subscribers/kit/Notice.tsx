import type { ReactNode } from 'react';

/**
 * A message after an action. `success` is announced politely (role="status"); `error` is
 * announced at once (role="alert"). TODO(BKZ-06): replace with the UI kit's banner.
 */
export function Notice({ tone, children }: { tone: 'success' | 'error'; children: ReactNode }) {
  return tone === 'success' ? (
    <p role="status" className="rounded-md bg-green-soft px-4 py-3 text-body font-bold text-forest">
      {children}
    </p>
  ) : (
    <p
      role="alert"
      className="rounded-md bg-rose-soft px-4 py-3 text-body font-bold text-terracotta"
    >
      {children}
    </p>
  );
}
