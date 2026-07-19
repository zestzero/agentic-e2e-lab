# Complex Website BDD Token Benchmark Design

## Summary

Add a deterministic SaaS operations dashboard and a local transcript token benchmark that compares test-authoring conversations with and without a BDD spec. The milestone does not call AI providers. It uses checked-in transcript fixtures and a deterministic local estimator, then writes JSON and Markdown reports under `.context/token-benchmark/`.

## Architecture

- `packages/domain/ops-dashboard` owns seeded incidents, users, metrics, locator hints, workflow scenarios, and the BDD feature text.
- `apps/ops-dashboard` owns the Vite + React UI and Playwright tests. It imports domain metadata but keeps React and styling local to the app.
- `packages/shared/metrics` owns lightweight token-usage contracts and deterministic token-estimation helpers.
- `apps/token-benchmark` owns fixture IO, validation orchestration, report rendering, and the CLI entrypoint.

The dependency flow remains:

```text
apps/* -> packages/domain/* -> packages/shared/*
apps/* -> packages/shared/*
```

## Dashboard Behavior

The dashboard is a dense operations workspace, not a landing page. It includes sidebar navigation, seeded summary metrics, search and status filters, an incident table, a detail panel, role toggle, commander escalation form, validation messages, confirmation state, and an activity feed. All user-visible workflow data is deterministic and local.

## Benchmark Behavior

The benchmark reads transcript JSON fixtures from:

- `apps/token-benchmark/fixtures/without-bdd`
- `apps/token-benchmark/fixtures/with-bdd`

Each fixture contains full message roles, content, and optional names. The CLI validates fixture shape, verifies both variants exist, estimates tokens from all messages, and writes:

- `.context/token-benchmark/latest.json`
- `.context/token-benchmark/latest.md`

Token counts are local deterministic estimates for relative comparison only, not provider billing numbers.

## Testing

Dashboard Playwright coverage verifies seeded metrics, incident filtering, incident selection, and escalation validation plus confirmation. Benchmark tests verify fixture loading, malformed fixture rejection, JSON output with both variants and a delta, and Markdown comparison table rendering.
