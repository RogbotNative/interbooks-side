# BKZ-03 — Issue and PR templates, labels, board views, all 53 issues

| Field | Value |
|---|---|
| Owner | **Collaborator** |
| Reviewer | Agent review (/review-pr) + Mohith; next-day re-read for payments, allocation and auth |
| Week | 1 |
| Estimate | 0.5–1 days (pre-agent sizing) |
| Waits for | 02 |
| Branch | `chore/bkz-03-templates` |
| Labels | `owner:collaborator`, `area:docs` |

> **Owner from 2026-12-03: the collaborator** (project handover; see `AGENTS.md` §10–§11). Any "For Jaishree" section below is kept as a step-by-step guide.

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
- [ ] 53 issues exist, titled 'BKZ-xx — <name>', labelled owner:* and area:*.
- [ ] Each issue is in the right milestone.
- [ ] Three board views saved.
- [ ] Tests added, including negative cases; `pnpm typecheck && pnpm lint && pnpm test` pass
- [ ] PR template complete, including the AI-assistance block

## Out of scope
- Anything not listed above. Note it under Follow-ups in the PR.
- Backend, schema, contracts and CI. If the contract is missing a field, add `TODO(CONTRACT)` and ask Mohith.

## For Jaishree: parts and steps

> **⏸ Wait for Mohith:**
> - **Before part 1:** your GitHub account needs **Write** access to the repo. You have it if you can push a branch; if a push or the script fails with a permission error, ask Mohith.
> - **Part 2:** if GitHub won't let you create a project in the organisation, Mohith creates "Bookz delivery" and adds you.
>
> Not sure whether something is done? Ask Mohith. While you wait, see handbook §5, "When you have to wait for Mohith".

**Give your AI assistant** (handbook §14): this card, `docs/WORKFLOW.md`, `docs/tasks/README.md`, `scripts/setup-github.sh`.

This task changes GitHub settings, not code. You only open a PR if you change a template.

### Part 1 — Labels, milestones and issues
1. Open **Git Bash** (installed with Git for Windows). The script doesn't run in PowerShell. Then `cd /c/dev/bookz`.
2. Run `gh auth status`. It must say you're logged in. If not, run `gh auth login`.
3. Run `git switch main` and then `git pull`.
4. Read `scripts/setup-github.sh` from top to bottom. It creates the labels, the five milestones (M0–M4) and one issue per card, and skips issues that already exist.
5. Run `bash scripts/setup-github.sh`. You should see one `created: BKZ-…` line per card, then `Done.`
6. On GitHub, check three pages:
   - **Issues:** 53 issues.
   - **Issues → Labels:** `owner:*`, `area:*`, `blocked:client`, `ai-assisted`.
   - **Issues → Milestones:** M0–M4.
7. If you see "permission denied" or "Resource not accessible", stop and ask Mohith. Your account may need more access.

**Done when:** 53 issues exist, each with an `owner:*` label, an `area:*` label and a milestone.

### Part 2 — Project board and views (GitHub website)
1. Open the repo, then **Projects → Link a project → New project → Board**, and name it "Bookz delivery". If you can't create one, ask Mohith to create it and give you access.
2. In the project settings, add these fields:
   - **Status:** Todo, In progress, In review, Done
   - **Owner:** single select, Mohith or Jaishree
   - **Week:** number
   - **Estimate:** number
   - **Actual:** number
3. Add every issue: use **+ Add item**, search `repo:Solutioniize/Bookz-Online is:issue`, select all, and add.
4. Create three views and save each:
   - **Board** by Status
   - **Table** grouped by Owner
   - **Roadmap** using Milestone
5. Assign the issues:
   - Filter the Issues list by `label:owner:jaishree`, select all, and use **Assign** to give them to yourself.
   - Do the same for `label:owner:mohith`, assigning them to Mohith.

**Done when:** the three views are saved and every issue has an assignee.

### Part 3 — Templates (only if needed)
`.github/ISSUE_TEMPLATE/task.md` and `.github/pull_request_template.md` already exist. Change them only if Mohith asks; that change is your PR. If nothing in the repo changed, write a short report in the BKZ-03 issue and ask Mohith to close it.
