# Checkpoint 3: release coverage (before T19 sign-off)

**Date:** 4 Dec 2026 · **Architecture:** v0.5 · **Rule:** Architecture §19 (every section has a ticket; every ticket has a section)

Scope: the whole architecture. Checkpoints [1](checkpoint-1.md) (§6, §8) and [2](checkpoint-2.md) (§7, §9–§12) passed and are not repeated in detail.

## Architecture → evidence

| Arch § | Delivered by | Evidence | Ticket |
|---|---|---|---|
| §1 Scope, data rule | Synthetic seed; banner; "not a national scorecard" wording | `seed.spec.ts` (provenance), e2e `banner.spec.ts` (banner on every view, no verdict phrases) | T04, T17 |
| §2 Principles P1–P7 | See Checkpoints 1–2 | P1 `R2.spec.ts`; P2 `selectors.spec.ts`; P3 `R7.spec.ts`; P4 `architecture-rules.spec.ts`; P5 `R6c.spec.ts`, e2e `interventions.spec.ts`; P6 `data/*.json`; P7 e2e `a11y`, `keyboard` | T01–T18 |
| §3 System context | Static bundle, no runtime calls | `no-external-hosts.spec.ts`; Vercel static build | T01, T02 |
| §4 Technology | React 18, Vite, strict TS, Zod, Vitest, Playwright + axe | `package.json`, `tsconfig.json` | T01 |
| §5 Repository | Layout and dependency rule | `architecture-rules.spec.ts`; ESLint | T01, T05 |
| §6 Data model | Checkpoint 1 | `schemas*.spec.ts`, `load-seed.spec.ts`, `seed.spec.ts` | T03–T05 |
| §7 State and navigation | Checkpoint 2 | `routing.spec.ts` (unit, e2e) | T11 |
| §8 Domain rules | Checkpoint 1 | `R1`–`R7.spec.ts`, `format.spec.ts`, `selectors.spec.ts` | T06–T10 |
| §9 Views | Checkpoint 2 | `view-*.spec.tsx`; e2e `overview.q4`, `projects`, `interventions` | T14–T16 |
| §10 Components | Checkpoint 2 | `components.spec.tsx`, `data-components.spec.tsx` | T12, T13 |
| §11 Missing / N/A | Checkpoint 2 | `components.spec.tsx`; e2e `period-switch.spec.ts` | T09, T12 |
| §12 Design and a11y | Tokens, badges, phone layout, touch targets, focus, contrast | e2e `a11y` (axe, 7 pages × 2 widths, zero serious/critical), `responsive` (360 px, ≥ 44 px, focus ring), `layout`; unit `contrast.spec.ts` | T12, T13, T18 |
| §13 Testing and acceptance | Every checklist row has a test (table below); walkthrough template | CI run on `main` | T17, T19 |
| §14 Hero demo | Mouse and keyboard runs; presenter script | e2e `hero-demo.spec.ts`, `keyboard.spec.ts`; `docs/demo-script.md` | T17, T19 |
| §15 CI and deployment | `ci.yml`; Vercel previews and production; protected deployments | Vercel project `netr-pilot-dashboard`, SSO protection on all deployments | T02, T19 |
| §16 Governance | Synthetic only; Dependabot minor/patch | `seed.spec.ts`; `.github/dependabot.yml`; README data rule | T02, T04, T19 |
| §17 Extensions | No ticket (post-MVP); loader swappable | `bundledSeed.ts` → `loadSeed` | T05 |
| §18 Decisions | D1, D3, D4, D7, D8 decided earlier; D2 decided in v0.5; D6 open | Architecture §18 | T02, T19 |
| §19 Traceability | PR template; checkpoints 1–3; changelog C1–C23 | `.github/pull_request_template.md` | T02, T10, T16, T19 |

## §13 acceptance checklist

| Check | Passing test |
|---|---|
| Q4: 3/4 on schedule, 2/4 gap or risk, 0.82 vs 1.00 (82%), 2 open | e2e `overview.q4.spec.ts`; unit `R1`–`R4` |
| SOL on schedule *and* below target; export gap, grid risk, follow-up | e2e `hero-demo.spec.ts` |
| GRID shown as dependency, not double-counted | unit `R5.spec.ts`; e2e `projects.spec.ts` |
| Earlier quarter never shows Q4 project data | e2e `period-switch.spec.ts`; `selectors.spec.ts` |
| Missing vs N/A distinct; 90% / 90 days / zero target do not trigger | unit `R3`, `R6a`, `R6b`; `components.spec.tsx` |
| Full keyboard path; no reliance on colour | e2e `keyboard.spec.ts`, `a11y.spec.ts`; `StatusBadge` tests |
| No official claim or national verdict | e2e `banner.spec.ts` + content review (README, demo script) |

## Tickets → architecture

All 19 tickets cite at least one section (Build-Tickets summary table). T01–T18 are built and merged; T19 is this release.

## Result

**Pass.** Every section maps to a ticket and to code, a test or a recorded decision; every ticket cites a section.

**Open, not gaps in coverage:**
- **D6:** the walkthrough with a representative user has not happened. The template is in `docs/walkthrough/`; the session is a manual step for the project lead.
- **T02 branch rule:** "`main` protected" (§15) is a GitHub repository setting the owner must turn on (require the `check` job to pass before merging). CI already runs on every PR.
