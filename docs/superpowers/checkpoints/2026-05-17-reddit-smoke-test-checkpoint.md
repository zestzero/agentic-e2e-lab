# Reddit Smoke Test Checkpoint

## Current Worktree

```text
/Users/zestzero/Documents/work-dir/agentic-e2e-lab/.worktrees/reddit-smoke-test
```

## Current Branch

```text
reddit-smoke-test
```

## Baseline Verification Already Run

These commands passed in the worktree before design started:

```bash
pnpm run typecheck
pnpm run build
pnpm run lint
pnpm run e2e
```

`pnpm run e2e` reported one passing deterministic Playwright test.

## User-Approved Direction

The next checkpoint is:

```text
Add a real but optional Reddit smoke test marked separately from deterministic tests.
```

The user selected:

- Add optional live Reddit smoke test.
- Trigger it only through a separate command such as `pnpm run e2e:smoke`.
- Test the Reddit search flow for the existing `Playwright testing` scenario.
- Treat smoke-test failures as best-effort signals, not default verification failures.

## Recommended Approach Approved

Use a separate smoke-test target and command:

```bash
pnpm run e2e:smoke
```

Default deterministic tests remain unchanged:

```bash
pnpm run e2e
```

## Design Section 1 Approved

The checkpoint adds an optional live Reddit smoke test to `apps/reddit-e2e-raw`.

It does not change default deterministic behavior. `pnpm run e2e` continues to run only local stable tests.

The smoke test attempts the existing Reddit search scenario:

```text
query: Playwright testing
expected intent: verify Reddit search flow can be exercised in a real browser
```

The smoke test is best-effort and may fail due to Reddit network behavior, anti-bot behavior, cookie/consent prompts, UI changes, or rate limiting. Those failures are acceptable as smoke-test signals and should not affect default verification.

## Next Conversation Step

Continue brainstorming from **Design Section 2**.

Suggested next section:

```text
Design Section 2: Files, Commands, and Test Separation
```

Cover:

- `apps/reddit-e2e-raw/src/smoke/reddit-search.smoke.spec.ts`
- `apps/reddit-e2e-raw/playwright.smoke.config.ts`
- new `e2e:smoke` Nx target in `apps/reddit-e2e-raw/project.json`
- new root `pnpm run e2e:smoke` script
- README documentation that smoke tests are live and best-effort

Do not implement yet. Finish brainstorming, write the spec, get user approval, then create the implementation plan.
