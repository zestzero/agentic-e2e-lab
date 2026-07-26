# BDD Token-Efficiency Experiment Implementation Plan

## Goal

Implement the approved two-subject experiment so a complete paid run can test whether BDD lowers provider-reported tokens to a behaviorally complete Playwright suite. Deterministic checks and a no-model dry run must pass before any paid Codex trials.

## 1. Add Experiment Contracts And Calculations

- Extend `packages/shared/metrics` with the approved subject, condition, verdict, usage, mutation, turn, trial, aggregate, and experiment-summary types.
- Add pure helpers to sum usage across repair turns, compute medians and per-subject percentage deltas, macro-average the two subject effects, and assign the four verdicts exactly as defined in the design.
- Keep existing fixture-estimation APIs backward compatible and export new contracts/helpers through `src/index.ts`.
- Add Node tests in the benchmark app for zero/one/three-turn aggregation, odd-sized medians, positive/negative/zero deltas, every verdict boundary, partial failures, and avoiding double-counting cached/reasoning component fields.

## 2. Build The Neutral Tempo Domain

- Add `packages/domain/tempo` using the existing domain-package Nx pattern.
- Define route metadata for Home, Products, Pricing, and Contact; deterministic Plan/Focus/Review copy; Starter/Team/Studio monthly and annual integer prices; annual savings copy; company-size options; and stable locator IDs.
- Export only neutral application data and types. Do not add BDD, scenario descriptions, prompts, mutation information, or test expectations.
- Add `@domain/tempo` to `tsconfig.base.json` and preserve the repository dependency direction.

## 3. Build The Four-Route Tempo App

- Add `apps/tempo-marketing` using the Ops Dashboard Vite/React/Nx structure and Playwright port `4318`.
- Implement a dependency-free History API router with real `/`, `/products`, `/pricing`, and `/contact` paths, same-origin link interception, `popstate` support, trailing-slash normalization, and a not-found fallback.
- Split mutation boundaries into the shared header plus Home, Products, Pricing, Contact, and Not Found page components.
- Implement accessible behavior:
  - Header links all routes and sets `aria-current="page"` only on the active route.
  - Home CTA navigates to Products.
  - Product buttons use tab semantics and update the active panel.
  - Pricing controls expose selected billing state and update all three prices plus savings.
  - Contact uses `noValidate`, field-level `aria-invalid`/`aria-describedby`, deterministic validation, and a local confirmation.
- Add responsive Tempo styling with no external fonts, images, services, or requests.
- Add seven reference Playwright tests, one for each Tempo mutation contract; keep them under `src/tests/reference` and reserve `src/tests/agent` for generated suites.

## 4. Prepare Both Subjects Without Leaking BDD

- Remove `opsDashboardFeature`, `opsDashboardScenarios`, and their BDD/scenario source files from `packages/domain/ops-dashboard`; preserve the historical BDD text only inside the existing illustrative transcript fixture and the new benchmark prompt fixture.
- Add benchmark-only Gherkin feature strings for Ops Dashboard and Tempo. Each feature must cover exactly the public behaviors evaluated by that subject’s mutations.
- Correct the Ops selection scenario to select `Search indexing backlog`, which differs from the default selected incident, then assert its detail content.
- Define a common task prompt and append the feature only for `with-bdd`; assert byte-for-byte parity of all preceding and following task text.
- Define a checked-in behavior matrix mapping every subject mutation to exactly one BDD scenario and one reference test.
- Define subject manifests containing generated neutral `package.json`, workspace/TypeScript/ESLint/AGENTS files, exact source directories/files to copy, generated-test path, reference-test path, E2E command, and mutation definitions. Generate a trial Playwright config that discovers only agent specs; keep the repository reference config separate.
- Ensure the Ops subject contains only Ops source/domain files and the Tempo subject contains only Tempo source/domain files. Neither exported subject may contain benchmark source, BDD, reference tests, the other subject, reports, `.context`, `.git` history, or the root repository README.

## 5. Implement Hidden Mutations And Reference Validation

- Represent each mutation as an exact single-occurrence text replacement against one mutation-focused source file. Fail before testing if the target occurs zero or multiple times.
- For every evaluation, save original file contents in memory, apply one mutation, run the generated or reference suite, and restore in `finally`; verify the worktree is byte-identical after restoration and run a final post-restoration baseline control.
- Add five Ops mutations for metrics, filtering, detail selection, invalid escalation, and valid escalation.
- Add seven Tempo mutations for Home CTA, Focus tab content/state, annual prices/savings, invalid contact validation, valid confirmation, shared navigation/active state, and not-found behavior.
- Use Playwright JSON results to distinguish assertion failures from evaluator/infrastructure failures. Count a mutation as killed only when the correct baseline passes, the mutant produces a real test failure, restoration hashes match, and the post-restoration control passes. Timeouts, web-server failures, malformed reports, and interrupted commands are evaluator errors rather than kills.
- Make dry-run execute both reference suites against both correct subjects and every mutation, failing unless all 12 mutations are killed.

## 6. Implement Isolated Subject Export And Compliance

