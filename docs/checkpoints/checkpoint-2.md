# Checkpoint 2: views and components coverage (after T16)

**Date:** 4 Dec 2026 · **Architecture:** v0.4 · **Rule:** Architecture §19 (every section has a ticket; every ticket has a section)

Scope: §7 State and navigation, §9 Views, §10 Shared components, §11 Missing and non-applicable values, §12 Visual design and accessibility.

## Architecture → code and tests

| Arch § | Requirement | Code | Tests | Ticket |
|---|---|---|---|---|
| §7 | One state; hash `#<view>/<period>[/<id>]`; invalid → `#overview/2026-Q4` (replace); period change clears missing selections | `state/routing.ts`, `AppState.tsx`, `useHashSync.ts` | `routing.spec.ts`; e2e `routing.spec.ts` | T11 |
| §9.1 | Overview: KPIs, trend (unfiltered), Needs attention, breakdown, Q1–Q3 note and "Go to latest period" | `views/PortfolioOverview` | `view-overview.spec.tsx`; e2e `overview.spec.ts` | T14 |
| §9.2 | Projects: table with separate statuses; detail panel; focus on selection | `views/ProjectPerformance` | `view-projects.spec.tsx`; e2e `projects.spec.ts` | T15 |
| §9.3 | Interventions: counts, cards with trigger, evidence, rule check, owner, authority, due date; human-review note; read-only | `views/PolicyInterventions` | `view-interventions.spec.tsx`; e2e `interventions.spec.ts` | T16 |
| §9.4 | Banner on every view; footer with provenance, method caveat, SHA | `PrototypeBanner`, `AppLayout` | `components.spec.tsx`; e2e `layout.spec.ts`, `smoke.spec.ts` | T12 |
| §10 | All 13 components (`PrototypeBanner` … `AppLayout`) | `src/components/` | `components.spec.tsx`, `data-components.spec.tsx` | T12, T13 |
| §11 | Not available / Not applicable / Unknown / Missing evidence, distinct | `ValueOrState`, `format.ts` | `components.spec.tsx`, view specs | T12 |
| §12 | Tokens; badge icon + text; red only for delayed/overdue; skip link; keyboard; 375 px, stacked tables, bottom nav, native select | `tokens.css`, components, view CSS | e2e `layout.spec.ts` (overflow on every view), `projects.spec.ts` (stacked table) | T12, T13, T18 |

## Tickets → architecture

| Ticket | Sections | Status |
|---|---|---|
| T11 | §7 | Built (PR #21) |
| T12 | §9.4, §10, §12 | Built (PR #22) |
| T13 | §10, §12 | Built (PR #23) |
| T14 | §9.1 | Built (PR #24) |
| T15 | §9.2 | Built (PR #25) |
| T16 | §9.3 | Built (PR #26) |

## Result

**Pass.** Every requirement in §7 and §9–§11 maps to code and a passing test, and every ticket T11–T16 cites its section. Every file in `src/state/`, `src/components/` and `src/views/` is covered above.

**Carried to T17–T18 (planned, not gaps):** axe-core accessibility scan and contrast check (§12, §13), the named Playwright specs `hero-demo`, `overview.q4` and `period-switch` (§13), keyboard-only hero demo run, touch-target audit at 360 px.
