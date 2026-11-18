# BKZ-08 — High-fidelity screens for admin, Customer and Delivery

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 1 |
| Estimate | 3–5 days (pre-agent sizing) |
| Waits for | 49 (tokens), 07 |
| Branch | `docs/bkz-08-screens` |
| Labels | `owner:mohith`, `area:docs` |

## Read first
- docs/PRODUCT.md §5–6
- packages/ui

## Paths you may change
- `docs/screens/**`
- `apps/admin/src/prototype/**`
- `apps/mobile/app/(prototype)/**`

## Scope
- Coded prototypes (or Figma) of every screen in PRODUCT.md §5 using the UI kit.
- Each screen notes its states: loading, empty, error, no permission.

## Acceptance criteria
- [ ] Client approves within 2 working days (gate M0).
- [ ] Every Jaishree screen task has its approved screen linked from its card.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
