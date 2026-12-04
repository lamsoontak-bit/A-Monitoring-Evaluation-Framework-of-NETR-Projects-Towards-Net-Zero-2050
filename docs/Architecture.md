# NETR Policy Outcomes Dashboard: Architecture

**Status:** v0.5 (4 Dec 2026), release candidate. Supersedes v0.1–v0.4.1.
**Source of requirements:** this document. There is no separate current brief; the first draft brief (3 initiatives) is archived at `docs/archive/brief-v1-3-initiatives.md`.
**Data classification:** Synthetic demonstration data only. Not official NETR data, targets, thresholds or policy decisions.

### Document hierarchy

When two sources disagree, the higher one wins and the lower one is corrected.

1. **This architecture**: what the MVP must do and how it is built (source of truth)
2. **Build tickets** (`docs/Build-Tickets.md`): each cites the section it implements
3. **Code**

The archived draft brief is history only. Where it differs (3 energy-efficiency initiatives, one period, one indicator), this document wins.

The **design canvas** ("NETR Dashboard Screens") is the visual spec. It follows this document for behaviour and content and adds only look and layout. The **HTML prototype** ("NETR Pilot Outcomes Review") is reference only and is superseded by this document: its IDs, enums, hash links, seed editor and dark theme are not to be built.

### Changes from v0.1

| # | Change | Section |
|---|---|---|
| C1 | R6c clarified: `groupAlerts` checks the seeded interventions against the rules; it never creates records | §8, §9.3 |
| C2 | URL hash format changed to `#<view>/<period>[/<id>]` so the hyphen in period IDs can't break parsing | §7 |
| C3 | Trigger codes defined as an enum | §6.1 |
| C4 | Q4 milestone seed, result types and evidence taken from the design canvas, replacing the prototype's | §6.4 |
| C5 | Overview gains the emissions breakdown panel, summary-warning item and "Go to latest period" link already in the design | §9.1, §10 |
| C6 | Fonts and the phone layout (bottom view bar, period as a select) recorded from the design | §4, §12 |
| C7 | D1, D3, D4 recorded as decided; D7–D8 added | §18 |
| C8 | Traceability and change-control rules added | §19 |
| C9 | v0.2.1 (T02): CI split in two. Playwright can only run against a Vercel preview after Vercel has built it, so it also runs against the local build in the main pipeline | §15 |
| C10 | v0.2.2 (T03): nullable fields listed explicitly; `statusLabel` covers all three statuses; ID format and strict schemas recorded | §6.2 |
| C11 | v0.3 (T04): this document becomes the top source; draft brief archived; brief references restated here; primary user recorded; seed details for EFF/BIO milestones and the GRID works observation added | header, §1, §4, §5, §6, §13 |
| C12 | v0.3.1 (T05): `bundledSeed.ts` added as today's seed source; integrity rules listed; `vite build` fails on an invalid seed | §5, §13, §17 |
| C13 | v0.3.2 (T06): R1 scope is a list of project IDs; display rules for rounding, units and shortfall wording recorded | §8 |
| C14 | v0.3.3 (T07): R5 result states defined (`complete`, `partial`, `refused`, `empty`) | §8 |
| C15 | v0.3.4 (T08): R6a applies to `outcome` metrics; R6b treats a milestone completed after the snapshot as incomplete at the snapshot; `evaluateTriggers` raises no alerts for periods without project detail | §8 |
| C16 | v0.3.5 (T09): R7 lives in `evidence.ts`; stale defined (marked stale, or dated more than 92 days before the snapshot); a missing value with a present record is not missing evidence | §5, §8 |
| C17 | v0.3.6 (T10): selector shapes recorded (`Available<T>`); intervention card titles come from the trigger code; overview summary warning shown with project alerts only; Checkpoint 1 recorded in `docs/checkpoints/` | §8, §9 |
| C18 | v0.3.7 (T11): routing rules in pure `state/routing.ts`; projects stay selectable in every period (they exist in all), interventions only in their own period; navigation pushes history, invalid hashes replace it | §5, §7 |
| C19 | v0.3.8 (T12): design tokens recorded; `AppLayout` added (skip link, banner, header, footer); badge icon and tone mapping fixed; the skip link moves focus without touching the hash | §10, §12 |
| C20 | v0.3.9 (T13): breakdown contributions carry their own target and shortfall text from the selector; the trend chart leaves missing values out of its lines (never drawn at zero) | §9.1, §10 |
| C21 | v0.4 (T14–T16): views built; views receive their view-model as a prop (testable without a browser); Dependabot no longer proposes major upgrades (D1); Checkpoint 2 recorded | §5, §9, §16 |
| C22 | v0.4.1 (T17–T18): no design change. Acceptance now enforced by tests: axe (zero serious/critical, 7 pages × 1280/375 px), keyboard-only hero demo, 360 px no-overflow, every control ≥ 44 × 44 px (WCAG 2.5.8 inline-link exception), a focus ring on every Tab stop, and a token contrast unit test. Period options raised from 40 px to the 44 px token | §12, §13, §14 |
| C23 | v0.5 (T19): D2 decided (Vercel Authentication on every deployment, no custom domain); README, presenter demo script and walkthrough template added; Checkpoint 3 recorded | §5, §15, §18 |

