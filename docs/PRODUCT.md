# InterBooks Café — Product Rules

Source documents: *Book Subscription System Architecture*, *Book Subscription Technical Requirements and Stack*, *Bookz Website-Based App Distribution*. This file is the agent-readable summary. Where a rule here is marked **DECISION-xx**, check `docs/DECISIONS.md` for its current status.

## 1. Core business loop

1. A subscriber signs up (mobile OTP or email) and waits for admin approval.
2. Once approved, the subscriber chooses a plan and pays the first month (plus a deposit, if the plan has one). Billing then auto-renews monthly.
3. The subscriber builds a bucket list of **6–10 titles** in priority order and submits it.
4. Staff allocate specific copies (copies become *Reserved*), create a batch and assign a delivery task to an agent.
5. The agent delivers and records proof: a photo and the receiver's name. Copies become *Out with subscriber*.
6. The subscriber requests a replenishment and picks a pickup slot. The agent collects the old batch and delivers the next one in the same visit (a swap).
7. Staff inspect every returned copy: **good** → Available, **damaged** → Damaged, **missing** → Retired.

## 2. Actors and roles

| Role (enum) | App | Can |
|---|---|---|
| `SUPER_ADMIN` | Admin web | Everything, including approvals, plans, payments view, staff accounts, settings, ads, announcements |
| `STAFF` | Admin web | Inventory, bucket lists and batches, returns, delivery assignment |
| `SUBSCRIBER` | Mobile — Customer persona | Own profile, subscription, catalogue, bucket list, batches, inbox, account |
| `AGENT` | Mobile — Delivery persona | Own assigned tasks, proof of delivery, pickup checklist, inbox |

Agents can't sign up; admins create them. Staff can't see revenue or payments.

## 3. Business rules

| ID | Rule |
|---|---|
| BR-01 | A plan defines books per batch, **N**, between 6 and 10. A batch never exceeds N copies. |
| BR-02 | A bucket list holds 6–10 titles. Allocation follows the subscriber's priority order and skips titles with no Available copy. |
| BR-03 | A subscriber has at most **one open batch**: one not yet returned and inspected. |
| BR-04 | The bucket list locks on submit and stays locked until the batch is dispatched. Titles delivered in that batch then leave the list; the rest carry over. |
| BR-05 | At most **one replenishment per billing month**, full-batch swap only (DECISION-06). |
| BR-06 | Only an approved subscriber with an **Active** subscription can submit a bucket list or request a replenishment. |
| BR-07 | Cancellation takes effect at the end of the current cycle. Books out must come back on a final pickup (DECISION-05). |
| BR-08 | A copy belongs to at most one open batch. Copy status is the source of truth for availability. |
| BR-09 | Card data never touches InterBooks Café systems. |
| BR-10 | Money is stored and moved as integer **paise**. |
| BR-11 | Notifications are in-app only; the inbox refreshes on app open, on returning to the foreground, and every 60 s while open. |
| BR-12 | An app below the minimum supported version shows only the update screen (website distribution). |

## 4. State machines (enforced server-side)

### 4.1 Book copy

```
AVAILABLE ──allocate──▶ RESERVED ──deliver──▶ OUT_WITH_SUBSCRIBER ──collect──▶ IN_INSPECTION
    ▲                      │                                                   │
    │◀──batch cancelled────┘                     good ◀────────────────────────┤
    │                                            damaged ──▶ DAMAGED ──write-off──▶ RETIRED
    │◀────────────── repaired (manual, with note) ◀─ DAMAGED                       ▲
    └── manual retire (with note) ─────────────────────────────────────────────────┘
                                                 missing ──────────────────────▶ RETIRED
```

### 4.2 Batch (customer timeline in caps)

| From | To | Trigger |
|---|---|---|
| — | CONFIRMED | Staff confirms allocation; copies → RESERVED |
| CONFIRMED | DISPATCHED | Delivery/swap task assigned and started |
| DISPATCHED | DELIVERED | Agent records proof; copies → OUT_WITH_SUBSCRIBER |
| DISPATCHED | CONFIRMED | Delivery failed; awaits rescheduling |
| DELIVERED | PICKUP_SCHEDULED | Replenishment slot chosen, or final pickup created |
| PICKUP_SCHEDULED | RETURNED | Agent completes pickup checklist; copies → IN_INSPECTION |
| RETURNED | CLOSED | Every copy inspected |
| CONFIRMED | CANCELLED | Staff cancels before dispatch; copies → AVAILABLE |

