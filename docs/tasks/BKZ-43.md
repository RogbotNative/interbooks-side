# BKZ-43 — E2E tests: Playwright (admin), Maestro (mobile), payment scenarios

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 4–6 |
| Estimate | 3–4 days (pre-agent sizing) |
| Waits for | 27, 32, 33 |
| Branch | `test/bkz-43-e2e` |
| Labels | `owner:jaishree`, `area:docs` |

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