---

## 1. Purpose and scope

The MVP shows how a policy officer preparing a quarterly portfolio review can:

1. see that the projects are **on schedule** while their **outcomes fall short**,
2. trace that shortfall to the evidence behind it, and
3. find the proposed response, who owns it and when it is due.

**Primary user:** an Energy Division policy officer preparing a quarterly portfolio review (capstone persona: Ms. Fatimah). She can already see which projects are on schedule; she cannot yet see whether they deliver their intended outcomes.

It is a **pilot portfolio overview, not a national scorecard**. It does not decide whether Malaysia is on track for Net Zero 2050. Approving a response is always a human decision made outside the app.

**Policy logic:** milestone delivery → physical output → energy-system outcome → estimated emissions contribution → policy review
**Decision logic:** indicator → early warning → threshold or trigger → proposed response → owner and follow-up date

### In scope (first build)

- One dashboard with three linked views: Portfolio Overview, Project Performance and Policy Interventions
- One fixed synthetic dataset: 4 projects, 4 reporting periods (2026 Q1–Q4), with project detail for Q4 only
- One end-to-end workflow, the hero demo (§9)
- Read-only data, accessible status labels and evidence metadata

### Out of scope (deferred)

Full NETR coverage, live agency feeds, authentication and roles, a backend or production database, file uploads, email alerts, formal approval routing, national emissions modelling, automated emissions accounting and scenario simulation. Affordability, reliability, security, finance and distributional impacts appear only as qualitative notes.

**Data rule:** the confidential NETR slide material (Key Indicators and Macro Targets, pp. 32–33) is **not** an input to this build. No real government data goes into the repository, the seed files or the deployed site.

---

## 2. Architectural principles

| # | Principle | Consequence in the design |
|---|---|---|
| P1 | **Keep implementation, output and outcome separate** | Schedule status, physical output and outcome status are separate fields. None is ever derived from another. |
| P2 | **Never infer missing data** | `null` means missing. Missing is never turned into zero, and earlier periods never reuse Q4 detail. |
| P3 | **Evidence travels with every number** | Every observation has a result type, source, as-of date, method note, confidence and validation status. |
| P4 | **Logic in pure functions; UI only displays** | All calculations and trigger rules live in one framework-free `domain/` module with unit tests. |
| P5 | **Suggest, don't decide** | Interventions are seeded records marked *Open / proposed*. The app never creates, sends or approves an action. |
| P6 | **Data first, portable** | Seed data is plain JSON in its own folder and can be moved to any platform's collections or tables. |
| P7 | **Accessible by default** | Status is shown in text as well as colour, every control works by keyboard, and each chart has a table alternative. |

---

## 3. System context

The MVP is a **static single-page application** with no backend. All data is bundled at build time.

```mermaid
flowchart LR
  subgraph Repo["GitHub repository"]
    SEED["/data/*.json<br/>synthetic seed"]
    SRC["/src<br/>TypeScript app"]
  end
  SEED -->|validated at build + test| SRC
  SRC -->|vite build| DIST["Static bundle<br/>HTML/JS/CSS"]
  DIST -->|deploy| HOST["Vercel (static hosting)"]
  HOST --> USER["Policy officer<br/>(browser)"]
  USER -. "decision made outside the app" .-> HUMAN["Policy review lead<br/>(demo role)"]
```

There are no outbound network calls at runtime, no cookies and no stored user data. The only state kept in the browser is the selected period and view, held in the URL hash.

---

## 4. Technology choices

TypeScript, GitHub and Vercel were preferences from earlier discussions, not hard requirements. The proposed stack keeps the app small and the code easy to export.

| Concern | Choice | Rationale | Alternatives if the platform changes |
|---|---|---|---|
| Language | TypeScript (strict) | Typed data model; earlier preference | n/a |
| UI framework | React 18 + Vite | Widely known; static build; quick to set up | Svelte, plain TS + Web Components |
| Routing | Hash-based, three routes | Works on any static host; views can be bookmarked | React Router (HashRouter) |
| State | One React context with a reducer (§7) | Only a few pieces of global state | Zustand |
| Seed validation | Zod schemas | Runtime check that the JSON matches the types; fails the build early | io-ts, hand-written guards |
| Charts | Hand-drawn SVG line chart + HTML table alternative | One chart, so a library isn't worth it; full control over accessibility | Recharts, Observable Plot |
| Styling | CSS Modules + design tokens (§12) | No runtime cost; easy to theme | Tailwind |
| Fonts | Inter (body, tables) + Space Grotesk (headings, KPI figures), self-hosted | Matches the design canvas; self-hosting keeps "no outbound calls at runtime" (§3) | System font stack |
| Unit tests | Vitest | Same toolchain as Vite | Jest |
| End-to-end tests | Playwright + axe-core | Scripts the hero demo, keyboard path and a11y checks | Cypress |
| Hosting | Vercel (static) | Earlier preference; preview build for every PR | Netlify, GitHub Pages |
| CI | GitHub Actions | Type-check, lint, unit, e2e, build | n/a |

