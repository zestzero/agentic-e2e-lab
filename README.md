# Agentic E2E Lab

A local-first research framework for experimenting with AI-assisted end-to-end testing strategies.

## Current Scope

This repository provides a local-first Nx + pnpm TypeScript scaffold for deterministic E2E research and token-usage comparison experiments.

Current projects:

- `apps/reddit-e2e-raw` — deterministic local Playwright app shell
- `apps/ops-dashboard` — Vite + React SaaS operations dashboard for complex deterministic workflow testing
- `apps/token-benchmark` — local transcript token-estimation benchmark CLI
- `packages/shared/playwright` — reusable Playwright helpers
- `packages/shared/metrics` — shared metric contracts and deterministic transcript token-estimation helpers
- `packages/domain/reddit` — Reddit domain metadata
- `packages/domain/ops-dashboard` — seeded dashboard incidents, users, locators, scenarios, and BDD feature text

The deterministic apps avoid external network access, login, cookies, or anti-bot behavior. Live Reddit coverage remains explicit smoke coverage only.

## Ops Dashboard Example

`apps/ops-dashboard` is the complex website example for comparing agentic E2E authoring workflows. It is a dense SaaS operations workspace with:

- seeded summary metrics
- sidebar navigation
- incident search and status filtering
- incident table and detail panel
- role toggle
- commander escalation form with validation and confirmation state
- activity feed

All workflow data is deterministic and comes from `packages/domain/ops-dashboard`.

## Commands

```bash
pnpm install --reporter=silent
pnpm run typecheck
pnpm run build
pnpm run lint
pnpm run test
pnpm run e2e
pnpm run e2e:smoke
pnpm run benchmark:tokens
```

`pnpm run typecheck`, `pnpm run lint`, and `pnpm run build` run across all Nx projects.

`pnpm run test` runs the token benchmark unit tests.

`pnpm run e2e` runs deterministic local Playwright tests only, including the Reddit-like local page and the ops dashboard app.

`pnpm run e2e:smoke` runs live Reddit smoke tests. Smoke tests are best-effort and may fail because of Reddit network behavior, anti-bot behavior, cookie/consent prompts, UI changes, or rate limiting.

`pnpm run benchmark:tokens` reads checked-in transcript fixtures from `apps/token-benchmark/fixtures`, estimates all role/name/content tokens locally, and writes `.context/token-benchmark/latest.json` plus `.context/token-benchmark/latest.md`. These estimates are deterministic comparison numbers, not provider billing numbers.

## Token Benchmark Result

The current checked-in transcript fixtures compare full agent conversations for writing the same ops dashboard Playwright coverage with and without BDD guidance.

Latest local benchmark result:

| Variant | Fixtures | Messages | Characters | Estimated tokens |
| --- | ---: | ---: | ---: | ---: |
| Without BDD | 1 | 15 | 2903 | 657 |
| With BDD | 1 | 9 | 2743 | 532 |

| Comparison | Estimated token delta | Percentage delta |
| --- | ---: | ---: |
| With BDD vs without BDD | -125 | -19.03% |

This means the checked-in with-BDD transcript fixture uses 125 fewer estimated tokens than the without-BDD fixture for the same target coverage. The estimate is deterministic and local; it is not a provider billing measurement.

## Dependency Boundaries

Allowed direction:

```text
apps/* -> packages/domain/* -> packages/shared/*
apps/* -> packages/shared/*
```

Rules:

- Shared packages must not import from apps.
- Domain packages must not import from apps.
- Reddit-specific metadata belongs in `packages/domain/reddit` or Reddit apps.
- Ops dashboard metadata belongs in `packages/domain/ops-dashboard` or the ops dashboard app.
- Domain-agnostic helpers belong in `packages/shared/*`.
- Metrics contracts should remain dependency-light.
- Transcript token-estimation logic belongs in `packages/shared/metrics`.

## Deferred Work

- live Reddit smoke tests
- AI provider integration
- semantic repair
- reporting dashboards
- CI pipeline
