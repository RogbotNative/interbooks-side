/**
 * Every admin section, found from the folders in src/routes. Adding a folder with a route.tsx
 * adds the page and its sidebar entry for the roles it names; nothing else needs editing.
 *
 * Mistakes stop the app at start-up (and fail the tests) instead of quietly showing a page to the
 * wrong people: a section must name at least one admin role.
 */
import { isAdminRole } from '../lib/auth/roles';
import { NAV_GROUPS, type AdminRoute } from './defineRoute';

export interface RouteModule {
  default?: unknown;
}

/** Paths the shell itself uses, so no section may take them. */
const RESERVED_PATHS = new Set(['login']);

/** `inventory`, `return-inspection` */
const SECTION_PATH = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** `import`, `:titleId`, `:titleId/edit` */
const SUB_ROUTE_PATH = /^:?[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*(?:\/:?[a-zA-Z0-9]+(?:-[a-zA-Z0-9]+)*)*$/;

export class RouteConfigError extends Error {
  override readonly name = 'RouteConfigError';
}

/** Checks and sorts the sections found in route files (keys are file paths, as from import.meta.glob). */
export function buildRegistry(modules: Record<string, RouteModule>): AdminRoute[] {
  const routes = Object.entries(modules).map(([file, module]) => checkRoute(file, module.default));

  const seen = new Set<string>();
  for (const route of routes) {
    if (seen.has(route.path)) {
      throw new RouteConfigError(`Two sections use the path "${route.path}".`);
    }
    seen.add(route.path);
  }

  return routes.sort(
    (a, b) =>
      NAV_GROUPS.indexOf(a.nav.group) - NAV_GROUPS.indexOf(b.nav.group) ||
      a.nav.order - b.nav.order ||
      a.path.localeCompare(b.path),
  );
}

function checkRoute(file: string, value: unknown): AdminRoute {
  if (!isRecord(value)) {
    throw new RouteConfigError(`${file}: must default-export defineRoute({ … }).`);
  }

  const problems: string[] = [];
  const folder = /\/routes\/([^/]+)\/route\.tsx$/.exec(file)?.[1];
  const { path, title, roles, nav, Component, children } = value;

  if (typeof path !== 'string' || !SECTION_PATH.test(path)) {
    problems.push('path must be lower-case words joined by dashes, like "inventory".');
  } else if (path !== folder) {
    problems.push(`path "${path}" must match its folder name "${folder}".`);
  } else if (RESERVED_PATHS.has(path)) {
    problems.push(`path "${path}" is used by the shell.`);
  }
  if (!isText(title)) problems.push('title is required.');
  problems.push(...roleProblems(roles));
  if (!isRecord(nav) || !(NAV_GROUPS as readonly unknown[]).includes(nav['group'])) {
    problems.push(`nav.group must be one of: ${NAV_GROUPS.join(', ')}.`);
  } else if (typeof nav['order'] !== 'number' || !Number.isFinite(nav['order'])) {
    problems.push('nav.order must be a number.');
  }
  if (!isComponent(Component)) problems.push('Component must be a React component.');

  if (children !== undefined) {
    if (!Array.isArray(children)) {
      problems.push('children must be a list.');
    } else {
      const sectionRoles: unknown[] = Array.isArray(roles) ? roles : [];
      for (const child of children as unknown[]) {
        problems.push(...childProblems(child, sectionRoles));
      }
    }
  }

  if (problems.length > 0) {
    throw new RouteConfigError(`${file}:\n- ${problems.join('\n- ')}`);
  }
  return value as unknown as AdminRoute;
}

function childProblems(child: unknown, sectionRoles: unknown[]): string[] {
  if (!isRecord(child)) return ['each child must be an object.'];

  const name = `child "${String(child['path'])}"`;
  const problems: string[] = [];
  if (typeof child['path'] !== 'string' || !SUB_ROUTE_PATH.test(child['path'])) {
    problems.push(`${name}: path must be like "import" or ":titleId/edit".`);
  }
  if (!isText(child['title'])) problems.push(`${name}: title is required.`);
  if (child['roles'] !== undefined) {
    problems.push(...roleProblems(child['roles']).map((problem) => `${name}: ${problem}`));
    if (Array.isArray(child['roles'])) {
      for (const role of child['roles'] as unknown[]) {
        if (!sectionRoles.includes(role)) {
          problems.push(`${name}: ${String(role)} can't open the section, so it can't open this.`);
        }
      }
    }
  }
  if (!isComponent(child['Component']))
    problems.push(`${name}: Component must be a React component.`);
  return problems;
}

function roleProblems(roles: unknown): string[] {
  if (!Array.isArray(roles) || roles.length === 0) {
    return ['roles must list at least one role (nobody gets in by default).'];
  }
  const problems = (roles as unknown[])
    .filter((role) => !isAdminRole(role))
    .map((role) => `"${String(role)}" isn't an admin role.`);
  if (new Set(roles).size !== roles.length) problems.push('roles lists a role twice.');
  return problems;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isText(value: unknown): boolean {
  return typeof value === 'string' && value.trim() !== '';
}

/** Function components, and the objects React.lazy() and React.memo() return. */
function isComponent(value: unknown): boolean {
  return typeof value === 'function' || (typeof value === 'object' && value !== null);
}

/** The real sections: src/routes/<folder>/route.tsx. */
export const adminRoutes: AdminRoute[] = buildRegistry(
  import.meta.glob<RouteModule>('../routes/*/route.tsx', { eager: true }),
);
