import type { ReactNode } from 'react';

/** A whole-page status line, such as "Loading…" while the session is checked at start-up. */
export function FullPageMessage({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex min-h-screen items-center justify-center bg-background text-body text-muted"
    >
      {children}
    </div>
  );
}
