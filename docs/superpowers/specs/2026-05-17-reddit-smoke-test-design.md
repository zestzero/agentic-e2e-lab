# Reddit Smoke Test Design

## Goal

Add an optional live Reddit smoke test for `apps/reddit-e2e-raw` that exercises the real Reddit search flow without changing the default deterministic verification path.

## Context

Milestone one established a stable local scaffold:

- `pnpm run e2e` runs deterministic local Playwright tests.
- `packages/domain/reddit` owns Reddit-specific scenario and locator metadata.
- `packages/shared/playwright` owns domain-agnostic Playwright helpers.
- `apps/reddit-e2e-raw` owns the raw Reddit E2E app behavior.

This checkpoint adds a live smoke path only. It should not make default verification depend on Reddit availability.

## User Decisions

- The next checkpoint is an optional live Reddit smoke test.
- The smoke test is triggered by a separate command: `pnpm run e2e:smoke`.
- The smoke test should exercise the existing `Playwright testing` Reddit search scenario.
- The smoke test is best-effort and may fail because of Reddit network behavior, anti-bot behavior, cookie/consent prompts, UI changes, or rate limiting.

## Scope

Add a separate smoke-test path:

```bash
pnpm run e2e:smoke
```

Keep the default deterministic path unchanged:

```bash
pnpm run e2e
```

The default command must continue to run only local stable tests. It must not discover or execute live Reddit smoke tests.

## File Layout

Separate deterministic tests from smoke tests by directory:

```text
apps/reddit-e2e-raw/
  src/
    tests/
      local-placeholder.spec.ts
    smoke/
      reddit-search.smoke.spec.ts
  playwright.config.ts
  playwright.smoke.config.ts
```

The default Playwright config should continue to use `src/tests` as its `testDir`.

The smoke Playwright config should use `src/smoke` as its `testDir`.

## Commands And Targets

Add a root script:

```bash
pnpm run e2e:smoke
```

That script should call an Nx target:

```bash
nx e2e:smoke reddit-e2e-raw
```

The `reddit-e2e-raw` project should add an `e2e:smoke` target that runs:

```bash
playwright test -c apps/reddit-e2e-raw/playwright.smoke.config.ts
```

## Smoke Test Strategy

The live smoke test should be conservative but exercise a real search flow:

1. Navigate to `https://www.reddit.com/`.
2. Locate the search input using multiple Reddit-specific selector hints from `packages/domain/reddit`.
3. Fill the existing scenario query: `Playwright testing`.
4. Submit the search with `Enter`.
5. Verify at least one broad search-success signal:
   - the URL indicates a search route or query,
   - page content includes the query text,
   - page content includes a recognizable Reddit search/results signal.

The test should include a clear message that failures can be caused by live Reddit behavior and should be interpreted as best-effort smoke-test failures.

The test must not log in, bypass anti-bot systems, persist cookies, or scrape private/user-specific content.

## Domain Package Changes

`packages/domain/reddit` should own Reddit-specific URLs and selectors.

Add a Reddit URL export:

```ts
export const redditUrls = {
  home: 'https://www.reddit.com/'
} as const;
```

Expand locator hints so the live smoke test can try multiple search-input selectors:

```ts
searchInput: {
  label: 'Search Reddit',
  testId: 'reddit-search-input',
  selectors: [
    'input[name="q"]',
    'input[type="search"]',
    '[aria-label*="Search" i]',
    'input[placeholder*="Search" i]'
  ]
}
```

The existing `testId` metadata should remain available for deterministic local tests.

## Shared Playwright Package Changes

`packages/shared/playwright` should add one generic helper:

```ts
findFirstVisible(page, selectors)
```

The helper should:

- accept a Playwright `Page`,
- accept an ordered list of CSS selectors,
- return the first visible locator,
- throw an error listing attempted selectors if none are visible.

This helper must remain domain-agnostic. It should not reference Reddit.

## App Composition

The smoke test should compose the domain package and shared Playwright helper:

```ts
import { redditLocatorHints, redditScenarios, redditUrls } from '@domain/reddit';
import { findFirstVisible } from '@shared/playwright';
```

This keeps responsibilities clear:

- `packages/domain/reddit` describes Reddit.
- `packages/shared/playwright` provides generic browser utilities.
- `apps/reddit-e2e-raw` owns live smoke-test behavior.

## Documentation

Update `README.md` to document:

- `pnpm run e2e` runs deterministic local tests.
- `pnpm run e2e:smoke` runs live Reddit smoke tests.
- Smoke tests are best-effort and can fail because of external Reddit behavior.
- Smoke tests are intentionally separate from default verification.

## Verification

Default verification must pass without live Reddit access:

```bash
pnpm run typecheck
pnpm run build
pnpm run lint
pnpm run e2e
```

Smoke verification is separate:

```bash
pnpm run e2e:smoke
```

If Reddit allows automation, the smoke command should pass. If Reddit blocks or changes behavior, the command may fail with a clear best-effort failure message.

## Acceptance Criteria

- `pnpm run e2e` does not run smoke tests.
- `pnpm run e2e:smoke` runs only smoke tests.
- Reddit URL and live selector hints live in `packages/domain/reddit`.
- Generic locator helper lives in `packages/shared/playwright`.
- The smoke test uses the existing `Playwright testing` scenario.
- The smoke test is documented as live and best-effort.
- Default verification remains stable without Reddit access.
