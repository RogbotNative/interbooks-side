# BKZ-28 — Admin replenishment queue and return inspection screens

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 3 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 14, 26 contract (and 50 for the photo part) |
| Branch | `feat/bkz-28-replenish-inspect-ui` |
| Labels | `owner:mohith`, `area:admin` |

> **Taken back by Mohith on 2026-12-04**, after the handover, so his agents could build it on mock data straight away (see `AGENTS.md` §10). The collaborator doesn't take this card. Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §4.1

## Paths you may change
- `apps/admin/src/routes/replenishment/**`
- `apps/admin/src/routes/inspection/**`

## Scope
- Replenishment queue (slot, current batch, next list ready?) with 'create swap task' action; inspection screen marking each copy good/damaged/missing with a note.
- Optional inspection photo: drop in the ready-made `ImageUpload` widget from BKZ-50 (Mohith). No upload code of your own.

## Acceptance criteria
- [ ] Only allowed outcomes offered; API refusal shown clearly.
- [ ] Negative tests for missing note on damaged.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-14** merged: the admin shell.
> - **BKZ-26 contract** merged: the replenishment, swap-task and inspection schemas, hooks and mocks exist.
> - Mohith has written the detailed steps below.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md` (screen checklist)
- this card
- `docs/PRODUCT.md` §4.1, §4.2 and BR-05
- the contract and hook files the steps name
- the admin "copy from" files the steps name

Each part is one PR. Branch: `feat/bkz-28-replenish-inspect-ui-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Replenishment queue list (slot, current batch, next list ready?) | — |
| 2 | "Create swap task" action, showing API refusals clearly | — |
| 3 | Inspection screen: good, damaged or missing per copy. A note is required for damaged (negative test) | — |
| 4 | Optional photo: drop in the `ImageUpload` widget | ⏸ **BKZ-50** merged |

> **Detailed steps come later.** Mohith adds numbered steps under each part once BKZ-26's contract is merged. Until then, don't start coding.
