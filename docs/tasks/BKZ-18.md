# BKZ-18 — Customer onboarding screens

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 2 |
| Estimate | 2–3 days (pre-agent sizing) |
| Waits for | 09 contract, 17 |
| Branch | `feat/bkz-18-onboarding` |
| Labels | `owner:jaishree`, `area:mobile` |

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
