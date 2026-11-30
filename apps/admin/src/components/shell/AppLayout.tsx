import { Outlet } from 'react-router';
import { useDocumentTitle } from '../../lib/useDocumentTitle';
import type { AdminRoute } from '../../router/defineRoute';
import { usePageTitle } from '../../router/pageTitle';
import { Header } from './Header';
import { Sidebar } from './Sidebar';

/** The frame around every signed-in page: sidebar, header and the page itself. */
export function AppLayout({ sections }: { sections: readonly AdminRoute[] }) {
  const title = usePageTitle();
  useDocumentTitle(title);

  return (
    <div className="flex min-h-screen bg-background">
      <a
        href="#content"
        className="sr-only rounded-md bg-surface px-4 py-3 text-body font-bold text-forest shadow-card focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-10"
      >
        Skip to content
      </a>
      <Sidebar sections={sections} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header title={title} />
        <main id="content" tabIndex={-1} className="flex-1 px-8 py-8 focus:outline-none">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
