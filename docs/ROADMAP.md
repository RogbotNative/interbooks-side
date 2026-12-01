# InterBooks Café — 6-Week Roadmap (agent summary)

The full plan is the "Bookz — Action Plan & Implementation Roadmap" doc (written under the old name). This is the version agents need.

## 1. Weeks and gates

| Week | Phase | Mohith | Jaishree | Gate at end of week |
|---|---|---|---|---|
| 1 | Discover and design | BKZ-01, 02, 04, 05, 07, 08, **09 (all contracts + mocks)**, **49 (UI kit foundation, early in the week so BKZ-06 can start)** | BKZ-03, 06 | **M0:** screens approved, decisions closed, contracts and mocks merged, staging live, scope frozen |
| 2 | Foundations | BKZ-10, 11, 12, 13, 14, 17, 19, 50, 52, 53 | BKZ-15, 18 | **M1:** login/OTP, roles, catalogue + inventory, onboarding on staging |
| 3 | Core flows | BKZ-20, 22, 24, 26, 29 | BKZ-16, 21, 28 | **M2:** sandbox payment → bucket → allocate → assign → inspect through the API |
| 4 | Complete apps | BKZ-23, 25, 27, 30, 31, 32, 40 | BKZ-39, 43 (harness) | — |
| 5 | Complete apps | BKZ-33, 34, 36, 37, 41, 51 | BKZ-35, 38, 42, 43 | **M3:** both personas complete; TestFlight + preview APK |
| 6 | Test and launch | BKZ-44, 45, 48 | BKZ-43, 46, 47 | **M4:** live payments, production, APK on website, iOS submitted |

## 2. Client inputs (due by end of week)

Week 1: decision-maker, open decisions answered, Apple/Google developer accounts, cloud account, SMS provider + DLT started · Week 2: **payment gateway KYC**, **catalogue CSV with images** · Week 3: privacy policy, terms, damage policy text · Week 5: website access, UAT testers · Week 6: UAT feedback within 3 working days.

## 3. Pace check

Mohith's cumulative closed estimate-days: 13.75 / 29.5 / 44.5 / 59.5 / 69 / 75.25 by end of weeks 1–6. (Set before BKZ-49–51 moved about 2.5–4 estimate-days to Mohith and BKZ-52 and 53 added 0.75; re-baseline.)

**Jaishree's work depends on Mohith's.** Each of her cards has a "⏸ Wait for Mohith" box; the full list is in `docs/roles/JAISHREE.md`. Merge the contracts and pieces she waits for early, and add the numbered steps to her card the same day.

## 4. Fallback if week 2 misses the pace

1. Move only **simple screen parts** to Jaishree (for example a read-only list or detail screen from BKZ-19 or BKZ-33), and only after Mohith has written step-by-step parts for them. Never move allocation, payment, delivery-proof, offline-queue or bucket-ordering logic: she works without Claude Code and on basic building tasks.
2. With the client's agreement, move the ad banner (BKZ-36) and CSV exports into the warranty period.
3. Chase late client inputs; the requirements document makes those delays day-for-day.
