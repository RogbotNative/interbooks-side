# BKZ-55 — Rename the app from Bookz to InterBooks Café

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) |
| Week | 2 |
| Estimate | 0.25 day |
| Waits for | 09 (stacked on its part-2 PR until it merges) |
| Branch | `chore/bkz-55-interbooks-cafe-name` |
| Labels | `owner:mohith`, `area:admin`, `area:docs` |

Asked for by Mohith on 2026-12-01: the application is called **InterBooks Café** (capital B, accented é), not Bookz.

## Read first
- `docs/DECISIONS.md` (DECISION-17 records the name)
- `packages/ui/src/index.ts` (where the shared name constant lives)

## Paths you may change
- Every user-visible "Bookz": admin and mobile screens, browser tab titles, the mobile app's display `name`, the API docs title and the regenerated `packages/api-client`, demo data, seed data and their tests
- The demo sign-in domain `bookz.test`, which becomes `interbooks.test`, in code, tests and docs
- Comments, `package.json` descriptions and tsconfig `display` names that name the product
- The product name in the docs: `AGENTS.md`, `README.md`, `docs/**`, `prompts/**`, `.claude/commands/**`, `.github/ISSUE_TEMPLATE/**` and `packages/ui/README.md`
- This card and its row in `docs/tasks/README.md`

## Scope
- Show **InterBooks Café** wherever a person reads the product's name. Screens take it from one constant, `BRAND_NAME` in `@bookz/ui`.
- Keep `bookz` as the code name in identifiers, so no open branch breaks:
  - `@bookz/*` packages, `x-bookz-*` OpenAPI extensions and `bookz:*` metadata keys
  - storage keys, the app `slug` and `scheme` (release config, BKZ-17/41) and the Supabase `project_id`
  - `BKZ-xx` task numbers, `BKZ-000123` copy codes and the `Bookz-Online` repo
- Titles of existing source documents stay as they were written.

## Acceptance criteria
- [ ] The admin login page and sidebar show "InterBooks Café"; tab titles read "<Page> · InterBooks Café Admin".
- [ ] The mobile app's display name and home header read "InterBooks Café".
- [ ] The API docs title reads "InterBooks Café API", and `pnpm gen:client` shows no drift.
- [ ] `admin@interbooks.test` and `staff@interbooks.test` sign in to the admin in dev and mock mode; `@bookz.test` addresses no longer do.
- [ ] A search for the word `Bookz` finds only the kept code names and source-document titles.
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check` pass.

## Out of scope
- Renaming packages, the repo, task numbers or copy codes.
- The real web domain and the staging and production project names (`*.bookz.example`, `bookz-staging`, `bookz-prod`). They're decided with BKZ-41.
- A logo or wordmark artwork.
