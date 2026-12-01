# Admin sections (`src/routes`)

Each folder here is one admin section: one page in the sidebar. The shell finds the folders by itself (`src/router/registry.ts`), so you never edit a menu or a router file.

## Add or build a section

1. **The folder and its `route.tsx`.** The folder name is the URL: `routes/inventory` is `/inventory`. `route.tsx` default-exports `defineRoute({ … })`:

   ```tsx
   import { defineRoute } from '../../router/defineRoute';
   import { InventoryPage } from './InventoryPage';

   export default defineRoute({
     path: 'inventory', // must equal the folder name
     title: 'Inventory', // header and browser tab
     roles: ['SUPER_ADMIN', 'STAFF'], // who may open it: required, never empty
     nav: { group: 'catalogue', order: 10 }, // sidebar group and position
     Component: InventoryPage,
     children: [
       // optional sub-pages; they inherit the roles, or narrow them
       { path: 'import', title: 'Import titles', Component: ImportPage },
     ],
   });
   ```

2. **The page.** Put the screen in its own file next to `route.tsx` (for example `InventoryPage.tsx`) and its tests in `__tests__/`. When you build a section that has a placeholder, replace `placeholder({ … })` with your page. If the section has a `Preview.tsx` (BKZ-56: read-only demo data under the placeholder), delete it in the same PR. Keep the `roles` as they are unless Mohith says otherwise.

3. **Check it.** Run `pnpm dev --filter admin` and sign in as each demo account. The section should appear in the sidebar only for the roles you listed. Staff opening a Super-Admin-only URL gets the 403 page.

## Rules

- **Roles come from the card and `docs/PRODUCT.md` §2.** Staff never sees payments, plans, staff accounts, settings, ads or announcements.
- **Hiding is not security.** The API refuses the same things (AGENTS.md hard rule 2). Inside a page, hide Super-Admin-only actions with `useCan(['SUPER_ADMIN'])` from `src/lib/permissions.ts`.
- **Who is signed in:** `useSession()` from `src/lib/auth/session.ts` gives `user.name`, `user.email` and `user.role`.
- **Mistakes stop the app on purpose.** A missing or empty `roles`, a role that isn't `SUPER_ADMIN` or `STAFF`, or a `path` unlike the folder name stops the app at start-up, and `pnpm test` fails, with a message naming the file.
- **Data** comes from `@bookz/api-client` hooks, never `fetch` (AGENTS.md hard rule 1).