- Export each subject into `.context/agent-benchmark/subjects/<subject>/` using an explicit allowlist and generated neutral root files; never clone or expose the monorepo Git history.
- Initialize the export as a new Git repository, install from the local pnpm store in offline mode, validate its deterministic baseline, and commit the neutral seed.
- Create each trial as a local clone of its subject seed and run an offline frozen install so all trials for a subject use the same lockfile and dependency versions.
- Record the seed commit and SHA-256 hashes of every tracked subject file.
- After each agent turn, use Git status/diff to reject changes outside `apps/<subject>/src/tests/agent/**/*.spec.ts`. Untracked output outside that path is also unauthorized.
- Reject generated suites that import filesystem/process/subprocess modules, read application source, use external network or Playwright request APIs, contain skipped/focused/fixme tests, or write outside their generated directory.
- Add isolation/compliance tests covering path traversal, symlinks, hidden files, renamed/deleted files, unauthorized config edits, valid generated tests, forbidden benchmark strings/content, source-reading suites, subprocesses, external requests, and skipped/focused tests.

## 7. Implement Codex Execution And Repair Turns

- Add a subprocess adapter that runs the installed Codex CLI sequentially with JSONL output, pinned `gpt-5.6-sol`, medium reasoning, ignored user config, and workspace-write sandboxing.
- Do not use `--ephemeral`: capture `thread.started.thread_id`, then resume that stored thread for up to two repairs. Use normal local Codex authentication/session storage; never copy auth files or set a subject-visible custom `CODEX_HOME`.
- Parse JSONL defensively and require one terminal turn event. Preserve raw stdout/stderr locally and extract provider usage only from `turn.completed`.
- After each turn, evaluate path compliance, baseline tests, and mutations. If unqualified and turns remain, render deterministic feedback containing compliance status, concise baseline failure, and survived mutation IDs/public descriptions—never patches, reference source, assertions, or BDD.
- Stop after qualification, three total turns, or unrecoverable failure. Sum usage and duration across all attempted turns.
- Require `--confirm-spend` before invoking Codex. Record a failed trial and continue the fixed interleaved schedule.
- Unit-test CLI argument construction, JSONL fragmentation/malformed lines, missing usage, failed turns, thread extraction, resume construction, feedback stability, stop conditions, and usage accumulation using a fake subprocess adapter.
- Before any paid call, preflight Node, pnpm, Codex CLI/version, authentication readiness, requested model/flag support, clean subject seeds, identical condition snapshot hashes, generated-test discovery, and both reference oracles. Fail before trial 1 when any prerequisite is unavailable.
- Use the exact opaque-path schedule below and record each ordinal position:
  1. Ops without BDD #1
  2. Tempo with BDD #1
  3. Ops with BDD #1
  4. Tempo without BDD #1
  5. Tempo without BDD #2
  6. Ops with BDD #2
  7. Tempo with BDD #2
  8. Ops without BDD #2
  9. Ops without BDD #3
  10. Tempo with BDD #3
  11. Ops with BDD #3
  12. Tempo without BDD #3

## 8. Generate Sanitized Research Reports

- Render raw run state under `.context/agent-benchmark/runs/<run-id>/`, including prompts, JSONL, stderr, generated tests, mutation logs, and machine-local metadata.
- Render sanitized `latest.json` and `latest.md` only after all 12 scheduled trials complete. Strip transcript/reasoning text, command output, credentials, absolute paths, workspace paths, and raw prompts.
- Store `tokensSpent` for every trial and nullable `tokensToQualification` only for qualified trials. Compute condition medians, deltas, and macro-average effects only when all 12 trials qualify; otherwise report spent-token distributions and the inconclusive verdict without a comparative effect.
- Report the hypothesis, model/CLI settings, subject seed hashes, every trial’s qualification/turn/token metrics, per-subject condition medians and deltas when valid, macro-average effect when valid, final qualification rates, and the exact verdict rationale.
- Do not render a token winner for incomplete evidence. Label three-run results descriptive and avoid statistical-significance or universal-causation language.
- Keep the existing transcript estimator working and relabel it in README/report text as an illustrative deterministic fixture comparison rather than experimental evidence.

## 9. Wire Commands, Documentation, And Verification

- Add the `agent-benchmark` Nx project with build, typecheck, lint, unit-test, dry-run, and paid benchmark targets.
- Add root commands:
  - `pnpm run benchmark:agents -- --dry-run`
  - `pnpm run benchmark:agents -- --confirm-spend`
- Extend root deterministic `e2e` to include Tempo and root `test` to include token/agent benchmark unit tests.
- Update README with the research hypothesis, subject table, controlled variables, tokens-to-qualification method, verdict meanings, safe command sequence, output locations, and the distinction between illustrative estimates and real-run evidence.
- Ignore `.superpowers/` and all raw `.context/agent-benchmark/` artifacts while retaining the existing local Conductor configuration untouched.
- Run, in order:
  1. `pnpm install --reporter=silent`
  2. `pnpm run typecheck`
  3. `pnpm run lint`
  4. `pnpm run build`
  5. `pnpm run test`
  6. `pnpm run e2e`
  7. `pnpm run benchmark:agents -- --dry-run`
- Do not run the 12 paid trials without a separate invocation containing `--confirm-spend`. Do not commit a placeholder or partial experimental summary.

## Completion Criteria

- Both deterministic subjects and all reference tests pass locally.
- Dry-run proves prompt parity, byte-identical condition snapshots, generated-test discovery, subject isolation, mutation restoration/control passes, and 12/12 reference mutation kills without model calls.
- Unit tests cover fairness, repair, aggregation, verdict, sanitization, and failure boundaries.
- The real benchmark command is guarded, pinned, resumable, and ready to produce a complete sanitized summary.
- Documentation cannot be read as claiming BDD saves tokens before a complete experiment supports that conclusion.
