# BKZ-38 — Admin dashboard and export screens

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 5 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 14, 37 contract |
| Branch | `feat/bkz-38-dashboard-ui` |
| Labels | `owner:mohith`, `area:admin` |

> **Taken back by Mohith on 2026-12-04**, after the handover, so his agents could build it on mock data straight away (see `AGENTS.md` §10). The collaborator doesn't take this card. Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- BKZ-37 card

## Paths you may change
- `apps/admin/src/routes/dashboard/**`
- `apps/admin/src/routes/exports/**`

## Scope
- Tiles linking to filtered lists; export buttons using current filters.

## Acceptance criteria
- [ ] Revenue tile hidden for Staff.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-14** merged: the admin shell, including the user's role.
> - **BKZ-37 contract** merged: the dashboard-count and export schemas, hooks and mocks exist.
> - Mohith has written the detailed steps below.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md` (screen checklist)
- this card
- `docs/PRODUCT.md` §2 (Staff can't see revenue) and §5
- the contract and hook files the steps name
- the admin "copy from" files the steps name

Each part is one PR. Branch: `feat/bkz-38-dashboard-ui-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Dashboard tiles linking to filtered lists. The revenue tile is hidden for Staff (role test) | — |
| 2 | Export buttons that use the current filters | — |

> **Detailed steps come later.** Mohith adds numbered steps under each part once BKZ-37's contract is merged. Until then, don't start coding.
