#!/usr/bin/env bash
# Creates labels, milestones and one issue per task card.
# Needs: GitHub CLI (gh) logged in, run from the repo root.  Usage: bash scripts/setup-github.sh
set -euo pipefail

label() { gh label create "$1" --color "$2" --description "$3" --force >/dev/null; }
label "owner:mohith"   "1f2937" "Task owned by Mohith"
label "owner:jaishree" "6b7280" "Task owned by Jaishree"
for a in api admin mobile ui release docs; do label "area:$a" "d1d5db" "Area: $a"; done
label "blocked:client" "b45309" "Waiting on a client input or decision"
label "ai-assisted"    "9ca3af" "Built with Claude Code"

repo=$(gh repo view --json nameWithOwner -q .nameWithOwner)
milestone() { gh api "repos/$repo/milestones" -f title="$1" -f description="$2" >/dev/null 2>&1 || true; }
milestone "M0 — Week 1: design and contracts" "Screens approved, decisions closed, contracts + mocks merged, staging live"
milestone "M1 — Week 2: foundations"          "Auth, roles, catalogue, inventory, onboarding on staging"
milestone "M2 — Week 3: core flows"           "Sandbox payment → bucket → allocate → assign → inspect"
milestone "M3 — Week 5: apps complete"        "Both personas complete; TestFlight + preview APK"
milestone "M4 — Week 6: launch"               "Live payments, production, APK on website, iOS submitted"

ms_for_week() {
  case "$1" in
    1) echo "M0 — Week 1: design and contracts";;
    2) echo "M1 — Week 2: foundations";;
    3) echo "M2 — Week 3: core flows";;
    4|5|4–6) echo "M3 — Week 5: apps complete";;
    *) echo "M4 — Week 6: launch";;
  esac
}

for card in docs/tasks/BKZ-*.md; do
  title=$(head -1 "$card" | sed 's/^# //')
  owner=$(grep -m1 '^| Owner' "$card" | sed -E 's/.*\*\*(.*)\*\*.*/\1/' | tr 'A-Z' 'a-z')
  week=$(grep -m1 '^| Week' "$card" | sed -E 's/^\| Week \| (.*) \|$/\1/')
  area=$(grep -m1 '^| Labels' "$card" | sed -E 's/.*area:([a-z]+).*/\1/')
  if gh issue list --search "\"$title\" in:title" --json number -q '.[0].number' | grep -q .; then
    echo "exists: $title"; continue
  fi
  gh issue create --title "$title" --body-file "$card" \
    --label "owner:$owner" --label "area:$area" \
    --milestone "$(ms_for_week "$week")" >/dev/null
  echo "created: $title"
done
echo "Done. Assign issues to people in the GitHub UI or with: gh issue edit <n> --add-assignee <user>"
