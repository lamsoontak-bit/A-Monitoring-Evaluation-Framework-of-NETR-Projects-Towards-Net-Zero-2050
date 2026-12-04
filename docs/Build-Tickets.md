# NETR Policy Outcomes Dashboard: Build Tickets

**Built from:** Architecture (top source document; current version v0.5). Each ticket cites the section it implements; acceptance criteria are taken from the architecture's own tables.
**Visual spec:** design canvas "NETR Dashboard Screens", artboards 1–6 plus the shared header.
**Rule:** if a ticket shows the architecture is wrong, update the architecture in the same PR (Architecture §19). Do not build from the superseded HTML prototype.

Sizes: S ≈ half a day, M ≈ 1–2 days, L ≈ 3+ days.

## Summary

| ID | Ticket | Arch § | Artboard | Depends on | Size |
|---|---|---|---|---|---|
| T01 | Scaffold repo and tooling | 3, 4, 5 | – | – | S |
| T02 | CI pipeline, PR template and hosting | 15, 16, 19 | – | T01 | M |
| T03 | Domain types and Zod schemas | 6.1–6.2 | – | T01 | M |
| T04 | Synthetic seed (7 JSON files) | 6.4, 16 | 3, 4, 5 | T03 | M |
| T05 | Seed loader and integrity tests | 5, 13 | – | T03, T04 | S |
| T06 | Rules R1–R4 and display formatting | 8 | – | T05 | M |
| T07 | Rule R5: emissions aggregation | 8 | 1 | T05 | S |
| T08 | Rules R6a–c: triggers, grouping, rule check | 8 | 5 | T05 | M |
| T09 | Rule R7: evidence state | 8, 11 | 3, 4 | T05 | S |
| T10 | Selectors (view-models per view) | 8, 9 | 1–5 | T06–T09 | M |
| T11 | App state and hash routing | 7 | – | T03 | M |
| T12 | Tokens, layout and core components | 9.4, 10, 12 | Header, 6 | T01 | M |
| T13 | Evidence, milestone, trend and breakdown components | 10, 12 | 1, 3, 4 | T12 | L |
| T14 | Portfolio Overview view | 9.1 | 1, 2, 6 | T10, T11, T13 | M |
| T15 | Project Performance view | 9.2 | 3, 4 | T10, T11, T13 | L |
| T16 | Policy Interventions view | 9.3 | 5 | T10, T11, T12 | M |
| T17 | End-to-end and accessibility tests | 13, 14 | – | T14–T16 | L |
| T18 | Responsive and contrast pass | 12 | 6 | T14–T16 | M |
| T19 | Docs, walkthrough and production release | 13, 15 | – | T02, T17, T18; D2, D6 | S |

**Order:** T01 → (T02, T03, T12 in parallel) → T04 → T05 → (T06–T09, T11, T13 in parallel) → T10 → (T14–T16) → (T17, T18) → T19.
**Coverage checkpoints (Arch §19):** after T10 ([Checkpoint 1: pass](checkpoints/checkpoint-1.md)), after T16 ([Checkpoint 2: pass](checkpoints/checkpoint-2.md)), before T19 ([Checkpoint 3: pass](checkpoints/checkpoint-3.md)).
**Progress (4 Dec 2026):** T01–T19 built, merged to `main` and deployed to the access-restricted production URL. Release candidate **`v1.0.0-rc1`** tagged and handed over for user testing. Still open: the walkthrough session with a representative user (D6; a fictional worked example is in `docs/walkthrough/`), and the branch rule on `main` (owner setting). After the session: record the notes, tick D6, turn findings into tickets, tag `v1.0.0`.

---

## Foundations

### T01 · Scaffold repo and tooling
**Implements:** §3, §4, §5 · **Size:** S · **Depends on:** none
**Scope:** React 18 + Vite + strict TypeScript; ESLint; CSS Modules; Vitest; folder layout exactly as §5; Inter and Space Grotesk self-hosted; `docs/` holds Architecture.md and this file.
**Acceptance:**
- [x] `tsc --noEmit`, lint and an empty Vitest run all pass
- [x] Lint fails if any file in `src/domain/` imports React or anything from `components/`, `views/` or `state/` (§5 dependency rule)
- [x] No runtime request to any external host, fonts included (§3)

