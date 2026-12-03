import { BRAND_NAME } from '@bookz/ui';
import { useEffect } from 'react';

/** The admin app's name: "InterBooks Café Admin". */
export const ADMIN_TITLE = `${BRAND_NAME} Admin`;

/** Sets the browser tab title: "Inventory · InterBooks Café Admin", or just "InterBooks Café Admin". */
export function useDocumentTitle(title: string | null): void {
  useEffect(() => {
    document.title = title ? `${title} · ${ADMIN_TITLE}` : ADMIN_TITLE;
  }, [title]);
}
