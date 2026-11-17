# BKZ-04 — Monorepo scaffold (mobile, admin, api, shared packages) and CI

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 1 |
| Estimate | 1.5–2.5 days (pre-agent sizing) |
| Waits for | 01, 02 |
| Branch | `chore/bkz-04-monorepo` |
| Labels | `owner:mohith`, `area:release` |

## Read first
- docs/ARCHITECTURE.md

## Paths you may change
- `package.json`
- `pnpm-workspace.yaml`
- `turbo.json`
- `apps/**`
- `packages/**`
- `.github/workflows/**`
- `.gitignore`
- `.env.example`

## Scope
- pnpm + Turborepo workspace with apps/api (NestJS), apps/admin (Vite React TS), apps/mobile (Expo Router TS), packages/schemas, api-client, ui, config.
- Root scripts from AGENTS.md §7 working.
- CI: install, typecheck, lint, test, build on every PR (affected only, cached).
- docker-compose for local Postgres; .env.example with variable names only.

## Acceptance criteria
- [ ] Fresh clone → pnpm install → pnpm dev runs all three apps.
- [ ] CI goes green on an empty PR in under 10 minutes.
- [ ] CLAUDE.local.md and .claude/settings.local.json are gitignored.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
