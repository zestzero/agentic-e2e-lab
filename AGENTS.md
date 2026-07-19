# Agent Instructions

## Repo Purpose

Agentic E2E Lab is a local-first research workspace for experimenting with AI-assisted end-to-end testing strategies.

The current checked-in milestone is intentionally small: it provides an Nx + pnpm TypeScript monorepo, one deterministic Reddit-like Playwright app, reusable Playwright helpers, lightweight metric contracts, and Reddit domain metadata. Keep new work incremental and tied to an explicit milestone or user request.

## Architecture

The repo is organized around runnable experiment apps and reusable packages:

- `apps/reddit-e2e-raw` owns the current runnable Playwright E2E app.
- `packages/shared/playwright` owns domain-agnostic Playwright helpers.
- `packages/shared/metrics` owns lightweight metric and result TypeScript contracts.
- `packages/domain/reddit` owns Reddit-specific URLs, scenarios, locator hints, and metadata.
- `docs/superpowers/specs` and `docs/superpowers/plans` contain milestone designs and implementation plans.

Current path aliases live in `tsconfig.base.json`:

- `@shared/playwright`
- `@shared/metrics`
- `@domain/reddit`

Add new aliases only when the corresponding package exists.

## Dependency Rules

Allowed direction:

```text
apps/* -> packages/domain/* -> packages/shared/*
apps/* -> packages/shared/*
```

Rules:

- Apps may import domain and shared packages.
- Shared packages must not import from apps.
- Domain packages must not import from apps.
- Reddit-specific selectors, scenarios, URLs, and labels belong in `packages/domain/reddit` or Reddit apps.
- Domain-agnostic browser utilities belong in `packages/shared/playwright`.
- Metric/result contracts should stay dependency-light in `packages/shared/metrics`.
- Do not move behavior into `packages/shared/*` unless it is genuinely reusable across domains.

## Testing Model

Deterministic local tests are the default verification path.

- `pnpm run e2e` runs local Playwright tests only.
- Local tests should use synthetic HTML, stable locators, and no external network dependency.
- Live Reddit coverage is explicit smoke coverage only.
- `pnpm run e2e:smoke` may fail because of Reddit UI changes, network behavior, anti-bot behavior, consent prompts, or rate limiting.
- Do not make live Reddit smoke tests part of required deterministic validation unless the user explicitly changes that policy.

## Commands

Use these root commands unless a task needs a narrower Nx target:

```bash
pnpm install --reporter=silent
pnpm run typecheck
pnpm run lint
pnpm run build
pnpm run e2e
pnpm run e2e:smoke
```

Useful narrower commands:

```bash
pnpm exec nx typecheck <project>
pnpm exec nx lint <project>
pnpm exec nx build <project>
pnpm exec nx e2e reddit-e2e-raw
pnpm exec nx e2e:smoke reddit-e2e-raw
```

## Agent Workflow

Before changing architecture, read the relevant docs and project configs:

- `README.md`
- `nx.json`
- `tsconfig.base.json`
- the affected `project.json`
- the relevant file under `docs/superpowers/specs` or `docs/superpowers/plans`

When editing:

- Prefer existing Nx project patterns over new tooling.
- Keep changes scoped to the requested milestone or bug.
- Update README or docs when commands, behavior, boundaries, or project responsibilities change.
- Add or update deterministic tests for behavior changes when practical.
- Treat live smoke tests as optional signal, not proof of correctness.
- Preserve public exports through each package's `src/index.ts`.
- Do not introduce AI providers, semantic memory, semantic repair, dashboards, reporting systems, or new apps unless the user explicitly asks for that milestone.

## Branch And Worktree Notes

This Conductor workspace currently tracks the repo state at `origin/main` on branch `conductor-local-settings`.

There may be a separate local branch or worktree named `reddit-bdd-milestone` containing BDD milestone work. Do not assume that work is part of the current branch. Only merge, port, or base new changes on it when the user explicitly asks.

The `.conductor/` directory is local workspace configuration. Do not treat it as application source.
