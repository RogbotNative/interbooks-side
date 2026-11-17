# BKZ-39 — Customer account screens

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 4 |
| Estimate | 1.5–2 days (pre-agent sizing) |
| Waits for | 17, 20 |
| Branch | `feat/bkz-39-account-ui` |
| Labels | `owner:jaishree`, `area:mobile` |

## Read first
- docs/PRODUCT.md §5

## Paths you may change
- `apps/mobile/app/(customer)/(tabs)/account/**`
- `apps/mobile/src/features/account/**`

## Scope
- Profile, address edit (blocked when a visit is scheduled), payment/subscription status, support contacts, terms and privacy links, logout, deletion request with confirmation.

## Acceptance criteria
- [ ] Deletion request shows its status; cannot be submitted twice.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
