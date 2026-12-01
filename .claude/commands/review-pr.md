---
description: Review an InterBooks Café pull request against its task card and the hard rules
argument-hint: <PR number>
---

Review PR **#$ARGUMENTS**.

1. `gh pr view $ARGUMENTS` and `gh pr diff $ARGUMENTS`. Find the task card from the branch name and read it.
2. Report under these headings. Mark each finding **Blocking** or **Suggestion**.
   - **Does it do what the card says?** Check each acceptance criterion: met, partly met or missing.
   - **Scope:** any file or change that isn't in the card.
   - **Hard rules (AGENTS.md §5):** server-side role checks, integer paise, webhook-only payment state, locked allocation, copy state machine, no local type redefinitions, no secrets, in-app-only notifications.
   - **Tests:** do they prove the rule, including negative cases? What is missing?
   - **UI (if any):** uses `packages/ui`; loading, empty, error and no-permission states; accessibility.
   - **Readability:** names, structure, anything that will confuse a maintainer in six months.
3. End with a verdict: **Approve**, **Approve with suggestions** or **Request changes**, plus the three most important fixes.

Do not post the review to GitHub unless the human asks you to.
