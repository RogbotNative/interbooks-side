# BKZ-43 — E2E tests: Playwright (admin), Maestro (mobile), payment scenarios

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 4–6 |
| Estimate | 3–4 days (pre-agent sizing) |
| Waits for | 27, 32, 33 |
| Branch | `test/bkz-43-e2e` |
| Labels | `owner:collaborator`, `area:docs` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §1

## Paths you may change
- `tests/e2e/**`

## Scope
- Admin: login, inventory create, CSV import, approve subscriber, allocate batch, inspect return. Mobile: sign-up to submitted bucket list; agent delivery with proof. Payment: sandbox subscribe and failed renewal (with Mohith's fixtures).

## Acceptance criteria
- [ ] Suites run in CI on merge to main; flaky tests fixed, not skipped.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-27, BKZ-32 and BKZ-33** merged: the flows you test must exist.
> - Mohith sets up the test folders and one working example test per tool (Playwright for admin, Maestro for mobile), and writes the detailed steps below.
> - **Payment scenarios (part 5)** need Mohith's sandbox payment fixtures.
> - **Running in CI (part 6) is Mohith's job.** Workflows are locked for you; he adds the CI job.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- this card
- `docs/PRODUCT.md` §1 (the business loop)
- the cards of the flows you're testing
- Mohith's example test files

Each part is one PR. Branch: `test/bkz-43-e2e-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Admin: login, and create a title in inventory | ⏸ Example Playwright test |
| 2 | Admin: CSV import, and approve a subscriber | — |
| 3 | Admin: allocate a batch, and inspect a return | — |
| 4 | Mobile (Maestro): sign-up through to a submitted bucket list; an agent delivering with proof | ⏸ Example Maestro flow |
| 5 | Payment: sandbox subscribe, and a failed renewal | ⏸ Mohith's payment fixtures |
| 6 | Suites run in CI on merge to `main` | ⏸ **Mohith adds the CI job** (you only make the tests reliable) |

If a test is flaky (sometimes passes, sometimes fails), fix it or ask for help. Never skip it.

> **Detailed steps come later.** Mohith adds numbered steps once the example tests exist. Until then, don't start coding.
