import type { RouterProviderProps } from 'react-router';
import { RouterProvider } from 'react-router/dom';
import { AdminQueryProvider } from './lib/AdminQueryProvider';
import type { AuthAdapter } from './lib/auth/adapter';
import { SessionProvider } from './lib/auth/SessionProvider';

export interface AppProps {
  /** Built once outside React: createBrowserRouter(buildRoutes(adminRoutes)) in main.tsx. */
  router: RouterProviderProps['router'];
  /** How people sign in: createAuthAdapter() in main.tsx, a fake in tests. */
  adapter: AuthAdapter;
}

/** The admin app: session, then data fetching tied to it, then the routes. */
export function App({ router, adapter }: AppProps) {
  return (
    <SessionProvider adapter={adapter}>
      <AdminQueryProvider>
        <RouterProvider router={router} />
      </AdminQueryProvider>
    </SessionProvider>
  );
}