### T02 · CI pipeline, PR template and hosting
**Implements:** §15, §16, §19 · **Size:** M · **Depends on:** T01
**Scope:** GitHub Actions pipeline in the §15 order; `main` protected; Vercel preview per PR; production deploy on merge; Dependabot; commit SHA stamped in the footer; PR template from §19.
**Acceptance:**
- [ ] Pipeline runs install → `tsc --noEmit` → lint → seed validation + unit → Playwright against preview → `vite build`, and blocks merge on failure
- [x] Each PR shows a preview URL
- [x] PR template asks: which section, did the architecture change, do §8 expected values and the §13 checklist still pass
- [x] Production URL access-restricted per **D2** (decided: Vercel Authentication, team members only)

## Data

### T03 · Domain types and Zod schemas
**Implements:** §6.1, §6.2 · **Size:** M · **Depends on:** T01
**Scope:** `types.ts` and `schemas.ts` for all 7 record types and every enum in §6.1, including `TriggerCode`, `OutcomeStatus.not_applicable`, `timeBasis`, `emissionsTreatment`, `hasProjectDetail`, `statusLabel`, and `provenance: 'synthetic'` on every record.
**Acceptance:**
- [x] Schemas mirror the types (a type test fails if they drift)
- [x] Nullable fields are exactly those §6.2 lists; `null` is accepted, a missing key (`undefined`) is not. Zero stays a valid number: the seed writes missing values as `null` (T04) and R3 handles a zero target (T06)
- [x] Period IDs must match `^\d{4}-Q[1-4]$`

### T04 · Synthetic seed (7 JSON files)
**Implements:** §6.4, §16 · **Size:** M · **Depends on:** T03 · **Artboards:** 3, 4, 5
**Scope:** `data/*.json` per §5. Values from §6.4 and the design canvas, **not** the prototype: milestone table, result types (EFF `estimated`), trend Q1–Q4, interventions INT-SOL and INT-GRID with the design's wording for actions and follow-up evidence.
**Acceptance:**
- [x] Every record has `provenance: "synthetic"`; no real government data (§1 data rule)
- [x] Q1–Q3 have `hasProjectDetail: false` and no snapshots, observations or interventions
- [x] GRID-M3 planned `2026-09-27`, completed `null`; Q4 `asOfDate` `2026-12-31`
- [x] GRID `emissionsTreatment: enabling_excluded` and no emissions observation; SOL depends on GRID

### T05 · Seed loader and integrity tests
**Implements:** §5, §13 · **Size:** S · **Depends on:** T03, T04
**Scope:** `loadSeed.ts`: import, validate with Zod, index by ID. Build fails on invalid seed.
**Acceptance:**
- [x] Every cross-reference resolves (projectId, periodId, primaryOutcomeMetricId, dependencyProjectIds, evidenceIds)
- [x] A broken fixture (bad enum, dangling ID) fails with a message naming the file and record
- [x] Interface allows swapping for a data adapter later (§17)

## Domain rules

### T06 · Rules R1–R4 and display formatting
**Implements:** §8 (R1–R4) · **Size:** M · **Depends on:** T05
**Scope:** `countOnSchedule`, `countOutcomeIssues`, `attainment`, `shortfall` in `calculations.ts`; rounding, units and state wording in `format.ts`.
**Acceptance:**
- [x] Q4: 3 of 4 on schedule; 2 of 4 issues (SOL below, GRID at risk, separate lists); SOL 64%; portfolio 82%; shortfall shows 0.18
- [x] Calculations keep full precision; only `format.ts` rounds
- [x] `attainment` returns `null` for target 0, null target, null value or `lower_is_better`
- [x] Negative shortfall reported as exceedance; null input gives null
- [x] R2 never reads schedule status (P1)

### T07 · Rule R5: emissions aggregation
**Implements:** §8 (R5) · **Size:** S · **Depends on:** T05 · **Artboard:** 1 (breakdown)
**Acceptance:**
- [x] Q4 = 0.32 + 0.30 + 0.20 = 0.82, GRID excluded and listed as excluded
- [x] Mixed unit or mixed `timeBasis` is refused, not summed
- [x] A missing contributor marks the result `partial`
- [x] Project total matches the Q4 portfolio trend point

