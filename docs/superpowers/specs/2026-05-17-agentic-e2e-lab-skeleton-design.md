# Agentic E2E Lab Skeleton Design

## Goal

Build the first milestone of **Agentic E2E Lab** as a minimal reusable local framework scaffold for AI-assisted end-to-end testing experiments.

This milestone establishes the monorepo foundation, core package boundaries, and one deterministic Playwright app shell. It does not implement the full research platform yet.

## Primary User

The primary user is the repository owner working locally. The scaffold should be easy to understand, extend, and iterate on without requiring CI, external services, paid LLMs, or live Reddit automation.

## Selected Approach

Use **Nx + pnpm workspaces** from the start and create a small set of real, buildable TypeScript projects:

```text
apps/
  reddit-e2e-raw/

packages/
  shared/
    playwright/
    metrics/
  domain/
    reddit/
```

This approach was selected over a library-only skeleton because it proves app-to-package wiring with a runnable Playwright test. It was selected over a full research scaffold because the first milestone should avoid empty placeholder packages and keep future architecture flexible.

## Architecture

The repository separates reusable infrastructure from experiment-specific apps.

- `apps/*` contains runnable experiment applications.
- `packages/shared/*` contains reusable, domain-agnostic infrastructure.
- `packages/domain/*` contains target-domain knowledge such as selectors, scenarios, and domain metadata.

For milestone one, only the raw Reddit app exists. BDD, semantic memory, semantic repair, AI providers, token tracking, reporting, and dashboards remain deferred.

## Project Responsibilities

### `packages/shared/metrics`

Owns shared TypeScript contracts for future telemetry and test-result events.

Initial responsibility:

- define minimal run/result metric types
- expose public types from `src/index.ts`
- remain dependency-light

It must not import from apps, domain packages, or other shared packages unless a future design explicitly requires it.

### `packages/shared/playwright`

Owns reusable Playwright utilities.

Initial responsibility:

- expose small helper functions for deterministic tests
- provide a stable public API through `src/index.ts`
- avoid Reddit-specific selectors or scenarios

It may depend on `@shared/metrics` later if browser actions emit structured metrics, but that is not required for milestone one.

### `packages/domain/reddit`

Owns Reddit-specific metadata.

Initial responsibility:

- define a minimal Reddit scenario fixture
- define locator hints or semantic labels for future Reddit tests
- expose public values and types from `src/index.ts`

It should not contain Playwright runtime helpers. It describes the Reddit domain; it does not execute tests.

### `apps/reddit-e2e-raw`

Owns the first runnable app.

Initial responsibility:

- include one deterministic Playwright placeholder test
- use local HTML via `page.setContent(...)`
- import from at least one shared/domain package to prove workspace alias wiring
- avoid live Reddit network access

## Dependency Boundaries

Allowed dependency direction:

```text
apps/reddit-e2e-raw
  -> packages/domain/reddit
  -> packages/shared/playwright
  -> packages/shared/metrics
```

Detailed rules:

- `apps/reddit-e2e-raw` may import `@domain/reddit`, `@shared/playwright`, and `@shared/metrics`.
- `packages/domain/reddit` may import `@shared/metrics` later if it needs shared type contracts.
- `packages/shared/playwright` may import `@shared/metrics` later if it emits structured events.
- `packages/shared/metrics` should not import from other workspace packages.
- Shared packages must not import from apps.
- Domain packages must not import from apps.
- Reddit-specific behavior must not live in `packages/shared/*`.

Boundary enforcement should use TypeScript path aliases and Nx project tags. If linting is configured in milestone one, add Nx module-boundary rules for these tags:

- `scope:app`
- `scope:shared`
- `scope:domain`
- `type:e2e`
- `type:util`
- `domain:reddit`

## Root Tooling

The root workspace should include:

- `package.json` with scripts for installable local development
- `pnpm-workspace.yaml` with app and package globs
- `nx.json` with target defaults
- `tsconfig.base.json` with strict TypeScript settings and path aliases
- `.gitignore` for dependencies, build outputs, Playwright artifacts, and generated reports
- `README.md` explaining the milestone scope and commands

Expected root scripts:

```text
pnpm run typecheck
pnpm run build
pnpm run e2e
```

## Path Aliases

Use clean import aliases for the initial projects:

```json
{
  "@shared/playwright": ["packages/shared/playwright/src/index.ts"],
  "@shared/metrics": ["packages/shared/metrics/src/index.ts"],
  "@domain/reddit": ["packages/domain/reddit/src/index.ts"]
}
```

Future aliases for AI, token tracking, reporting, semantic memory, and semantic repair should be added only when those packages are introduced.

## Testing Strategy

Milestone one uses deterministic local testing only.

The placeholder Playwright test should:

- call `page.setContent(...)` with local HTML
- query stable local markup
- use at least one imported scenario or label from `@domain/reddit`
- optionally use one helper from `@shared/playwright`
- avoid `https://www.reddit.com`
- avoid external network, login, cookies, and anti-bot behavior

This proves the app, Playwright, TypeScript, pnpm workspace, Nx target, and path aliases work without flaky external dependencies.

## Success Criteria

The milestone is complete when:

- `pnpm install` works.
- Nx recognizes these projects:
  - `reddit-e2e-raw`
  - `shared-playwright`
  - `shared-metrics`
  - `domain-reddit`
- each package has a public `src/index.ts`.
- each package has package-level TypeScript config.
- TypeScript path aliases resolve.
- the app imports at least one workspace package.
- `pnpm run typecheck` passes.
- `pnpm run build` passes or all buildable library targets pass if the app has no build target.
- `pnpm run e2e` runs the deterministic Playwright placeholder test without network access.
- README documents project purpose, commands, package responsibilities, dependency boundaries, and deferred work.

## Explicitly Out Of Scope

Do not implement these in milestone one:

- real Reddit browser automation
- `apps/reddit-e2e-bdd`
- `apps/reddit-e2e-bdd-memory`
- `packages/shared/ai`
- `packages/shared/token-tracker`
- `packages/shared/reporting`
- `packages/shared/semantic-memory`
- `packages/shared/semantic-repair`
- Grafana dashboards
- Allure reports
- CI pipeline
- paid or live LLM provider integration
- vector database persistence
- MCP integration

These belong in later milestones after the repository skeleton is stable.

## Future Expansion Path

After milestone one, the project can grow incrementally:

1. Add a real but optional Reddit smoke test marked separately from deterministic tests.
2. Add the BDD app and Cucumber/Gherkin support.
3. Add semantic memory and repair interfaces.
4. Add AI provider abstractions and token tracking.
5. Add reporting exports and dashboards.
6. Add additional target domains such as GitHub or Shopify.

Each future milestone should introduce only the packages needed for that capability.
