# BKZ-09 — Data model, Prisma schema, seed, and every API contract with mocks

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 1 |
| Estimate | 2.5–4 days (pre-agent sizing) |
| Waits for | 04, 07 |
| Branch | `feat/bkz-09-contracts` |
| Labels | `owner:mohith`, `area:api` |

## Read first
- docs/ARCHITECTURE.md §2, §3, §7
- docs/PRODUCT.md §3–4

## Paths you may change
- `prisma/**`
- `packages/schemas/**`
- `packages/api-client/**`
- `apps/api/src/**/*.contract.ts`

## Scope
- Prisma schema for all core tables, enums for every state machine, partial unique indexes (one open batch per subscriber; one replenishment per billing period).
- Zod schemas for every request/response in every module.
- OpenAPI document, generated client hooks, MSW mock handlers with realistic seed-like data.
- Seed script: 50 titles, 200 copies, users for every role.

## Acceptance criteria
- [ ] pnpm gen:client produces the client and mocks with no manual edits.
- [ ] Every screen task for Jaishree can run fully on mocks.
- [ ] Migration applies cleanly on an empty DB.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
