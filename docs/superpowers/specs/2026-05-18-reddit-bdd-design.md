# Reddit BDD Milestone Design

## Goal

Add the next milestone for **Agentic E2E Lab**: a reusable BDD testing layer with a real Reddit BDD app that supports both deterministic local execution and explicit live Reddit smoke execution.

This milestone should extend the current raw Playwright scaffold without introducing semantic memory, repair logic, AI-provider integrations, or reporting systems.

## Primary User

The primary user is the repository owner experimenting locally with different E2E authoring styles.

The BDD layer should make it easy to express Reddit search behavior in Gherkin while keeping deterministic local verification separate from best-effort live smoke coverage.

## Selected Approach

Use a **shared BDD support package plus a dedicated Reddit BDD app**:

```text
apps/
  reddit-e2e-bdd/

packages/
  shared/
    bdd/
```

This approach was selected over an app-only Cucumber integration because future BDD apps should be able to reuse the same World, hooks, and runner setup. It was selected over a more ambitious framework-first platform because this milestone should stop at reusable execution support and avoid speculative metrics, reporting, or plugin layers.

## Architecture

The milestone introduces one reusable BDD runtime package and one Reddit-specific BDD app.

- `packages/shared/bdd` contains domain-agnostic Cucumber and Playwright support.
- `apps/reddit-e2e-bdd` contains Reddit-specific feature files and step definitions.
- `packages/domain/reddit` continues to own Reddit metadata such as scenarios, URLs, and locator hints.
- `packages/shared/playwright` continues to own generic browser helpers.

The design keeps reusable test-execution plumbing separate from Reddit-specific behavior while mirroring the existing deterministic-versus-smoke split already established for the raw Playwright app.

## Project Responsibilities

### `packages/shared/bdd`

Owns reusable BDD runtime support.

Initial responsibility:

- define a typed Cucumber World for Playwright-backed tests
- provide hooks for browser and page lifecycle setup/teardown
- provide mode-aware setup for deterministic local and live Reddit runs
- expose small domain-agnostic support helpers through `src/index.ts`
- keep Reddit-specific selectors, feature text, and business steps out of the package

This package may depend on `@shared/playwright` for generic browser helpers. It must not depend on `@domain/reddit` or any app package.

### `apps/reddit-e2e-bdd`

Owns the Reddit-specific BDD application.

Initial responsibility:

- define Reddit feature files in Gherkin
- implement Reddit-specific step definitions
- provide deterministic local execution targets
- provide explicit live Reddit smoke execution targets
- reuse shared/domain packages instead of duplicating browser or metadata logic

The app may import `@shared/bdd`, `@shared/playwright`, `@shared/metrics`, and `@domain/reddit`.

## Dependency Boundaries

Allowed dependency direction:

```text
apps/reddit-e2e-bdd
  -> packages/shared/bdd
  -> packages/domain/reddit
  -> packages/shared/playwright
  -> packages/shared/metrics

packages/shared/bdd
  -> packages/shared/playwright
  -> packages/shared/metrics (optional, only if a tiny shared type need emerges)
```

Detailed rules:

- `apps/reddit-e2e-bdd` owns Gherkin and Reddit-specific steps.
- `packages/shared/bdd` owns reusable World/setup/hook utilities only.
- `packages/shared/bdd` must not embed Reddit-specific selectors, scenarios, or URLs.
- `packages/domain/reddit` remains descriptive metadata, not BDD runtime code.
- shared packages must not import from apps.
- domain packages must not import from apps.

If new Nx tags are needed, add only the minimum required for the BDD package and app while preserving the existing shared/domain/app boundaries.

## Execution Model

The BDD app should mirror the raw app's split between deterministic and smoke execution.

Expected command shape:

```text
pnpm run e2e:bdd
pnpm run e2e:bdd:smoke
```

The deterministic BDD command should:

- run only local, reproducible scenarios
- avoid external network access
- load synthetic/local Reddit-like HTML content
- pass reliably in normal verification flows

The smoke BDD command should:

- run explicit live Reddit scenarios only
- be documented as best-effort
- tolerate failure due to UI drift, anti-bot behavior, consent prompts, network issues, or rate limiting

This preserves a clean reliability boundary: deterministic BDD proves the framework works, while live smoke BDD gives optional real-world signal.

## Feature and Step Structure

`apps/reddit-e2e-bdd` should include:

- `features/` for Gherkin feature files
- `steps/` for Reddit-specific step definitions
- support or config files needed to bind Cucumber to the shared BDD World

Initial scenario coverage should stay narrow:

- one deterministic local search flow against synthetic content
- one live Reddit smoke search flow for the same basic intent

Feature wording may overlap across modes, but mode-sensitive behavior should be isolated through tags, hooks, config, or runner targets rather than mixing fragile live behavior into deterministic runs.

## Root Tooling and Documentation

The workspace should be updated so the new package and app participate in:

- `pnpm run typecheck`
- `pnpm run build`
- `pnpm run lint`
- `pnpm run e2e:bdd`
- `pnpm run e2e:bdd:smoke`

README should be updated to explain:

- what the BDD app is for
- the deterministic versus smoke split
- the new commands
- that smoke BDD is best-effort only

The existing raw app remains in place. This milestone adds a parallel BDD path; it does not replace the raw Playwright app.

## Testing Strategy

This milestone should verify both framework wiring and user-facing BDD authoring.

Deterministic verification should prove:

- Cucumber runs under Nx/pnpm in the monorepo
- the shared BDD World and hooks work
- Reddit step definitions can reuse workspace packages
- local feature execution is stable and network-free

Live smoke verification should prove:

- the BDD app can target live Reddit explicitly
- the same general search scenario can be exercised through Gherkin
- failures surface with best-effort context rather than pretending to be deterministic

## Success Criteria

The milestone is complete when:

- Nx recognizes a new `reddit-e2e-bdd` app and a new shared BDD package.
- the BDD package exposes a clean public API through `src/index.ts`.
- deterministic local BDD runs pass reliably.
- live Reddit BDD smoke can be run explicitly and is documented as best-effort.
- typecheck, build, and lint cover the new package and app.
- the design keeps reusable BDD runtime support out of the Reddit domain package.
- no semantic-memory, semantic-repair, AI-provider, token-tracking, or reporting subsystems are introduced.

## Explicitly Out Of Scope

Do not implement these in this milestone:

- semantic memory
- semantic repair
- AI-provider integration
- token accounting
- reporting dashboards
- generic plugin architecture
- cross-domain BDD apps beyond Reddit
- replacing or removing `apps/reddit-e2e-raw`
- converting live smoke tests into required deterministic verification

These remain later milestones after the reusable BDD foundation is stable.

## Future Expansion Path

After this milestone, the project can grow incrementally:

1. Add semantic-memory-aware BDD execution.
2. Add semantic repair interfaces.
3. Add AI-provider abstractions and token tracking.
4. Add structured reporting and dashboards.
5. Reuse the shared BDD layer for additional target domains.
