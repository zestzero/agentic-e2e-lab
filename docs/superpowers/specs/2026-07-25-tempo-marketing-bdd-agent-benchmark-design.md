# Tempo Marketing BDD Agent Benchmark Design

## Summary

Add a deterministic four-page Tempo productivity marketing site and a reproducible paired-agent benchmark. The benchmark runs the same Codex test-authoring task three times with one complete BDD feature and three times with no BDD, then compares provider-reported token usage only after generated suites pass the correct site and kill every required behavior mutation.

The implementation starts on branch `tempo-marketing-bdd-benchmark`, created from the latest `origin/main`.

## Tempo Website

`apps/tempo-marketing` is a Vite, React, and TypeScript app with distinct client routes:

- `/` renders the hero, social proof, and an “Explore products” CTA that navigates to `/products`.
- `/products` renders Plan, Focus, and Review tabs; selecting Focus updates the active state, heading, and product copy.
- `/pricing` renders Starter, Team, and Studio plans; switching from monthly to annual updates every displayed price and reveals the savings message.
- `/contact` renders a demo-request form; empty or invalid submission shows accessible field errors, while valid local input produces a deterministic confirmation without network access.

A shared header links all four routes and exposes the active route accessibly. Unknown routes render a local not-found view. The visual direction is the approved Tempo concept: warm off-white background, orange accent, approachable typography, rounded UI, and simple product illustrations built with CSS rather than external image requests.

`packages/domain/tempo` owns deterministic product copy, prices, form options, route metadata, and locator IDs. It must not contain or export the BDD feature, benchmark prompts, oracle mutations, or reference tests.

## Benchmark Isolation And Execution

Add `apps/agent-benchmark` as an opt-in local runner. It exports an allowlisted subject snapshot into `.context/agent-benchmark/seed`, containing only the neutral root tooling, Tempo app, Tempo domain package, shared Playwright package, and a generated subject README/AGENTS file. It excludes benchmark code, the BDD feature, oracle mutations, reference tests, existing benchmark results, and repository history, then initializes a new clean Git repository.

The runner creates six independent trial repositories from that seed:

- `with-bdd-1` through `with-bdd-3`
- `without-bdd-1` through `without-bdd-3`

Both conditions receive the same goal, output path, constraints, and verification instructions. The without-BDD prompt asks Codex to inspect the subject and write comprehensive Playwright coverage for all four pages. The with-BDD prompt appends one complete Gherkin feature containing the approved Home, Products, Pricing, Contact, shared-navigation, and not-found scenarios. No BDD text is discoverable inside the subject repository.

Each trial runs non-interactively with the installed Codex CLI using:

- `codex exec --json --ephemeral`
- model `gpt-5.6-sol`
- `model_reasoning_effort="medium"`
- `--ignore-user-config`
- `--sandbox workspace-write`

The runner captures stdout JSONL, stderr, exit status, CLI version, prompt hash, subject commit, condition, trial number, wall time, and the `turn.completed.usage` fields. Raw artifacts and trial repositories remain gitignored under `.context/agent-benchmark/`.

The runner must require an explicit `--confirm-spend` flag before making any model calls. Trials run sequentially in a fixed interleaved order to avoid concurrent edits and reduce ordering bias. A failed Codex invocation is recorded and does not stop later trials.

## Correctness Oracle

Agents may add or edit only Playwright spec files under `apps/tempo-marketing/src/tests/agent/`. A trial is invalid if it changes application code, configuration, manifests, lockfiles, or any other path.

For each compliant trial, the evaluator:

1. Runs the generated suite against the correct site; every test must pass.
2. Applies each hidden mutation independently, reruns the complete generated suite, and restores the correct source before the next mutation.
3. Counts a mutation as killed when the baseline-passing suite exits nonzero against that mutation.

The five required mutations are:

1. Home CTA no longer navigates to `/products`.
2. Selecting the Focus product tab no longer updates its content and active state.
3. Annual billing no longer updates plan prices or shows savings.
4. Invalid contact submission no longer exposes validation errors.
5. Valid contact submission no longer shows the success confirmation.

A trial qualifies only when its baseline passes and it kills all five mutations. The reference Playwright suite, stored outside the exported subject, must itself pass the correct site and kill every mutation before agent trials can run.

## Results And Interfaces

Add the root command:

```bash
pnpm run benchmark:agents:tempo -- --confirm-spend
```

The runner supports `--dry-run` to build the subject, render both prompts, validate isolation, and execute the reference oracle without model calls.

Public result types include:

- `AgentBenchmarkCondition = 'with-bdd' | 'without-bdd'`
- `CodexUsage` with input, cached-input, output, and reasoning-output token counts
- `MutationResult` with mutation ID, killed status, exit status, and duration
- `AgentTrialResult` with configuration metadata, compliance, baseline result, mutation results, usage, and qualification
- `AgentBenchmarkSummary` with per-condition trial results, qualified counts, medians, and comparison status

The primary token total is `input_tokens + output_tokens`; cached input and reasoning output remain separately reported components and are not added again. Medians are computed across the three trials per condition. A token winner is reported only when all three trials in both conditions qualify; otherwise the summary reports the incomplete condition without drawing a token conclusion.

Raw output is written below `.context/agent-benchmark/runs/`. Sanitized `latest.json` and `latest.md` summaries are committed under `docs/benchmarks/tempo-marketing/`; they contain no transcript text, reasoning text, command output, credentials, home-directory paths, or temporary workspace paths.

## Verification

Deterministic required checks:

- Tempo unit/type/build/lint targets pass.
- Reference Playwright tests cover all routes, the four core flows, shared navigation, and not-found behavior.
- Every hidden mutation is killed by the reference suite.
- Benchmark runner tests validate prompt parity, subject isolation, diff enforcement, JSONL usage parsing, median calculation, qualification rules, report sanitization, malformed event handling, and partial-run reporting.
- `pnpm run benchmark:agents:tempo -- --dry-run` completes without network or model calls.
- Root `typecheck`, `lint`, `build`, `test`, and deterministic `e2e` include the new projects where appropriate.

Real six-trial execution is opt-in because it consumes Codex usage. Its sanitized summary is generated only after the deterministic checks pass.

## Assumptions

- The four URLs are React client routes rather than separate HTML documents.
- The current local Codex baseline is `gpt-5.6-sol` with medium reasoning.
- Three trials per condition are sufficient for this milestone.
- Both conditions use the same subject snapshot and differ only by the appended BDD feature.
- No live services, external images, analytics, form submission, AI provider SDK, semantic repair, or reporting dashboard are introduced.