---

## 5. Repository structure

```
netr-outcomes-dashboard/
├── data/                         # Portable synthetic seed (source of truth)
│   ├── periods.json
│   ├── projects.json
│   ├── milestones.json
│   ├── project-snapshots.json
│   ├── metric-observations.json
│   ├── portfolio-trend.json
│   └── interventions.json
├── src/
│   ├── domain/                   # Pure TS, no React imports
│   │   ├── types.ts              # Interfaces + enums (§6)
│   │   ├── schemas.ts            # Zod schemas mirroring types.ts
│   │   ├── loadSeed.ts           # Validate + integrity checks + index by id (pure)
│   │   ├── bundledSeed.ts        # Today's source: imports data/*.json, calls loadSeed
│   │   ├── calculations.ts       # Rules 1–5 (§8)
│   │   ├── triggers.ts           # Rule 6 trigger evaluation (§8)
│   │   ├── evidence.ts           # Rule 7 evidence state and validation notes (§8)
│   │   ├── selectors.ts          # View-model builders per view
│   │   └── format.ts             # Rounding, units, "Not available" text
│   ├── state/
│   │   ├── routing.ts            # Pure: hash parse/serialise, reducer, route rules
│   │   ├── AppState.tsx          # Context + reducer
│   │   └── useHashSync.ts        # State <-> URL hash
│   ├── components/               # Shared UI (§10)
│   ├── views/
│   │   ├── PortfolioOverview/
│   │   ├── ProjectPerformance/
│   │   └── PolicyInterventions/
│   ├── styles/tokens.css
│   ├── App.tsx
│   └── main.tsx
├── tests/
│   ├── unit/                     # Vitest: calculations, triggers, selectors
│   └── e2e/                      # Playwright: hero demo, acceptance checklist
├── docs/
│   ├── Architecture.md           # This file
│   ├── archive/                  # Superseded drafts (brief v1), history only
│   ├── Build-Tickets.md          # T01–T19, each citing a section here
│   ├── demo-script.md            # §14 hero demo, presenter version
│   ├── walkthrough/              # D6 session template and notes
│   ├── decisions/                # One short record per architecture change
│   └── checkpoints/              # §19 coverage checkpoints
├── .github/pull_request_template.md
├── .github/workflows/ci.yml        # + e2e-preview.yml (§15)
├── vercel.json
├── playwright.config.ts
└── package.json
```

**Dependency rule:** `views/` → `components/` → `domain/`. `domain/` imports nothing from the UI. Views read view-models from `selectors.ts` and never compute numbers themselves. `App.tsx` calls the selectors and passes each view its view-model as a prop.

---

## 6. Data model

Records use stable IDs, JSON-compatible values, decimal numbers, ISO dates and `null` for missing values.

### 6.1 Enums

```ts
type ScheduleStatus = 'on_schedule' | 'at_risk' | 'delayed' | 'unknown';
type OutcomeStatus  = 'meets_target' | 'below_target' | 'at_risk' | 'unknown' | 'not_applicable';
type ResultType     = 'reported' | 'estimated' | 'forecast';
type ValidationStatus = 'unvalidated' | 'validated' | 'stale';
type Confidence     = 'high' | 'medium' | 'low';
type Direction      = 'higher_is_better' | 'lower_is_better';
type InterventionStatus = 'open' | 'in_review' | 'closed';
type Provenance     = 'synthetic';            // every demo record
type TriggerCode    = 'OUTCOME_BELOW_90' | 'CRITICAL_MILESTONE_OVERDUE_90';
```

> Each trigger code is shown in plain words with the code in brackets, e.g. "An incomplete critical milestone is more than 90 days overdue at the reporting snapshot (CRITICAL_MILESTONE_OVERDUE_90)".

> `not_applicable` is added to `OutcomeStatus` so that GRID's emissions contribution (an enabling project) is clearly separate from `unknown`. GRID's *outcome* status is still `at_risk`.

### 6.2 Records

