---
description: Start an InterBooks Café task from its card (branch, read, plan)
argument-hint: BKZ-xx
---

Start task **$ARGUMENTS**.

1. Confirm who you are working for (from `CLAUDE.local.md`). Read `docs/tasks/$ARGUMENTS.md`.
2. If the card's **Owner** is not that person, STOP and say: "This task belongs to <owner>."
3. Check every item in **Waits for**. For each one, say whether it is merged on `main`. For Jaishree: if an API isn't merged yet, confirm the contract exists in `packages/schemas` and the mock exists in `packages/api-client/mocks`. If the contract is missing, STOP and say Mohith must merge it first.
4. Run `git switch main && git pull --ff-only origin main`, then create the branch named on the card.
5. Read the files and docs the card lists under **Read first**.
6. Enter plan mode and present:
   - what you will build, in plain language
   - every file you will create or change
   - the tests you will add, including negative cases
   - questions or unresolved decisions (DECISION-xx)
7. Wait for approval. Do not write code until the human says go.
