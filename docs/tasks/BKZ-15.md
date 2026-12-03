# BKZ-15 — Admin inventory screens

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 2 |
| Estimate | 3–5 days (pre-agent sizing) |
| Waits for | 09 contract, 14 (and 50 for the images part) |
| Branch | `feat/bkz-15-admin-inventory` |
| Labels | `owner:mohith`, `area:admin` |

> **Reassigned to Mohith on 2026-12-03.** Jaishree isn't starting screens for now, and payment milestone M2 needs the admin on staging. The "For Jaishree: parts and steps" section below is kept for reference.

## Read first
- docs/PRODUCT.md §5
- approved screens from BKZ-08

## Paths you may change
- `apps/admin/src/routes/inventory/**`

## Scope
- Title list (search, filters by category/status/condition, pagination), title create/edit form, copies table with status badges, categories and tags management.
- Title images: drop in the ready-made `ImageUpload` widget from BKZ-50 (Mohith). No upload code of your own.
- Uses api-client hooks; mock until BKZ-12 merges.

## Acceptance criteria
- [ ] All states designed: loading, empty, error, no permission.
- [ ] Form validation uses the shared Zod schema; negative tests for each rule.
- [ ] Works at 1280 px; screenshots in the PR.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-09 contract** merged: the catalogue schemas, hooks and mocks exist.
> - **BKZ-14** merged: the admin shell (menu and page layout) exists.
> - Mohith has written the detailed steps below.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md` (screen checklist)
- this card
- `docs/PRODUCT.md` §4.1 and §5
- the contract and hook files the steps name
- the "copy from" files: `apps/admin/src/components/shell/ApiStatus.tsx` and `apps/admin/src/components/shell/__tests__/ApiStatus.test.tsx`, plus `apps/admin/src/routes/README.md` (how a section's page plugs in), until the steps name better ones

Each part is one PR. Branch: `feat/bkz-15-admin-inventory-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Title list: table with loading, empty and error states | — |
| 2 | Search, filters (category, status, condition) and pagination on the list | — |
| 3 | Title create/edit form using the shared Zod schema, with a negative test per rule | — |
| 4 | Title images: drop the `ImageUpload` widget into the form | ⏸ **BKZ-50** merged |
| 5 | Copies table with status badges | — |
| 6 | Categories and tags management | — |

> **Detailed steps come later.** These parts use API contracts that arrive with BKZ-09. When the contract is merged, Mohith adds numbered steps, exact file names and the "copy from" files under each part. Until then, read the parts so you know what's coming, and **don't start coding**.