### T08 · Rules R6a–c: triggers, grouping, rule check
**Implements:** §8 (R6a, R6b, R6c) · **Size:** M · **Depends on:** T05 · **Artboard:** 5
**Acceptance:**
- [x] R6a: 89.9% fires, exactly 90% does not, zero target does not; SOL fires at 64%
- [x] R6b: measured to the period `asOfDate`, not today; 91 days fires, exactly 90 does not; GRID fires at 95
- [x] Day counts are whole UTC calendar days
- [x] R6c: Q4 produces 2 groups matching INT-SOL and INT-GRID; `checkIntervention` confirms both; a mismatched seed gives a validation note
- [x] Nothing creates, edits or removes an intervention (P5)

### T09 · Rule R7: evidence state
**Implements:** §8 (R7), §11 · **Size:** S · **Depends on:** T05 · **Artboards:** 3, 4
**Acceptance:**
- [x] Returns `missing` / `stale` / `unvalidated` / `ok`
- [x] All Q4 evidence returns `unvalidated`
- [x] Missing or stale evidence produces a validation note, never a performance status

### T10 · Selectors (view-models per view)
**Implements:** §8, §9 · **Size:** M · **Depends on:** T06–T09 · **Artboards:** 1–5
**Acceptance:**
- [x] One selector per view returns everything that view displays; views compute nothing (§5)
- [x] Q1–Q3: trend point present; project metrics and intervention counts are `{ state: 'not_available', reason }`; no Q4 values leak
- [x] Q4 values match §6.4 and §14
- [x] **Checkpoint 1:** run the §19 coverage check for §6 and §8

## App

### T11 · App state and hash routing
**Implements:** §7 · **Size:** M · **Depends on:** T03
**Acceptance:**
- [x] Single `AppState` context + reducer as §7
- [x] Hash form `#<view>/<period>[/<id>]`, split on `/` only: `#overview/2026-Q4`, `#projects/2026-Q4/SOL`, `#interventions/2026-Q4/INT-SOL`
- [x] Missing or invalid hash goes to `#overview/2026-Q4` with history replace
- [x] Changing period clears selections that don't exist in the new period
- [x] Unit tests cover parse/serialise round trips and every invalid case

### T12 · Tokens, layout and core components
**Implements:** §9.4, §10, §12 · **Size:** M · **Depends on:** T01 · **Artboards:** Header, 6
**Scope:** `tokens.css` (light only, D4); app layout with skip link and footer (provenance, emissions method caveat, commit SHA); `PrototypeBanner`, `PeriodSelector`, `ScopeLabel`, `StatusBadge`, `KpiCard`, `ValueOrState`, `ViewNav`.
**Acceptance:**
- [x] Banner on every view, cannot be dismissed, text as §9.4
- [x] `StatusBadge` always shows icon shape + text + colour; red only for delayed/overdue
- [x] `ValueOrState` shows Not available / Not applicable / Unknown / Missing evidence with distinct wording and style
- [x] `PeriodSelector` announces changes via `aria-live`; native `<select>` below 600 px
- [x] `ViewNav`: header tabs on wide screens, bottom bar below 600 px

### T13 · Evidence, milestone, trend and breakdown components
**Implements:** §10, §12 · **Size:** L · **Depends on:** T12 · **Artboards:** 1, 3, 4
**Scope:** `EvidencePanel`, `MilestoneList`, `TrendChart` + `TrendTable`, `EmissionsBreakdown`.
**Acceptance:**
- [x] `TrendChart`: hand-built SVG (D3), estimate vs demo target, shortfall shaded, selected period marked, "do not add quarters" note, text summary, table via toggle or `<details>`
- [x] Chart is always unfiltered portfolio data
- [x] `MilestoneList` shows planned/completed, critical flag, days overdue against the snapshot date
- [x] `EvidencePanel` shows all eight evidence fields from §10
- [x] `EmissionsBreakdown` shows counted projects + gap and the enabling-exclusion note

## Views

### T14 · Portfolio Overview view
**Implements:** §9.1 · **Size:** M · **Depends on:** T10, T11, T13 · **Artboards:** 1, 2, 6
**Acceptance:**
- [x] Q4 KPIs: 3 of 4 · 2 of 4 (1 below, 1 at risk) · 0.82 of 1.00 MtCO₂e/yr (82%), 0.18 below, Estimated · 2 open
- [x] "Needs attention" lists SOL and GRID linking to their projects, then the summary-warning item
- [x] Emissions breakdown panel present
- [x] Q2 matches artboard 2: note, "Not available for this period" KPIs, 0.40 of 0.50 (80%), "Go to latest period" link

