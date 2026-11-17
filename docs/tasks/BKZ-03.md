# BKZ-03 — Issue and PR templates, labels, board views, all 48 issues

| Field | Value |
|---|---|
| Owner | **Jaishree** |
| Reviewer | Mohith |
| Week | 1 |
| Estimate | 0.5–1 days (pre-agent sizing) |
| Waits for | 02 |
| Branch | `chore/bkz-03-templates` |
| Labels | `owner:jaishree`, `area:docs` |

## Read first
- docs/WORKFLOW.md
- docs/tasks/README.md

## Paths you may change
- `.github/ISSUE_TEMPLATE/**`
- `.github/pull_request_template.md`
- `scripts/setup-github.sh`

## Scope
- Run scripts/setup-github.sh (labels, milestones, issues from docs/tasks).
- Create board views: Board by Status, Table grouped by Owner, Roadmap by milestone.
- Assign each issue to its owner and milestone.

## Acceptance criteria
- [ ] 48 issues exist, titled 'BKZ-xx — <name>', labelled owner:* and area:*.
- [ ] Each issue is in the right milestone.
- [ ] Three board views saved.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.