### 4.3 Subscription

`CREATED → ACTIVE` (first charge webhook) · `CREATED → EXPIRED` (unpaid after 24 h) · `ACTIVE → PAST_DUE` (payment failed) · `PAST_DUE → ACTIVE` (retry succeeds) · `PAST_DUE → HALTED` (retries exhausted) · `ACTIVE → CANCEL_SCHEDULED` · `CANCEL_SCHEDULED → ACTIVE` (undo) · `CANCEL_SCHEDULED | HALTED → CANCELLED`.

### 4.4 Subscriber account

`PENDING_APPROVAL → APPROVED | REJECTED` · `APPROVED ⇄ SUSPENDED` · `any → DELETION_REQUESTED → DELETED` (personal data anonymised, payment records kept).

### 4.5 Bucket list

`EDITABLE → SUBMITTED (locked) → EDITABLE` (after dispatch) or `→ RETURNED_TO_SUBSCRIBER` (staff note; unlocks).

### 4.6 Delivery task

Types: `DELIVERY`, `PICKUP`, `SWAP` (pickup then delivery, recorded separately). Status: `ASSIGNED → COMPLETED` or `ASSIGNED → FAILED → ASSIGNED` (rescheduled). Staff can cancel a task that hasn't started.

## 5. Screens (summary)

**Admin:** login · dashboard · inventory (titles, copies, categories, tags) · CSV import · subscribers (approve, suspend, assign plan) · plans · submitted bucket lists and allocation · batches · replenishment queue · return inspection · delivery agents and assignment board · payments view with a "refund in gateway" link · announcements · ad banner · settings (support contacts, pickup slots, failure reasons) · audit log · CSV exports.

**Customer (4 tabs + bell):** Home (ad slot, categories, new arrivals) · Bucket list · My books (current batch, replenishment, pickup slot, tracking timeline) · Account (profile, address, subscription and billing, support, logout, deletion request). Onboarding: OTP/email sign-up → profile → address → consent → pending approval. Plan picker and checkout.

**Delivery:** login · Today (grouped by slot) · task detail (address, map hand-off, call) · pickup checklist · proof of delivery (camera photo, receiver name) · mark failed with reason · inbox · offline sync badge.

## 6. UI principles

The look is the **"Designer's cut"** from the design canvas (**DECISION-16**). The canvas shows how screens should look; what they do follows this document. Admin and Delivery screens use the same visual language.

**Type:** Literata (serif) for headings and display text; Hanken Grotesk for UI and body text. A small type scale, defined as tokens in BKZ-49.

**Core palette.** The full token set (status tones, spacing, radii, sizes) lives in `packages/ui`, see `packages/ui/README.md`.

| Role | Colour |
|---|---|
| Forest (primary) | `#1f3d33` |
| Ink (main text) | `#1c1a17` |
| Stone (page background) | `#f6f1e8` |
| Cream (cards, sheets, inputs) | `#fffdf9` |
| Muted text | `#665f55` |
| Sand (borders, dividers) | `#e5dccd` |
| Light green (success fill) | `#e2eae3` |
| Amber (accent) | `#e9a23b` |

**Contrast** (all text pairs must reach 4.5:1; `packages/ui` tests every allowed pair):

| Pair | Ratio |
|---|---|
| Ink on cream | 17.1 |
| Ink on stone | 15.4 |
| Forest on cream, and cream on forest | 11.7 |
| Muted on cream | 6.2 |
| Muted on stone | 5.6 |
| Ink on amber | 8.0 |

**Amber is never used for text on cream or stone** (only about 2:1). Use it for fills and badges with ink text on top.

**Also:** no gradients; book covers carry the colour; generous white space; tap targets at least 44 pt. The Customer app has at most four bottom tabs (§5), with the bell in the header.

## 7. Out of scope

Push, SMS, email or WhatsApp messages (except auth OTP and password reset); ad networks; coupons, referrals and loyalty; live GPS and route optimisation; native desktop apps; multiple languages or currencies; content creation; outright book sales (DECISION-08).