| Record | Fields (*italics*: added during design alignment) |
|---|---|
| `Period` | *`id`* (`2026-Q4`), *`label`*, *`asOfDate`* (snapshot date for overdue tests), *`hasProjectDetail`* |
| `Project` | `id`, `name`, `lever`, `region`, `ownerRole`, `description`, *`emissionsTreatment`* (`counted` \| `enabling_excluded`), *`provenance`* |
| `Milestone` | `id`, `projectId`, `name`, `plannedDate`, `completedDate` (nullable), `critical` |
| `ProjectSnapshot` | `projectId`, `periodId`, `scheduleStatus`, `physicalOutputSummary`, `primaryOutcomeMetricId`, `outcomeStatus`, `riskSummary`, `dependencyProjectIds` |
| `MetricObservation` | `id`, `projectId`, `periodId`, `metricName`, `metricType` (`output` \| `outcome` \| `emissions`), `unit`, `value`, `target`, `direction`, `resultType`, `sourceLabel`, `asOfDate`, `baselineRef`, `methodNote`, `confidence`, `validationStatus`, `evidenceOwnerRole`, *`timeBasis`* (`quarter` \| `annualised`), *`provenance`* |
| `PortfolioTrendPoint` | `periodId`, `scopeId`, `asOfDate`, `value`, `target`, `unit`, `resultType`, `sourceLabel`, `coverageNote` |
| `Intervention` | `id`, `projectId`, `periodId`, `triggerCode`, `evidenceIds`, `reason`, `proposedAction`, `actionOwnerRole`, `decisionAuthorityRole`, `dueDate`, `status`, `followUpEvidenceNeeded`, *`statusLabel`* (`Open / proposed`) |

Every record of every type also carries `provenance: "synthetic"` (§16), so the field is not repeated in the rows above.

**Field rules (enforced by the Zod schemas):**

- **Nullable fields** (missing is written as `null`, never omitted and never `0`): `Milestone.completedDate`, `MetricObservation.value`, `MetricObservation.target`, `MetricObservation.baselineRef`, `PortfolioTrendPoint.value`, `PortfolioTrendPoint.target`. Every other field is required and non-null.
- **`statusLabel`** must match `status`: `open` → "Open / proposed", `in_review` → "In review", `closed` → "Closed".
- **IDs** use letters, digits and hyphens only (no `/`), so they are safe in the URL hash (§7). Period IDs match `YYYY-Qn`; dates are real calendar dates as `YYYY-MM-DD`.
- **Strict records:** unknown keys are rejected, so a typo in a seed file fails validation.
- An intervention cites at least one evidence ID.

### 6.3 Entity relationships

```mermaid
erDiagram
  PROJECT ||--o{ MILESTONE : has
  PROJECT ||--o{ PROJECT_SNAPSHOT : "reported per period"
  PERIOD  ||--o{ PROJECT_SNAPSHOT : contains
  PROJECT ||--o{ METRIC_OBSERVATION : measures
  PROJECT_SNAPSHOT }o--|| METRIC_OBSERVATION : "primary outcome"
  PROJECT ||--o{ INTERVENTION : "may trigger"
  INTERVENTION }o--o{ METRIC_OBSERVATION : "cites evidence"
  PROJECT_SNAPSHOT }o--o{ PROJECT : "depends on"
  PERIOD  ||--|| PORTFOLIO_TREND_POINT : "has one"
```

### 6.4 Seed content (Q4 2026, all fictional)

| ID | Schedule | Output | Primary outcome | Outcome status | Emissions est. / demo target (MtCO₂e/yr) |
|---|---|---|---|---|---|
| SOL | on_schedule | 100 MW installed | 64 / 100 GWh exported (reported) | below_target | 0.32 / 0.50 (estimated) |
| EFF | on_schedule | 20 sites upgraded | 25 / 25 GWh saved | meets_target | 0.30 / 0.30 |
| GRID | delayed | 2 of 3 works complete | Connections at risk | at_risk | not applicable (enabling, excluded) |
| BIO | on_schedule | 10 MW commissioned | 15 / 15 GWh generated | meets_target | 0.20 / 0.20 |

- Q4 `asOfDate` = **2026-12-31**. GRID's critical milestone `plannedDate` = **2026-09-27**, `completedDate` = `null`. That makes it 95 days overdue at the snapshot.
- **Milestones** (from the design canvas):

  | ID | Project | Name | Planned | Completed | Critical |
  |---|---|---|---|---|---|
  | SOL-M1 | SOL | Site works complete | 2026-06-15 | 2026-06-10 | no |
  | SOL-M2 | SOL | Panels installed | 2026-09-30 | 2026-09-26 | yes |
  | SOL-M3 | SOL | Commissioning | 2026-10-31 | 2026-10-31 | yes |
  | GRID-M1 | GRID | Substation upgrade | 2026-06-30 | 2026-06-28 | no |
  | GRID-M2 | GRID | Line reinforcement | 2026-08-31 | 2026-09-02 | no |
  | GRID-M3 | GRID | Solar feeder connection | 2026-09-27 | `null` | yes |

  EFF and BIO milestones are not shown in the design; the seed gives each one completed critical milestone, both on time: EFF-M1 "20 sites upgraded" (planned 2026-11-30, done 2026-11-21) and BIO-M1 "10 MW commissioned" (planned 2026-10-31, done 2026-10-22).
