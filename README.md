# Agentic E2E Lab

A local-first research workspace for controlled experiments in AI-assisted end-to-end test authoring.

## Research Question

The primary experiment tests this hypothesis:

> Providing complete BDD scenarios reduces the tokens an agent needs to produce a behaviorally complete E2E test suite.

This repository does not assume that the hypothesis is true. A complete experiment may support it, contradict it, produce mixed evidence, or remain inconclusive.

The controlled variables are the subject snapshot, Codex model and reasoning level, permissions, task wording, generated-test path, repair feedback, trial count, and hidden quality oracle. The experimental condition changes only whether the task includes a complete Gherkin feature.

## Experimental Subjects

- `apps/ops-dashboard` — complex Vite/React incident-response workspace
- `apps/tempo-marketing` — simple Vite/React marketing site with Home, Products, Pricing, and Contact routes

Both subjects are deterministic and local. They use seeded content and avoid external network requests, login, cookies, analytics, and third-party assets.

The experiment runs three trials with BDD and three without BDD for each subject: 12 independent trials in total. Every trial may use one authoring turn and up to two evaluator-guided repair turns.

## Quality-Adjusted Token Measurement

The primary metric is **tokens to qualification**, not tokens from an arbitrary single response.

A generated Playwright suite qualifies only when it:

1. changes only the allowed generated-test path;
2. passes against the correct application;
3. kills every hidden behavior mutation for that subject; and
4. does not inspect source files, run subprocesses, call external services, or use skipped/focused tests to game the evaluator.

Provider-reported input and output tokens are summed across every attempted turn. Cached-input and reasoning-output counts are reported separately rather than double-counted. Failed trials retain `tokensSpent` but have no `tokensToQualification`.

Comparative medians and effect sizes are produced only when all 12 trials qualify. With three repetitions per condition and subject, conclusions are descriptive rather than claims of statistical significance or universal causation.

## Projects

- `apps/agent-benchmark` — isolated subject exporter, Codex runner, repair loop, mutation evaluator, and research report generator
- `apps/token-benchmark` — illustrative deterministic transcript-fixture estimator
- `apps/ops-dashboard` — complex benchmark subject and deterministic reference tests
- `apps/tempo-marketing` — simple four-page benchmark subject and deterministic reference tests
- `apps/reddit-e2e-raw` — deterministic Reddit-like local page plus optional live smoke coverage
- `packages/shared/playwright` — domain-agnostic Playwright helpers
- `packages/shared/metrics` — metric contracts, fixture token estimation, and experiment calculations
- `packages/domain/ops-dashboard` — neutral Ops data and locator metadata
- `packages/domain/tempo` — neutral Tempo content, pricing, routes, and locator metadata
- `packages/domain/reddit` — Reddit domain metadata

BDD features, evaluator mutations, reference tests, and benchmark prompts are excluded from the neutral repositories shown to experimental agents.

## Commands

```bash
pnpm install --reporter=silent
pnpm run typecheck
pnpm run lint
pnpm run build
pnpm run test
pnpm run e2e
pnpm run e2e:smoke
pnpm run benchmark:tokens
pnpm run benchmark:agents -- --dry-run
pnpm run benchmark:agents -- --confirm-spend
```

- `typecheck`, `lint`, and `build` run across all Nx projects.
- `test` runs deterministic token and agent-benchmark unit tests.
- `e2e` runs local Reddit-like, Ops Dashboard, and Tempo reference Playwright suites.
- `e2e:smoke` runs best-effort live Reddit coverage and is not required deterministic evidence.
- `benchmark:agents -- --dry-run` validates prompt parity, subject isolation, test discovery, reference suites, and every mutation without model calls.
- `benchmark:agents -- --confirm-spend` performs the guarded 12-trial Codex experiment and consumes Codex usage.

Run the deterministic checks and dry run before starting paid trials. Raw prompts, JSONL, generated tests, stderr, and evaluator logs remain local under `.context/agent-benchmark/`. Only a complete sanitized summary may be written under `docs/benchmarks/bdd-token-efficiency/`.

## Illustrative Fixture Benchmark

`pnpm run benchmark:tokens` reads curated transcript fixtures from `apps/token-benchmark/fixtures`, applies a deterministic local estimator, and writes `.context/token-benchmark/latest.json` plus `.context/token-benchmark/latest.md`.

The current fixture result estimates:

| Variant | Fixtures | Messages | Characters | Estimated tokens |
| --- | ---: | ---: | ---: | ---: |
| Without BDD | 1 | 15 | 2903 | 657 |
| With BDD | 1 | 9 | 2743 | 532 |

That 19.03% fixture delta is illustrative only. The transcripts are curated, the counts are local estimates, and the result is not evidence that BDD reduces real agent usage. The controlled agent experiment is the evidentiary path.

## Verdict Rules

- **Supports hypothesis:** every trial qualifies and BDD lowers median tokens to qualification on both subjects.
- **Mixed evidence:** every trial qualifies but BDD lowers the median on only one subject.
- **Inconclusive:** any trial fails to qualify or a runner failure prevents a complete comparison.
- **Does not support hypothesis:** every trial qualifies and BDD has equal or higher medians on both subjects.

## Dependency Boundaries

Allowed direction:

```text
apps/* -> packages/domain/* -> packages/shared/*
apps/* -> packages/shared/*
```

Shared and domain packages must not import applications. Domain-specific UI metadata belongs in the relevant domain package or app; benchmark-only BDD and oracle material stays in `apps/agent-benchmark`.

## Deferred Work

- larger trial counts and inferential statistics
- additional website subjects
- live-site benchmark subjects
- semantic repair
- reporting dashboards
- CI execution of paid trials
