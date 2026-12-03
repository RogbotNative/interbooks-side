# InterBooks Café — Git, PR and Review Workflow

## Start a task

```bash
git switch main && git pull --ff-only origin main
git switch -c feat/bkz-15-admin-inventory      # exact name from the task card
git switch -c feat/bkz-15-admin-inventory-p1   # Jaishree: one branch per part of her card
```

Or, in Claude Code: `/start-task BKZ-15`. Jaishree, without Claude Code: follow `docs/guides/beginner-handbook.md` §5 and her card's "For Jaishree: parts and steps", including its "⏸ Wait for Mohith" box.

## While working

- Commit after each coherent step: `feat(inventory): add title list with filters`.
- Bring in `main` daily: `git fetch origin && git merge origin/main`, then run the tests.
- Never commit `.env`, secrets, dumps or `node_modules`.

## Open the PR

```bash
pnpm typecheck && pnpm lint && pnpm test
git push -u origin feat/bkz-15-admin-inventory
gh pr create --draft --fill --label owner:jaishree,area:admin,ai-assisted
```

Or `/pr-ready`. Jaishree opens a **draft PR on day 1** with her plan in the description (handbook §10 shows how on the GitHub website), and ticks the AI box with the tool's name if an AI helped.

## Review

| Author | Reviewer | Rule |
|---|---|---|
| Jaishree | Mohith (required, CODEOWNERS) | Within 4 working hours, weeks 1–5 |
| Mohith | `/review-pr` agent review + next-day re-read for payments, allocation, auth | Merges by ruleset bypass after green CI (docs-only PRs have no CI run) |
| Mohith (UI) | Jaishree, non-blocking | For learning |

Reviewers check: does it do what the card says; is it inside scope; are permissions enforced server-side; are money values integer paise; do the tests prove the rule (including negative cases); is it readable in six months.

## Merge

Squash merge. The branch is deleted automatically. Then:

```bash
git switch main && git pull --ff-only origin main
git branch -d feat/bkz-15-admin-inventory
```

## Parallel sessions (Mohith)

```bash
git worktree add ../bkz-api   -b feat/bkz-22-payments       origin/main
git worktree add ../bkz-admin -b feat/bkz-27-allocation-ui  origin/main
# one `claude` session per folder; never two sessions changing prisma/ at once
git worktree remove ../bkz-api   # after merge
```
