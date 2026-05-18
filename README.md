# Agentic E2E Lab

A local-first research framework for experimenting with AI-assisted end-to-end testing strategies.

## Milestone 1 Scope

This repository currently provides a minimal Nx + pnpm TypeScript scaffold:

- `apps/reddit-e2e-raw` — deterministic local Playwright app shell
- `packages/shared/playwright` — reusable Playwright helpers
- `packages/shared/metrics` — shared metric contracts
- `packages/domain/reddit` — Reddit domain metadata

The first app does not automate live Reddit. It uses local HTML so the scaffold can be verified without network access, login, cookies, or anti-bot behavior.

## Commands

```bash
pnpm install --reporter=silent
pnpm run typecheck
pnpm run build
pnpm run lint
pnpm run e2e
pnpm run e2e:smoke
```

`pnpm run e2e` runs deterministic local tests only.

`pnpm run e2e:smoke` runs live Reddit smoke tests. Smoke tests are best-effort and may fail because of Reddit network behavior, anti-bot behavior, cookie/consent prompts, UI changes, or rate limiting.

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
- Domain-agnostic helpers belong in `packages/shared/*`.
- Metrics contracts should remain dependency-light.

## Deferred Work

- live Reddit smoke tests
- BDD app
- BDD + semantic memory app
- AI provider integration
- token tracking
- semantic repair
- reporting dashboards
- CI pipeline
