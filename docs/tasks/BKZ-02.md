# BKZ-02 — GitHub repo, ruleset on main, CODEOWNERS, project board

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) + Mohith next-day re-read where noted |
| Week | 1 |
| Estimate | 0.5–1 days (pre-agent sizing) |
| Waits for | — |
| Branch | `chore/bkz-02-github-setup` |
| Labels | `owner:mohith`, `area:release` |

## Read first
- docs/WORKFLOW.md

## Paths you may change
- `.github/CODEOWNERS`
- `.github/pull_request_template.md`

## Scope
- Private repo in the org; Jaishree invited with Write.
- Ruleset on main: PR + 1 approval + code-owner review, required checks, linear history, squash only, no force-push, auto-delete branches, bypass = Mohith only.
- Project board (Projects v2) with Status, Owner, Week, Estimate, Actual fields; milestones M0–M4.

## Acceptance criteria
- [ ] Direct push to main is rejected for Jaishree.
- [ ] A PR without Mohith's approval cannot merge.
- [ ] Board and milestones exist.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
