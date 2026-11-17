# BKZ-01 — Close open decisions with the client

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 1 |
| Estimate | 0.5–1 days (pre-agent sizing) |
| Waits for | — |
| Branch | `docs/bkz-01-decisions` |
| Labels | `owner:mohith`, `area:docs` |

## Read first
- docs/DECISIONS.md
- docs/PRODUCT.md

## Paths you may change
- `docs/DECISIONS.md`

## Scope
- Walk the client through DECISION-01 to DECISION-13 and record each answer with date and approver.
- Confirm plan prices (DECISION-10) and the deposit rule (DECISION-07) before payments design.

## Acceptance criteria
- [ ] Every DECISION row is Decided or explicitly Pending with an owner and due date.
- [ ] Change history updated.
- [ ] Any decision that changes scope is raised as a change request.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
