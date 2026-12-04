# Checkpoint 1: domain layer coverage (after T10)

**Date:** 4 Dec 2026 · **Architecture:** v0.3.6 · **Rule:** Architecture §19 (every section has a ticket; every ticket has a section)

Scope of this checkpoint: §6 Data model and §8 Domain logic, plus the parts of §5, §11, §13 and §17 the domain layer delivers.

## Architecture → code and tests

| Arch § | Requirement | Code | Tests | Ticket |
|---|---|---|---|---|
| §6.1 | Enums, incl. `TriggerCode`, `not_applicable` | `src/domain/types.ts` | `schemas.spec.ts`, `schemas.types.spec.ts` | T03 |
| §6.2 | Seven record types; nullable fields; strict records; ID, period and date formats; `statusLabel` matches `status` | `types.ts`, `schemas.ts` | `schemas.spec.ts` (36), `schemas.types.spec.ts` (8) | T03 |
| §6.3 | Relationships resolve; one trend point per period | `loadSeed.ts` `checkIntegrity` | `load-seed.spec.ts` (19) | T05 |
| §6.4 | Seed values (4 projects, Q1–Q4, Q4 detail only) | `data/*.json` | `seed.spec.ts` (18) | T04 |
| §8 R1 | `countOnSchedule` → 3 of 4 | `calculations.ts` | `R1.spec.ts` | T06 |
| §8 R2 | `countOutcomeIssues` → SOL below, GRID at risk; never reads schedule | `calculations.ts` | `R2.spec.ts` | T06 |
| §8 R3 | `attainment` → SOL 64%, portfolio 82%; null for zero target etc. | `calculations.ts` | `R3.spec.ts` | T06 |
| §8 R4 | `shortfall` → 0.18 below; full precision | `calculations.ts` | `R4.spec.ts` | T06 |
| §8 R5 | `aggregateEmissions` → 0.82, GRID excluded; refuses mixed units/time basis/period | `calculations.ts` | `R5.spec.ts` | T07 |
| §8 R6a | `outcomeBelowThreshold` → SOL fires; 90% does not | `triggers.ts` | `R6a.spec.ts` | T08 |
| §8 R6b | `criticalMilestoneOverdue` → GRID 95 days; to snapshot date; 90 does not | `triggers.ts` | `R6b.spec.ts` | T08 |
| §8 R6c | `groupAlerts` + `checkIntervention` → INT-SOL and INT-GRID confirmed; read-only | `triggers.ts` | `R6c.spec.ts` | T08 |
| §8 R7 | `evidenceState` → all Q4 unvalidated; notes never judge performance | `evidence.ts` | `R7.spec.ts` | T09 |
| §8 display | Round only in `format.ts`; units; shortfall wording | `format.ts` | `format.spec.ts` (incl. guard on `calculations.ts`) | T06 |
| §8 earlier periods | Q1–Q3 `not_available`, no Q4 leak | `selectors.ts` | `selectors.spec.ts` | T10 |
| §5 | Dependency rule: domain imports no UI | `eslint.config.js` | `architecture-rules.spec.ts` | T01 |
| §11 | Distinct wording for Not available / Not applicable / Unknown / Missing evidence | `format.ts` `STATE_TEXT`, `selectors.ts` | `format.spec.ts`, `selectors.spec.ts` | T06, T10 |
| §13 | Seed validation in tests and at build | `loadSeed.ts`, Vite plugin | `load-seed.spec.ts`, CI build step | T05 |
| §17 | Swappable seed source | `bundledSeed.ts` | `load-seed.spec.ts` | T05 |

## Tickets → architecture

| Ticket | Sections | Status |
|---|---|---|
| T01 | §3, §4, §5 | Built (PR #2) |
| T02 | §15, §16, §19 | Built (PR #3); repo settings pending (branch rule, Dependabot alerts, bypass secret); D2 open |
| T03 | §6.1, §6.2 | Built (PR #4) |
| T04 | §6.4, §16 | Built (PR #5) |
| T05 | §5, §13 | Built (PR #6) |
| T06 | §8 R1–R4 | Built (PR #7) |
| T07 | §8 R5 | Built (PR #8) |
| T08 | §8 R6a–c | Built (PR #9) |
| T09 | §8 R7, §11 | Built (PR #10) |
| T10 | §8, §9 | Built (PR #11) |

## Result

**Pass.** Every requirement in §6 and §8 maps to code and a passing test, and every ticket T01–T10 cites the section it implements. No orphan code: every file in `src/domain/` is listed above.

Open items carried forward (not domain gaps): repo settings from T02, decisions D2 and D6, and `package-lock.json` (needs one local `npm install`).