- **GRID works output:** an `output` observation `GRID-Q4-WORKS` (2 of 3 works, `reported`, confidence `high`, source "Synthetic scenario: works progress report") backs the milestone evidence panel in the design.
- **Primary outcome result types:** SOL exports `reported`, BIO generation `reported`, EFF savings `estimated` (savings are measured against a baseline), GRID `forecast` with `value: null`. All emissions observations are `estimated`, `timeBasis: annualised`.
- **Evidence** for every Q4 observation: `validationStatus: unvalidated`, source labels prefixed "Synthetic scenario:", as shown in the design.
- SOL's `dependencyProjectIds` = `["GRID"]`.
- Portfolio trend (annualised rate at each quarter, **never summed**): Q1 0.20/0.25 · Q2 0.40/0.50 · Q3 0.65/0.75 · Q4 0.82/1.00.
- Interventions: `INT-SOL` and `INT-GRID`, both `open`, due 2027-01-15, decision authority "Policy review lead (demo role)".
- The emissions values are **independent demonstration inputs**. They are not calculated from GWh.

---

## 7. Application state and navigation

There is a **single state object**:

```ts
interface AppState {
  periodId: PeriodId;            // default '2026-Q4'
  view: 'overview' | 'projects' | 'interventions';
  selectedProjectId: string | null;
  selectedInterventionId: string | null;
}
```

- **URL hash** mirrors the state in the form `#<view>/<period>[/<id>]`, with the period always in second place:
  - `#overview/2026-Q4`
  - `#projects/2026-Q4/SOL`
  - `#interventions/2026-Q4/INT-SOL`

  The hash is split on `/`, never on `-`, because period IDs contain a hyphen. IDs are case-sensitive as seeded. If the hash is missing or invalid (unknown view, period or ID), the app opens `#overview/2026-Q4` and replaces the bad hash rather than adding a history entry.
- **Changing the period** clears the selected project and intervention if they don't exist in the new period. Projects exist in every period, so a project selection is kept (its figures show "Not available" in Q1–Q3); interventions exist only in their own period.
- **History:** navigating in the app pushes a history entry (Back works); a missing or invalid hash is replaced, never pushed. An ID on `#overview`, an extra segment or a wrong-case ID is invalid.
- **Cross-links:**
  Overview alert → Project Performance (project selected) → linked Intervention → back to the project.

```mermaid
stateDiagram-v2
  [*] --> Overview: default Q4
  Overview --> Projects: open flagged project
  Overview --> Interventions: open queue
  Projects --> Interventions: open linked intervention
  Interventions --> Projects: view source project
  Overview --> Overview: change period
```

---

## 8. Domain logic (calculation and trigger rules)

Everything is in `src/domain/`. Each function is pure and has unit tests. **Calculate at full precision; round only in `format.ts` when displaying** (so `1.00 − 0.82` shows as 0.18).