### T15 · Project Performance view
**Implements:** §9.2 · **Size:** L · **Depends on:** T10, T11, T13 · **Artboards:** 3, 4
**Acceptance:**
- [x] Table columns: Schedule, Physical output, Primary outcome, Evidence, Dependency, each with its own status
- [x] SOL detail: 100 MW on schedule alongside 64 of 100 GWh (64%) below target; grid constraint risk; depends on GRID (delayed, 95 days overdue); link to INT-SOL
- [x] GRID detail: milestone list with feeder connection 95 days overdue; emissions "Not applicable (enabling project)"; enables SOL; link to INT-GRID
- [x] Selecting a project updates the hash and moves focus to the detail heading

### T16 · Policy Interventions view
**Implements:** §9.3 · **Size:** M · **Depends on:** T10, T11, T12 · **Artboard:** 5
**Acceptance:**
- [x] Status counts: Open 2 · In review 0 · Closed 0
- [x] Each card: trigger in words + code, evidence with values, rule check, action, owner, decision authority, due 15 Jan 2027, "Open / proposed", follow-up evidence
- [x] Permanent human-review note; no control that creates, sends or approves anything
- [x] Each card links back to its project
- [x] **Checkpoint 2:** run the §19 coverage check for §9–§12

## Quality and release

### T17 · End-to-end and accessibility tests
**Implements:** §13, §14 · **Size:** L · **Depends on:** T14–T16
**Acceptance:**
- [x] `hero-demo.spec` follows §14 steps 1–5 exactly
- [x] `overview.q4.spec`, `period-switch.spec` (no Q4 project data in Q1–Q3), banner test
- [x] Keyboard-only run of the hero demo
- [x] axe-core: zero serious/critical issues on all three views
- [x] Every row of the §13 acceptance mapping has a passing test

### T18 · Responsive and contrast pass
**Implements:** §12 · **Size:** M · **Depends on:** T14–T16 · **Artboard:** 6
**Acceptance:**
- [x] Usable at 360 px; tables stack into cards below 600 px; no horizontal page scroll
- [x] Touch targets ≥ 44 px; visible focus ring everywhere
- [x] Contrast passes WCAG 2.2 AA

### T19 · Docs, walkthrough and production release
**Implements:** §13, §15 · **Size:** S · **Depends on:** T02, T17, T18; decisions D2, D6
**Acceptance:**
- [x] README: run, test, deploy, data rule
- [x] Demo script matches §14 (`docs/demo-script.md`)
- [x] Walkthrough notes template in `docs/walkthrough/`
- [ ] Session with the representative user (D6, open)
- [x] **Checkpoint 3:** final §19 coverage check passes
- [x] Merge to `main` deploys to the access-restricted production URL (D2)

---

## Coverage check (Architecture → tickets)

| Arch § | Tickets |
|---|---|
| 1 Scope, data rule | T04 (seed), T17 (banner test) |
| 2 Principles | P1 T06 · P2 T03, T10 · P3 T09, T13 · P4 T01, T10 · P5 T08, T16 · P6 T04 · P7 T12, T17 |
| 3 System context | T01, T02 |
| 4 Technology | T01 |
| 5 Repository | T01, T05 |
| 6 Data model | T03, T04, T05 |
| 7 State and navigation | T11 |
| 8 Domain rules | T06, T07, T08, T09, T10 |
| 9 Views | T14, T15, T16; global elements T12 |
| 10 Components | T12, T13 |
| 11 Missing / N/A | T09, T10, T12 |
| 12 Design and a11y | T12, T13, T18 |
| 13 Testing | T05–T10 (unit), T17 (e2e, a11y) |
| 14 Hero demo | T17, T19 |
| 15 CI and deployment | T02, T19 |
| 16 Governance | T02, T04 |
| 17 Extensions | No ticket (post-MVP); T05 keeps the loader swappable |
| 18 Decisions | D2 → T02/T19, D6 → T19 |
| 19 Traceability | T02 (PR template), checkpoints in T10, T16, T19 |

Every ticket cites at least one section, and every section maps to a ticket.
