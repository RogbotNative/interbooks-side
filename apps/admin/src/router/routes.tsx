import type { RouteObject } from 'react-router';
import { AppLayout } from '../components/shell/AppLayout';
import { StartPage } from '../components/shell/StartPage';
import { LoginPage } from '../pages/LoginPage';
import { NotFoundPage } from '../pages/NotFoundPage';
import type { AdminRoute } from './defineRoute';
import { RedirectIfSignedIn, RequireAuth, RequireRole } from './guards';
import type { RouteHandle } from './pageTitle';

/**
 * The admin app's routes:
 * - /login is the only public page
 * - everything else needs a signed-in admin and sits inside the shell layout
 * - each section, and each of its sub-pages, also needs one of its roles (403 otherwise)
 * - unknown paths show 404 to signed-in users; signed-out visitors are sent to /login first
 */
export function buildRoutes(sections: readonly AdminRoute[]): RouteObject[] {
  return [
    {
      path: '/login',
      element: (
        <RedirectIfSignedIn>
          <LoginPage />
        </RedirectIfSignedIn>
      ),
    },
    {
      path: '/',
      element: (
        <RequireAuth>
          <AppLayout sections={sections} />
        </RequireAuth>
      ),
      children: [
        { index: true, element: <StartPage sections={sections} /> },
        ...sections.map(sectionRoute),
        {
          path: '*',
          handle: { title: 'Page not found' } satisfies RouteHandle,
          element: <NotFoundPage />,
        },
      ],
    },
  ];
}

function sectionRoute(section: AdminRoute): RouteObject {
  const { Component } = section;
  return {
    path: section.path,
    children: [
      {
        index: true,
        handle: { title: section.title } satisfies RouteHandle,
        element: (
          <RequireRole roles={section.roles}>
            <Component />
          </RequireRole>
        ),
      },
      ...(section.children ?? []).map(({ path, title, roles, Component: Page }) => ({
        path,
        handle: { title } satisfies RouteHandle,
        element: (
          <RequireRole roles={roles ?? section.roles}>
            <Page />
          </RequireRole>
        ),
      })),
    ],
  };
}
