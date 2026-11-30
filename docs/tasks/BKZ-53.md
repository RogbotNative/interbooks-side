# BKZ-53 — Cut CI minutes: skip docs-only and draft runs

| Field | Value |
|---|---|
| Owner | **Mohith** |
| Reviewer | Agent review (/review-pr) |
| Week | 2 |
| Estimate | 0.25 day |
| Waits for | — |
| Branch | `ci/bkz-53-save-actions-minutes` |
| Labels | `owner:mohith`, `area:release` |

Asked for by Mohith on 2026-11-30: the repo is private on GitHub Free, every CI run is billed, and much of the month's Actions minutes is already used.

## Read first
- `.github/workflows/ci.yml`
- `.prettierignore` (what CI's format check skips)

## Paths you may change
- `.github/workflows/ci.yml` (AGENTS.md rule 11: this card allows it)
- this card and its row in `docs/tasks/README.md`
- the sentences about when CI runs in `docs/guides/beginner-handbook.md` §10–11, `docs/roles/MOHITH.md` (review step 4) and `docs/WORKFLOW.md` (review table)
- the task counts this card changes:
  - `AGENTS.md`, `README.md` and `docs/roles/MOHITH.md`: 39 tasks, 53 cards
  - `docs/ROADMAP.md`: week 2 and the re-baseline note
  - BKZ-03's issue count: `docs/tasks/BKZ-03.md`, its README row and its `docs/roles/JAISHREE.md` row

## Scope
- Don't run CI when a PR or a merge to main changes only Markdown, `docs/` or `.claude/`. Nothing CI checks reads them.
- Don't run CI on draft PRs. A draft's first run happens when it's marked ready for review.
- Cap a hung run at 10 minutes instead of 15.
- Keep everything else: the full check on code merges to main (Mohith's choice; it catches two PRs that break main together), `--affected` on PRs, and the contract-drift step.

## Acceptance criteria
- [ ] A PR that changes only docs, and its merge to main, start no CI run.
- [ ] A draft PR starts no CI run until it's marked ready for review. Then it runs.
- [ ] A PR or merge that touches code still runs the full check as before. So does any change to `ci.yml`.
- [ ] The handbook tells Jaishree that CI skips drafts, so she runs the §9 checks before marking a PR ready.
- [ ] `pnpm format:check` passes; PR template complete, including the AI-assistance block

## Out of scope
- Making the job itself faster: billing rounds each job up to whole minutes, so it saves almost nothing.
- New CI jobs (e2e arrives with BKZ-43).
