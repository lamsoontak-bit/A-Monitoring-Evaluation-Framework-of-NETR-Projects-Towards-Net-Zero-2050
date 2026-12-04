# NETR Policy Outcomes Dashboard (MVP)

Illustrative capstone prototype. **Synthetic demonstration data only. Not official NETR data, targets, thresholds or policy decisions.**

A static, read-only dashboard that helps a policy officer see whether pilot projects that are on schedule are also delivering their outcomes, trace any shortfall to its evidence, and find the proposed response.

## Docs

- [Architecture](docs/Architecture.md): the source of truth for the build
- [Build tickets](docs/Build-Tickets.md): T01–T19, each citing the architecture section it implements
- [Archived draft brief](docs/archive/brief-v1-3-initiatives.md): superseded, history only

## Run locally

Requires Node 20 or later (`.nvmrc` pins 22).

```bash
npm install
npm run dev        # local dev server
npm run typecheck  # tsc --noEmit
npm run lint       # includes the src/domain dependency rule (Architecture §5)
npm test           # Vitest unit tests
npm run build      # type-check, then static build into dist/
```

A full README (deploy, data rule, demo script) is completed in T19.
