# BKZ-05 — Environments: local, staging, production (India region), storage, CDN, secrets

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 1 |
| Estimate | 1–2 days (pre-agent sizing) |
| Waits for | 04 |
| Branch | `ci/bkz-05-environments` |
| Labels | `owner:collaborator`, `area:release` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

## Read first
- docs/ARCHITECTURE.md §9

## Paths you may change
- `infra/**`
- `.github/workflows/**`
- `docs/setup/**`

## Scope
- Staging and production in an India region: managed Postgres, API hosting, object storage (public + private buckets) + CDN.
- Secrets in the provider's secret manager; deploy-on-merge to staging.
- Sentry projects for api, admin, mobile.

## Acceptance criteria
- [ ] Staging URL serves the API health check.
- [ ] No secret in the repo.
- [ ] Daily DB backups enabled on staging and production.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
