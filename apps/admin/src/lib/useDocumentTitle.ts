import { useEffect } from 'react';

/** Sets the browser tab title: "Inventory · Bookz Admin", or just "Bookz Admin". */
export function useDocumentTitle(title: string | null): void {
  useEffect(() => {
    document.title = title ? `${title} · Bookz Admin` : 'Bookz Admin';
  }, [title]);
}
