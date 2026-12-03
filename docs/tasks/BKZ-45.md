# BKZ-45 — Device testing, UAT support and fixes (Mohith's share)

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 6 |
| Estimate | 2–4 days (pre-agent sizing) |
| Waits for | 44 |
| Branch | `fix/bkz-45-uat-mohith` |
| Labels | `owner:collaborator`, `area:release` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- UAT defect list

## Paths you may change
- `(as defects require)`

## Scope
- Triage UAT defects by severity; fix Critical/High; coordinate client sign-off.

## Acceptance criteria
- [ ] No open Critical/High at M4.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
