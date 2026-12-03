# BKZ-18 — Customer onboarding screens

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 2 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 09 contract, 17 |
| Branch | `feat/bkz-18-onboarding` |
| Labels | `owner:collaborator`, `area:mobile` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/PRODUCT.md §5

## Paths you may change
- `apps/mobile/app/(customer)/onboarding/**`
- `apps/mobile/src/features/onboarding/**`

## Scope
- Profile, delivery address (PIN code validation), consent to terms/privacy/damage policy, pending-approval screen.

## Acceptance criteria
- [ ] Shared Zod validation with negative tests.
- [ ] Pending screen reflects approval status from the API.
- [ ] Text scales; tap targets ≥ 44 pt.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith before you start:**
> - **BKZ-09 contract** merged: the profile, address, consent and approval-status schemas, hooks and mocks exist.
> - **BKZ-17** merged: the mobile shell with the `(customer)` route group, and a data-test setup you can copy.
> - Mohith has written the detailed steps below.
>
> Not sure whether something is done? Look at its GitHub issue (it closes when the work is merged), or ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14):
- `AGENTS.md` §5
- `docs/roles/JAISHREE.md` (screen checklist)
- this card
- `docs/PRODUCT.md` §1 (step 1), §4.4 and §5 (onboarding)
- the contract and hook files the steps name
- the "copy from" files: `apps/mobile/app/index.tsx` and `apps/mobile/__tests__/index.test.tsx`, until the steps name better ones

Each part is one PR. Branch: `feat/bkz-18-onboarding-p<number>`.

| Part | What you build | Extra wait for Mohith |
|---|---|---|
| 1 | Profile screen (name and contact), validated with the shared schema | — |
| 2 | Delivery address screen with PIN code validation (negative tests: 5 digits, letters) | — |
| 3 | Consent screen (terms, privacy, damage policy) | ⏸ The policy texts from the client, passed on by Mohith |
| 4 | Pending-approval screen showing the status from the API | — |

> **Detailed steps come later.** Mohith adds numbered steps under each part once the contract and BKZ-17 are merged. Until then, don't start coding.