| Rule | Function | Behaviour | Q4 expected |
|---|---|---|---|
| R1 On schedule | `countOnSchedule(snapshots, scope)` | `scope` is the list of project IDs in view. Counts `on_schedule` in that scope. Returns `{count, total, missing}`. If snapshots are missing it reports partial coverage and never infers a status. | **3 of 4** |
| R2 Outcome gaps/risks | `countOutcomeIssues(snapshots)` | Distinct projects with `below_target` **or** `at_risk`, returned as separate lists. Never derived from schedule. | **2 of 4** (SOL below, GRID at risk) |
| R3 Target attainment | `attainment(value, target, direction)` | `value / target × 100` only for comparable higher-is-better measures with target > 0. Otherwise returns `null`, shown as "Not available". | SOL exports **64%**; portfolio **82%** |
| R4 Shortfall | `shortfall(value, target)` | `target − value`. Positive is a shortfall, negative an exceedance, `null` if either input is null. | **0.18 MtCO₂e/yr below** |
| R5 Aggregation | `aggregateEmissions(observations)` | Adds values only when unit, time basis, scope and attribution all match. Leaves out `enabling_excluded` projects (so they're not double-counted) and flags missing contributors as *partial*. Result state: `complete`, `partial` (some counted projects have no value; never treated as zero), `refused` (mixed unit, time basis, period or unknown project; nothing summed, reason given) or `empty` (no values, e.g. Q1–Q3). | 0.32 + 0.30 + 0.20 = 0.82 (GRID excluded, shown as dependency) |
| R6a Outcome trigger | `outcomeBelowThreshold(obs, 0.9)` | For `outcome` metrics only. Fires when attainment is **strictly < 90%**, target > 0 and the measure is comparable. Exactly 90% does not fire (compared as a ratio, so 90/100 is exactly 0.9). | SOL fires (64%) |
| R6b Overdue trigger | `criticalMilestoneOverdue(ms, asOfDate, 90)` | Fires for an incomplete critical milestone **more than** 90 days past `plannedDate`, measured from the **period snapshot date**, not today's date. Exactly 90 days does not fire. A milestone completed after the snapshot counts as incomplete at the snapshot. | GRID fires (95 days) |
| R6c Grouping and check | `groupAlerts(alerts)` + `checkIntervention(intervention, groups)` | Groups fired alerts into one entry per project and trigger code (repeats merge). The groups are **only used to check** the seeded interventions: each seeded record gets a rule check ("Rule check confirms trigger" or a validation note if it doesn't match). The app never creates, edits or removes an intervention (P5). | 2 groups, matching seeded `INT-SOL` and `INT-GRID`; both confirmed |
| R7 Evidence state | `evidenceState(obs, asOfDate)` | `missing` (no evidence record) / `stale` (marked stale, or dated more than 92 days before the snapshot) / `unvalidated` / `ok`. A missing *value* with a present record (e.g. GRID's forecast) is not missing evidence. Missing or stale evidence produces a *validation note*, never a performance judgement. | All Q4 evidence: synthetic, `unvalidated` |

`evaluateTriggers(period, observations, milestones)` runs R6a and R6b for one period and returns alerts; for a period without project detail it returns none (P2).

**Portfolio headline:** the 82% result is a **summary warning**, not a third intervention.

**Display rules (`format.ts`):** emissions (MtCO₂e/yr) to 2 decimals; energy, capacity and counts as whole numbers; percentages as whole numbers; rounding half away from zero; `CO2` shown as `CO₂`. Shortfall reads "0.18 below", "0.05 above" or "on target" (when it rounds to zero). A missing value always reads "Not available", never 0; a missing target reads "(target not available)".

**Date handling:** ISO date strings are parsed as calendar dates (whole-day difference in UTC), so the day count doesn't depend on time zone.

**Earlier periods (Q1–Q3):** `selectors.ts` returns the trend point (estimate, target, attainment, shortfall) and marks every project-level metric and intervention count as `{ state: 'not_available', reason: 'No project detail for this period' }`.

**Selectors:** `selectOverview(seed, periodId)`, `selectProjects(seed, periodId, selectedProjectId)` and `selectInterventions(seed, periodId, selectedInterventionId)` return everything their view shows, already formatted. Any figure that can be absent is `Available<T>` = `{ state: 'value', value }` or `{ state: 'not_available', reason }`.

---

## 9. Views

### 9.1 Portfolio Overview

| Element | Source | Notes |
|---|---|---|
| Period selector (Q1–Q4) | `AppState.periodId` | Keyboard-operable; current scope always shown ("Pilot portfolio · 2026 Q4") |
| KPI: projects / on schedule | R1 | "3 of 4 on schedule" |
| KPI: outcome gap or risk | R2 | "2 of 4", with *1 below target · 1 at risk* listed separately |
| KPI: avoided emissions vs demo target | Trend point + R3/R4 | "0.82 of 1.00 MtCO₂e/yr (82%) · 0.18 below demo target" + "Estimated" label |
| KPI: open interventions | Interventions filtered by period | "2 open" |
| Trend chart (target vs estimate) | `portfolio-trend.json` | SVG line chart; **always unfiltered**; "Annualised rate at quarter end, do not sum" note; table alternative |
| Alerts list ("Needs attention") | R2, R6 | Each alert links to its project; ends with the portfolio summary-warning item (not an intervention) when the portfolio is below 90% of the demo target. Shown only for periods with project detail. |
| Emissions breakdown ("Where the 0.82 comes from") | R5 | Stacked contribution per counted project plus the gap; text explains GRID is excluded as an enabling project and that emissions are demo inputs, not derived from GWh |
| Earlier periods (Q1–Q3) | Selectors | Explanatory note, project KPIs show "Not available for this period", and a "Go to latest period (2026 Q4)" link |

### 9.2 Project Performance

- **Comparison table**, one row per project, with separate columns for *Schedule*, *Physical output*, *Primary outcome*, *Evidence quality* and *Dependency*. Each column has its own status label.
- **Detail panel** for the selected project: milestones (planned or completed, critical flag, days overdue), outcome target and result, attainment, source, result type, calculation basis or method note, as-of date, confidence, validation status, outcome owner, risk summary, dependencies (GRID shown as an enabling dependency for SOL) and a link to the intervention.

### 9.3 Policy Interventions

- **Status counts** (Open · In review · Closed) above the queue.
- **Card title** comes from the trigger code: "Outcome below target" (`OUTCOME_BELOW_90`) or "Critical milestone overdue" (`CRITICAL_MILESTONE_OVERDUE_90`), with the project name beside it. The design's "Solar exports below target" is illustrative wording.
- **Queue** of open items, each showing trigger (in plain words plus code), evidence (linked observation or milestone IDs with values), the R6c rule check, proposed action, action owner, decision authority, due date, status ("Open / proposed") and the follow-up evidence needed.
- Read-only. A permanent note says: *"Suggested actions for human review. Decisions are made outside this tool."*

### 9.4 Global elements

- **Persistent banner** on every view: **"Illustrative capstone prototype. Not official NETR data."**
- A footer note on synthetic provenance and the method caveat for emissions estimates.

---

## 10. Shared components

| Component | Responsibility |
|---|---|
| `PrototypeBanner` | Banner that can't be dismissed (§9.4) |
| `PeriodSelector` | Segmented control / select; announces changes to screen readers (`aria-live`) |
| `ScopeLabel` | "Pilot portfolio · {period}" next to any figure that could be misread |
| `StatusBadge` | Icon + **text** + colour; one component for schedule, outcome and intervention statuses |
| `KpiCard` | Value, unit, comparison, result-type tag, optional link |
| `ValueOrState` | Shows a value, or one of **Not available** / **Not applicable** / **Unknown** / **Missing evidence**, each with different styling and wording |
| `EvidencePanel` | Source, result type, as-of date, unit, method note, confidence, validation status, owner |
| `TrendChart` + `TrendTable` | Accessible chart and its data table (`<details>`). The chart is labelled by its text summary; a missing value is left out of the lines, never drawn at zero |
| `MilestoneList` | Planned vs completed; overdue days computed against the snapshot date |
| `EmissionsBreakdown` | Contribution bar per counted project plus gap, with the exclusion note for enabling projects (§9.1) |
| `ViewNav` | Tabs in the header on wide screens; bottom bar below 600 px (§12). Plain hash links, so Back works |
| `AppLayout` | Skip link, banner, navy header (brand, period control, view tabs), main region, footer with provenance, method caveat and build SHA |

---

## 11. Missing and non-applicable values

| State | Meaning | Display | Example |
|---|---|---|---|
| Value | Observation present | Number + unit + result type | 64 GWh (reported) |
| `not_available` | No data for this period or scope | "Not available for this period" | Q2 project metrics |
| `not_applicable` | The metric does not apply | "Not applicable (enabling project)" | GRID emissions |
| `unknown` | Status reported as unknown | "Unknown" + validation note | (none in seed; covered by tests) |
| Missing evidence / stale | Evidence absent or out of date | Validation note; no judgement made | (covered by tests) |
| Zero / non-comparable target | Attainment can't be calculated | "Not available" | (covered by tests) |

---

## 12. Visual design and accessibility

- **Palette:** navy (structure, headers), teal (on-track and estimate series), amber (warnings, below-target). Red is used only for *delayed*/*overdue*, and always together with text. Values from the design canvas: navy `#0b2545`, ink `#13203a`, muted `#4a5876`, teal `#0e7c7b`, amber text `#8a4b00` on `#fdf1d8`, red text `#9b2318` on `#fde8e6`.
- **Status badges:** schedule ✓ On schedule (teal) · △ At risk (amber) · ! Delayed (red) · ? Unknown (grey); outcome ✓ Meets target (teal) · ↓ Below target (amber) · △ At risk (amber) · ? Unknown · – Not applicable (grey); intervention ● Open / proposed (amber). The icon is decorative (`aria-hidden`); the text carries the meaning.
- **Skip link:** moves focus to the main region without changing the URL hash (the hash belongs to the router).
- **Tokens** in `styles/tokens.css`: colour, spacing, type scale and focus ring. Light theme only (D4).
- **Accessibility target:** WCAG 2.2 AA.
  - Status never shown by colour alone (badge text + icon shape)
  - All views and cross-links can be reached with Tab/Enter; visible focus ring; skip link to main content
  - Chart has a text summary ("Estimate below demo target in every quarter; Q4 82%") and a data table
  - Contrast checked by axe-core in CI
- **Responsive:** usable at 360 px; tables switch to stacked cards below 600 px. Below 600 px the view tabs move to a bottom bar and the period selector becomes a native `<select>` (design artboard 6).
- **Type:** Inter for body and tables, Space Grotesk for headings and KPI figures (§4).

---

## 13. Testing and acceptance

| Layer | What is tested | Tool |
|---|---|---|
| Seed validation | All JSON parses against the Zod schemas; integrity rules below hold. Runs in the unit suite and as a Vite build plugin, so `vite build` fails on an invalid seed (locally, in CI and on Vercel) | Vitest + Vite plugin |
| Domain unit tests | R1–R7 including boundaries: exactly 90%, exactly 90 days, zero target, null estimate, exceedance (negative shortfall), mixed units refused, enabling project excluded | Vitest |
| Selectors | Q1–Q3 return `not_available` for project-level data; Q4 values match §6.4 | Vitest |
| End to end | The hero demo script (§14) plus the acceptance checklist below | Playwright |
| Accessibility | Keyboard-only run through the hero demo; axe scan on all three views | Playwright + axe-core |

**Seed integrity rules** (`loadSeed.ts`, each failure names the file and record): IDs unique per file; one snapshot per project and period; every project, period, primary-outcome, dependency and evidence reference resolves; a primary outcome is an `outcome` metric of the same project and period; no self-dependency; evidence belongs to the intervention's project; periods without project detail hold no project records; every period has exactly one trend point.

**Acceptance checklist:**

| Check | Covered by |
|---|---|
| Q4: 3/4 on schedule, 2/4 gap or risk, 0.82 vs 1.00 (82%), 2 open | e2e `overview.q4.spec` + unit R1–R4 |
| SOL on schedule *and* below target; drill-down shows export gap, grid risk, follow-up | e2e `hero-demo.spec` |
| GRID shown as dependency, not double-counted | unit R5 + e2e detail panel |
| Earlier quarter refreshes figures and never shows Q4 project data | e2e `period-switch.spec` + selector tests |
| Missing vs N/A distinct; 90% / 90 days / zero target do not trigger | unit R3, R6a, R6b |
| Full keyboard path; no reliance on colour | e2e keyboard + axe |
| No official claim or national verdict | Banner test + content review |

A walkthrough with a representative user (D6) is a manual session and is recorded in `docs/` as notes.

---

## 14. Hero demo path (reference script)

1. App opens on **Overview · 2026 Q4**.
2. KPIs read *3 of 4 on schedule* · *2 of 4 with outcome gap or risk* · *0.82 of 1.00 MtCO₂e/yr (82%)* · *2 open interventions*.
3. Alert "Solar Pilot: exports below target" → **Project Performance · SOL**.
4. Detail panel: *100 MW installed, on schedule* alongside *64 of 100 GWh exported (64%), below target*; risk "grid access constraint"; dependency **GRID (delayed, 95 days overdue)**.
5. "View intervention" → **INT-SOL**: confirm the grid constraint with the operator; owner: project lead with the grid operator; decision: Policy review lead (demo role); due **15 Jan 2027**; status *Open / proposed*.

---

## 15. Build, CI and deployment

- **Branching:** `main` is protected; feature branches go through PRs; each PR gets a Vercel preview URL.
- **CI pipeline (GitHub Actions), in two workflows:**
  - `ci.yml` on every PR and on `main`: install → `tsc --noEmit` → lint → seed validation + unit tests → `vite build` → Playwright against the local build. Required to merge.
  - `e2e-preview.yml` when Vercel reports a preview deployment ready: Playwright against the preview URL, using a Protection Bypass for Automation secret if previews are protected.
- **Release:** merging to `main` deploys to production on Vercel. Every deployment, production included, is restricted to Vercel team members (Vercel Authentication, D2).
- **Environment config:** none needed at runtime. The build stamps its commit SHA into the footer.

---

## 16. Data governance and security

- Only **synthetic** data is committed. Every record carries `provenance: "synthetic"`.
- No unpublished government data, internal slides or links go into the repo or the deployed site unless explicitly authorised.
- The app has no backend, collects no personal data and uses no analytics in the MVP.
- Third-party dependencies are pinned through the lockfile, with Dependabot alerts turned on. Dependabot proposes minor and patch updates only; a major upgrade changes the agreed stack (D1) and is proposed deliberately.

---

## 17. Extension points (post-MVP)

| Deferred capability | Where it would connect |
|---|---|
| Live agency feeds / database | Replace `bundledSeed.ts` with a data adapter that returns the same raw files and passes them to `loadSeed`; schemas and integrity rules stay as the contract |
| More projects / NETR levers | `Project.lever` already present; add lever filter (trend stays unfiltered unless matching history exists) |
| Historical project detail | Add Q1–Q3 snapshots; selectors already handle period coverage |
| Approval workflow | Extend `InterventionStatus`; add audit fields; needs auth |
| Auth and roles | Add a wrapper at the routing layer; domain code is unaffected |
| Emissions methodology | Replace demo emissions inputs with a documented calculation module (baselines, emission factors, attribution) |

---

## 18. Decisions

| # | Decision | Status | Owner |
|---|---|---|---|
| D1 | Stack | **Decided:** React 18 + Vite + strict TS | Project lead |
| D2 | Hosting and access control for the demo URL | **Decided:** Vercel, every deployment behind Vercel Authentication (team members only). No custom domain, since one would be public. Outsiders get a team invite or a temporary shareable link | Project lead |
| D3 | Chart: hand-built SVG vs library | **Decided:** hand-built SVG | Dev |
| D4 | Dark theme in MVP? | **Decided:** no, light only | Design |
| D5 | Whether the NETR slide indicators get a separate, private tracker later | Not in this build | Project lead |
| D6 | Representative user for the walkthrough | **Open.** Needed before T19 (walkthrough notes) | Project lead |
| D7 | Trigger code names | **Decided:** `OUTCOME_BELOW_90`, `CRITICAL_MILESTONE_OVERDUE_90` (§6.1) | Dev |
| D8 | Q4 milestone and evidence seed | **Decided:** follow the design canvas, not the prototype (§6.4) | Dev |

---

## 19. Traceability and change control

- **Every ticket cites the section it implements** and copies its acceptance criteria from this document's tables (e.g. §8 "Q4 expected"). View tickets also cite their design artboard.
- **Document first, then code.** If building a ticket shows this document is wrong, the same PR updates this file (or adds a record in `docs/decisions/`) and bumps the version. Tickets never silently diverge.
- **PR template** asks: Which section does this implement? Did this change the architecture? Do the §8 expected values and the §13 checklist still pass?
- **CI guards:** lint rule for the dependency direction (§5), Zod seed validation (§6), unit tests named by rule (`R6b.spec.ts`), Playwright specs named by the §13 checklist.
- **Coverage checkpoints** (every section has a ticket; every ticket has a section): after T10 (domain), after T16 (views), before T19 (release).

