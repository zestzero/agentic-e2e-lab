# Complex Website BDD Token Benchmark Implementation Plan

## Steps

1. Add `@domain/ops-dashboard` metadata package with deterministic data, locators, scenarios, and BDD text.
2. Add `apps/ops-dashboard` as a Vite + React TypeScript app using the domain package.
3. Add deterministic Playwright tests for dashboard metrics, filtering, incident detail selection, and escalation validation.
4. Extend `packages/shared/metrics` with token benchmark fixture types, validation, and deterministic estimation helpers.
5. Add `apps/token-benchmark` CLI, checked-in transcript fixtures, Markdown report rendering, and Node test coverage.
6. Update root scripts, path aliases, and README command documentation.
7. Verify with install, typecheck, lint, build, deterministic E2E, token benchmark tests, and the benchmark CLI.
