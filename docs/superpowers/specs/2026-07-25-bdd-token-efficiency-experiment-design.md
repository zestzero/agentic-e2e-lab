# BDD Token-Efficiency Experiment Design

## Summary

Turn Agentic E2E Lab into a controlled experiment testing this hypothesis:

> Providing complete BDD scenarios reduces the tokens an agent needs to produce a behaviorally complete E2E test suite.

The experiment uses two contrasting deterministic subjects: the existing complex Ops Dashboard and a new simple four-page Tempo marketing site. For each subject, Codex performs three independent test-authoring trials with BDD and three without BDD. The primary outcome is provider-reported tokens required to reach the same hidden correctness standard, including repair turns.

The report must follow the evidence. It may support, contradict, or find mixed/inconclusive evidence for the hypothesis; it must not assume that BDD wins.

Implementation starts on branch `tempo-marketing-bdd-benchmark`, created from the latest `origin/main`.

## Experimental Subjects

### Ops Dashboard

Retain the existing deterministic incident-response application as the complex subject. Its benchmark scope is the current four workflows: metrics, incident filtering, incident selection, and escalation validation/confirmation.

Remove exported BDD and workflow-scenario metadata from the agent-visible Ops Dashboard subject. The BDD text becomes a benchmark-only prompt fixture so the without-BDD condition cannot discover it while exploring the repository. The incident-selection scenario must select `Search indexing backlog`, not the already-selected default incident. Existing deterministic reference tests remain in the main repository but are excluded from exported trial repositories.

### Tempo Marketing

Add `apps/tempo-marketing` as a Vite, React, and TypeScript application with four client routes:

- `/` renders hero content and an “Explore products” CTA that navigates to `/products`.
- `/products` renders Plan, Focus, and Review tabs; selecting Focus updates the active state, heading, and copy.
- `/pricing` renders Starter, Team, and Studio plans; annual billing updates every price and reveals a savings message.
- `/contact` renders a local demo-request form; invalid submission exposes accessible errors and valid input produces a deterministic confirmation.

A shared header links all routes and marks the active route accessibly. Unknown routes render a local not-found view. The approved visual direction uses warm off-white surfaces, orange accents, rounded UI, approachable typography, and CSS-built decoration without external requests.

`packages/domain/tempo` owns deterministic product copy, prices, form options, route metadata, and locator IDs. It must not export BDD, evaluator mutations, prompts, or reference-test content.

## Controlled Agent Runs

Add `apps/agent-benchmark` as an opt-in local experiment runner. For each subject it creates an allowlisted neutral snapshot containing only the application, required domain/shared packages, root tooling, and neutral subject instructions. Benchmark code, prompt fixtures, mutations, reference tests, reports, repository history, and the other subject are excluded. Each snapshot is initialized as a new clean Git repository.

The experiment contains 12 independent trials:

| Subject | Without BDD | With BDD |
| --- | ---: | ---: |
| Ops Dashboard | 3 | 3 |
| Tempo Marketing | 3 | 3 |

Both conditions receive identical goals, constraints, allowed output paths, model configuration, and verification instructions. The without-BDD prompt asks Codex to explore the codebase and write comprehensive Playwright coverage. The with-BDD prompt appends one complete Gherkin feature for that subject. Prompt parity tests verify that the BDD block is the only condition-specific task content.

Trials run sequentially in a deterministic interleaved order. Each starts with:

- `codex exec --json`
- model `gpt-5.6-sol`
- `model_reasoning_effort="medium"`
- `--ignore-user-config`
- `--sandbox workspace-write`

Session persistence is required because repair turns use `codex exec resume <thread-id>`. The runner captures the complete JSONL stream under `.context`; Codex also retains its normal local session rollout so the thread can be resumed. The benchmark never copies authentication files or exposes a custom `CODEX_HOME` to subject commands.

The runner records CLI version, model configuration, subject commit, prompt hash, condition, trial number, JSONL usage events, wall time, exit status, and evaluator results. It requires `--confirm-spend` before any model call. A failed trial is recorded without stopping later trials.

## Tokens-To-Qualification Protocol

Each trial receives one initial authoring turn and at most two repair turns, for a maximum of three turns.

After each turn, the evaluator checks path compliance, runs the suite against the correct application, and runs the hidden mutations. If the suite does not qualify and repair turns remain, the same Codex thread is resumed with deterministic evaluator feedback containing:

- whether unauthorized paths changed;
- baseline test command status and concise failure output;
- IDs and public behavior descriptions of mutations that survived.

Feedback must not include reference-test source, mutation patches, suggested assertions, or BDD syntax. Both conditions receive feedback generated by the same formatter. A condition that initially lacks a behavior may learn it during repair, but all tokens spent doing so count toward its result.

A trial stops when it qualifies, exhausts three turns, or encounters an unrecoverable runner failure. Token usage is summed across every turn attempted. The primary total is `input_tokens + output_tokens`; cached-input and reasoning-output counts remain reported components and are not added again.

## Hidden Quality Oracle

Agents may edit only Playwright specs under the subject’s configured generated-test directory. Unauthorized application, config, manifest, lockfile, or tooling changes invalidate the turn and are included in repair feedback.

A suite qualifies only when it passes the correct site and kills every mutation for its subject.

Tempo mutations:

