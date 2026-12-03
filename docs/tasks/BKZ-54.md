# BKZ-54 — Admin mock mode answers as the signed-in role

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) |
| Week | 2 |
| Estimate | 0.25 day |
| Waits for | 09 (stacked on its part-1 PR until it merges), 52 |
| Branch | `feat/bkz-54-mock-role` |
| Labels | `owner:mohith`, `area:admin` |

Asked for by Mohith on 2026-11-30, after the BKZ-09 review found that mock mode always answered as Super Admin.

## Read first
- docs/PRODUCT.md §2 (Staff never sees revenue or payments)
- `packages/api-client/mocks/demo/respond.ts` (how the demo picks a role)
- `apps/admin/src/mocks/` (BKZ-52)

## Paths you may change
- `apps/admin/src/mocks/**` and `apps/admin/src/main.tsx`
- `packages/api-client/mocks/index.ts`, `packages/api-client/mocks/demo/{index,respond}.ts` and the api-client demo tests
- this card and its row in `docs/tasks/README.md`

## Scope
- In mock mode only, the demo mocks answer as whoever is signed in, so a demo Staff sign-in gets Staff-scoped data:
  - no revenue
  - 403 on payments
  - no payment amounts in the audit log
- The sign-in adapter is wrapped only in mock mode. Production builds stay free of MSW, the mocks and faker.

## Acceptance criteria
- [ ] Signed in as `staff@bookz.test` in `pnpm --filter admin dev:mock`: the dashboard's `revenueThisMonthPaise` is null, and `/v1/admin/payments` answers 403.
- [ ] Signed in as `admin@bookz.test`: revenue is back.
- [ ] Outside mock mode and in production builds, nothing changes.
- [ ] Tests added, including negative cases:
  - non-admin roles count as nobody
  - a failed sign-in keeps the role
  - sign-out clears it, even when signing out fails
- [ ] `pnpm typecheck && pnpm lint && pnpm test && pnpm format:check` pass.
- [ ] PR template complete, including the AI-assistance block.

## Out of scope
- Real sign-in and tokens (BKZ-10).
- Any change to the production API client.
