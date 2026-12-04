# NETR Policy Outcomes Dashboard (MVP)

Illustrative capstone prototype. **Synthetic demonstration data only. Not official NETR data, targets, thresholds or policy decisions.**

A static, read-only dashboard that helps a policy officer see whether pilot projects that are on schedule are also delivering their outcomes, trace any shortfall to its evidence, and find the proposed response. It is a pilot portfolio overview, not a national scorecard: it does not say whether Malaysia is on track for Net Zero 2050, and every response it shows is a proposal for a human to decide outside the app.

## Docs

- [Architecture](docs/Architecture.md): the source of truth for the build
- [Build tickets](docs/Build-Tickets.md): T01–T19, each citing the architecture section it implements
- [Demo script](docs/demo-script.md): the five-step hero demo (Architecture §14)
- [Walkthrough notes template](docs/walkthrough/walkthrough-notes-template.md): for the session with a representative user (D6); a [fictional worked example](docs/walkthrough/SAMPLE-session-fictional.md) shows how to fill it in (not evidence)
- Coverage checkpoints: [1](docs/checkpoints/checkpoint-1.md) (domain), [2](docs/checkpoints/checkpoint-2.md) (views), [3](docs/checkpoints/checkpoint-3.md) (release)
- [Archived draft brief](docs/archive/brief-v1-3-initiatives.md): superseded, history only

## Status

Release candidate `v1.0.0-rc1`: all build tickets done; awaiting the user walkthrough (D6) before `v1.0.0`.

## Run locally

Requires Node 20 or later (`.nvmrc` pins 22).

```bash
npm install
npm run dev        # local dev server at http://localhost:5173
npm run build      # type-check, validate the seed, static build into dist/
npm run preview    # serve dist/ at http://localhost:4173
```

The app opens on `#overview/2026-Q4`. Links take the form `#<view>/<period>[/<id>]`, for example `#projects/2026-Q4/SOL` or `#interventions/2026-Q4/INT-SOL`.

## Test

```bash
npm run typecheck  # tsc --noEmit (strict)
npm run lint       # ESLint, including the dependency rule: domain/ never imports UI code (§5)
npm test           # Vitest: seed schemas and integrity, rules R1–R7, selectors, routing, components, views, contrast
npx playwright install chromium   # once
npm run test:e2e   # Playwright against `vite preview`: hero demo, keyboard path, axe scan, 360 px layout, touch targets
```

Set `BASE_URL` to run the end-to-end tests against a deployed URL instead of the local build. A protected Vercel URL also needs `VERCEL_AUTOMATION_BYPASS_SECRET`.

Unit specs are named by rule (`R6b.spec.ts`); end-to-end specs are named by the acceptance checklist in Architecture §13 (`hero-demo`, `overview.q4`, `period-switch`).

## Deploy

- Every pull request runs `.github/workflows/ci.yml`: install → typecheck → lint → unit tests → `vite build` → Playwright on the built site. `vite build` fails if the seed is invalid.
- Vercel (project `netr-pilot-dashboard`) builds a preview for every pull request and deploys `main` to production. No environment variables are needed at runtime; the build stamps its commit SHA into the footer.
- **Access (decision D2):** every deployment, production included, is behind Vercel Authentication, so only members of the Vercel team can open it. To show the demo to someone outside the team, invite them to the team or create a temporary shareable link in Vercel. Adding a custom domain would make that domain public, so don't add one without revisiting D2.

## Data rule

- Only **synthetic** data is committed. Every record in `data/*.json` carries `provenance: "synthetic"`, and source labels start "Synthetic scenario:".
- No real government data, internal NETR slides (including the Key Indicators and Macro Targets pages) or unpublished links go into the repository, the seed or the deployed site.
- The emissions figures are independent demonstration inputs, not calculated from energy figures.
- The app has no backend, makes no outbound network calls, sets no cookies and collects no personal data.

To change the seed, edit `data/*.json`; the schemas (`src/domain/schemas.ts`) and integrity rules (`src/domain/loadSeed.ts`) reject anything malformed, naming the file and record.