1. Home CTA no longer navigates to `/products`.
2. Selecting Focus no longer updates product content and active state.
3. Annual billing no longer updates prices or shows savings.
4. Invalid contact submission no longer exposes validation errors.
5. Valid contact submission no longer shows confirmation.
6. Shared navigation no longer reaches the expected route or exposes its active state.
7. An unknown route no longer renders the local not-found view.

Ops Dashboard mutations:

1. Seeded operational metrics render incorrect values.
2. Search/status filtering no longer narrows incidents correctly.
3. Incident selection no longer updates the detail panel.
4. Empty escalation submission no longer shows required errors.
5. Valid escalation submission no longer shows confirmation.

Each mutation is applied independently after a passing baseline run and then fully restored. A mutation is killed only when the correct baseline passes, the mutant produces a Playwright assertion failure rather than an infrastructure failure, restoration hashes match, and a post-restoration baseline control passes. Before paid trials, subject-specific reference suites must pass their correct application and kill every mutation.

## Metrics And Conclusion Rules

Primary metric:

- tokens to qualification, summed across all attempted turns for a qualifying trial.

Secondary metrics:

- first-turn qualification rate;
- final qualification rate;
- turns to qualification;
- mutation score after each turn;
- input, cached-input, output, and reasoning-output tokens;
- wall-clock duration;
- generated test file and line counts;
- unauthorized-change count.

Every trial records tokens spent; failed trials have a null tokens-to-qualification value. The sanitized report shows every trial and per-condition spent-token distributions. Per-subject medians/deltas and their macro-average are computed only when all 12 trials qualify, so failed runs cannot be silently excluded from the comparison.

The experiment assigns exactly one verdict:

- **Supports hypothesis:** both subjects have equal final qualification rates, all six trials per condition qualify, and the with-BDD median tokens to qualification is lower for both subjects.
- **Mixed evidence:** all trials qualify, but BDD lowers the median tokens on only one of the two subjects.
- **Inconclusive:** either condition has a lower final qualification rate, fewer than all trials qualify, or runner failures prevent a complete comparison.
- **Does not support hypothesis:** all trials qualify and BDD produces equal or higher median tokens on both subjects.

With only three repetitions per condition per subject, results are descriptive rather than a claim of statistical significance. The summary reports absolute/percentage effects and consistency, not confidence intervals or universal causation.

## Interfaces And Outputs

Add the root commands:

```bash
pnpm run benchmark:agents -- --dry-run
pnpm run benchmark:agents -- --confirm-spend
```

`--dry-run` exports both neutral subjects, renders and parity-checks prompts, validates isolation, and exercises both reference mutation oracles without model calls.

Public types include:

- `AgentBenchmarkSubject = 'ops-dashboard' | 'tempo-marketing'`
- `AgentBenchmarkCondition = 'with-bdd' | 'without-bdd'`
- `ExperimentVerdict = 'supports-hypothesis' | 'mixed-evidence' | 'inconclusive' | 'does-not-support-hypothesis'`
- `CodexUsage` with input, cached-input, output, and reasoning-output token counts
- `MutationResult` with mutation ID, killed state, exit status, and duration
- `AgentTurnResult` with usage, compliance, baseline, mutation score, and feedback
- `AgentTrialResult` with configuration metadata, turns, qualification, and aggregate usage
- `AgentExperimentSummary` with subject/condition aggregates, effect sizes, and verdict

Raw JSONL, stderr, generated tests, evaluator logs, and temporary repositories remain gitignored under `.context/agent-benchmark/`. Sanitized `latest.json` and `latest.md` summaries are committed under `docs/benchmarks/bdd-token-efficiency/`. They contain no transcript/reasoning text, command output, credentials, home-directory paths, or temporary workspace paths.

The existing curated transcript estimator remains available but is labeled an illustrative fixture benchmark rather than evidence for the hypothesis. README reporting leads with the controlled experiment and clearly distinguishes estimated fixture tokens from provider-reported agent-run usage.

## Verification

Required deterministic checks:

- Both subject apps pass typecheck, lint, build, and deterministic reference Playwright tests.
- Each reference suite passes the correct app and kills every subject mutation.
- Subject exports contain no BDD, prompt, mutation, reference-test, report, or cross-subject files.
- Prompt parity tests prove that only the BDD block differs between conditions.
- Runner tests cover JSONL parsing, resumed-turn aggregation, repair feedback, path compliance, mutation restoration, qualification, median/macro-average calculations, verdict boundaries, sanitization, malformed events, and partial failures.
- `pnpm run benchmark:agents -- --dry-run` completes without model or external network calls.
- Root `typecheck`, `lint`, `build`, `test`, and deterministic `e2e` include the new or updated projects as appropriate.

Paid execution occurs only after deterministic verification and explicit `--confirm-spend`. The committed summary is updated from a complete 12-trial run, never from a partial run.

## Assumptions

- Three turns means one authoring turn plus at most two evaluator-guided repairs.
- Both conditions use the same subject snapshot and differ only by the appended BDD feature.
- Three repetitions per condition per subject are sufficient for an initial descriptive experiment.
- Tempo uses React client routes rather than separate HTML documents.
- Raw agent artifacts remain local; only sanitized numerical summaries are versioned.
- No live websites, external assets, analytics, form submission, semantic repair, AI provider SDK, or reporting dashboard are introduced.
