# BKZ-16 — Admin CSV import screen

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 3 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 13, 15 |
| Branch | `feat/bkz-16-csv-import-ui` |
| Labels | `owner:collaborator`, `area:admin` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- BKZ-13 card

## Paths you may change
- `apps/admin/src/routes/inventory/import/**`

## Scope
- Template download, upload, dry-run preview with row errors, commit, progress and result.

## Acceptance criteria
- [ ] Errors show row number and field.
- [ ] A failed commit is clearly reported; nothing silently drops.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-13** merged: the CSV import endpoints, hooks and mocks exist.
> - Your own **BKZ-15** merged: this screen lives inside inventory.
> - Mohith has written the detailed steps below.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md` (screen checklist)
- this card
- `docs/PRODUCT.md` §5 (CSV import)
- the contract and hook files the steps name
- the admin "copy from" files the steps name

Each part is one PR. Branch: `feat/bkz-16-csv-import-ui-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Template download button, and a file picker that accepts only `.csv` files (negative test: other files are refused) | — |
| 2 | Upload and a dry-run preview table showing each row's errors (row number and field) | — |
| 3 | Commit button, progress, and a result screen, including a clear "failed" state | — |

> **Detailed steps come later.** Mohith adds numbered steps under each part once BKZ-13's contract is merged. Until then, don't start coding.
