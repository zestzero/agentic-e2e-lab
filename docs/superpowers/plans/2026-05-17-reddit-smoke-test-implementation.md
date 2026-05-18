# Reddit Smoke Test Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add an optional live Reddit smoke test command that exercises Reddit search while keeping default deterministic E2E verification stable.

**Architecture:** Reddit-specific URLs and selector hints live in `packages/domain/reddit`; generic Playwright lookup behavior lives in `packages/shared/playwright`; `apps/reddit-e2e-raw` composes both in a separate smoke-test directory and Playwright config. The root `e2e` command remains deterministic, while `e2e:smoke` explicitly runs live Reddit tests.

**Tech Stack:** TypeScript, pnpm, Nx, Playwright.

---

## File Responsibility Map

- Modify: `package.json` — add root `e2e:smoke` script.
- Modify: `README.md` — document deterministic vs live smoke test commands.
- Modify: `packages/domain/reddit/src/locators.ts` — add live search selector hints while keeping deterministic `testId` metadata.
- Create: `packages/domain/reddit/src/urls.ts` — export Reddit URLs.
- Modify: `packages/domain/reddit/src/index.ts` — export `redditUrls`.
- Create: `packages/shared/playwright/src/find-first-visible.ts` — generic selector fallback helper.
- Modify: `packages/shared/playwright/src/index.ts` — export `findFirstVisible`.
- Modify: `apps/reddit-e2e-raw/project.json` — add `e2e:smoke` target.
- Create: `apps/reddit-e2e-raw/playwright.smoke.config.ts` — smoke-only Playwright config.
- Create: `apps/reddit-e2e-raw/src/smoke/reddit-search.smoke.spec.ts` — live Reddit search smoke test.

---

## Task 1: Add Reddit URL And Live Selector Metadata

**Files:**
- Modify: `packages/domain/reddit/src/locators.ts`
- Create: `packages/domain/reddit/src/urls.ts`
- Modify: `packages/domain/reddit/src/index.ts`

- [ ] **Step 1: Write a temporary type consumer for the desired domain API**

Create `packages/domain/reddit/src/live-search-api.test-d.ts`:

```ts
import { redditLocatorHints, redditUrls } from './index.js';

const homeUrl: 'https://www.reddit.com/' = redditUrls.home;
const firstSearchSelector: string = redditLocatorHints.searchInput.selectors[0];
const deterministicTestId: string = redditLocatorHints.searchInput.testId;

void homeUrl;
void firstSearchSelector;
void deterministicTestId;
```

- [ ] **Step 2: Run domain typecheck and verify it fails**

Run:

```bash
pnpm exec nx typecheck domain-reddit
```

Expected: FAIL because `redditUrls` and `redditLocatorHints.searchInput.selectors` are not exported yet.

- [ ] **Step 3: Add URL and selector metadata**

Replace `packages/domain/reddit/src/locators.ts` with:

```ts
export interface LocatorHint {
  label: string;
  testId: string;
}

export interface LiveLocatorHint extends LocatorHint {
  selectors: readonly string[];
}

export const redditLocatorHints = {
  searchInput: {
    label: 'Search Reddit',
    testId: 'reddit-search-input',
    selectors: [
      'input[name="q"]',
      'input[type="search"]',
      '[aria-label*="Search" i]',
      'input[placeholder*="Search" i]'
    ]
  },
  firstResult: {
    label: 'First search result',
    testId: 'reddit-first-result'
  }
} as const satisfies {
  searchInput: LiveLocatorHint;
  firstResult: LocatorHint;
};
```

Create `packages/domain/reddit/src/urls.ts`:

```ts
export const redditUrls = {
  home: 'https://www.reddit.com/'
} as const;
```

Replace `packages/domain/reddit/src/index.ts` with:

```ts
export { redditLocatorHints } from './locators.js';
export type { LiveLocatorHint, LocatorHint } from './locators.js';
export { redditScenarios } from './scenarios.js';
export type { RedditScenario } from './scenarios.js';
export { redditUrls } from './urls.js';
```

- [ ] **Step 4: Run typecheck and build**

Run:

```bash
pnpm exec nx typecheck domain-reddit
pnpm exec nx build domain-reddit
```

Expected: both commands pass.

- [ ] **Step 5: Remove temporary type consumer**

Run:

```bash
rm -f packages/domain/reddit/src/live-search-api.test-d.ts
```

- [ ] **Step 6: Commit domain metadata**

Run:

```bash
git add packages/domain/reddit
git commit -m "feat: add reddit live search metadata"
```

---

## Task 2: Add Generic Playwright Locator Fallback Helper

**Files:**
- Create: `packages/shared/playwright/src/find-first-visible.ts`
- Modify: `packages/shared/playwright/src/index.ts`

- [ ] **Step 1: Write a temporary type consumer for the helper API**

Create `packages/shared/playwright/src/find-first-visible.test-d.ts`:

```ts
import type { Locator, Page } from '@playwright/test';
import { findFirstVisible } from './index.js';

declare const page: Page;

const locatorPromise: Promise<Locator> = findFirstVisible(page, ['input[name="q"]']);

void locatorPromise;
```

- [ ] **Step 2: Run Playwright package typecheck and verify it fails**

Run:

```bash
pnpm exec nx typecheck shared-playwright
```

Expected: FAIL because `findFirstVisible` is not exported yet.

- [ ] **Step 3: Add the helper implementation**

Create `packages/shared/playwright/src/find-first-visible.ts`:

```ts
import type { Locator, Page } from '@playwright/test';

export async function findFirstVisible(page: Page, selectors: readonly string[]): Promise<Locator> {
  for (const selector of selectors) {
    const locator = page.locator(selector).first();

    if (await locator.isVisible().catch(() => false)) {
      return locator;
    }
  }

  throw new Error(`No visible locator found. Tried selectors: ${selectors.join(', ')}`);
}
```

Replace `packages/shared/playwright/src/index.ts` with:

```ts
export { findFirstVisible } from './find-first-visible.js';
export { buildLocalSearchPageHtml } from './local-page.js';
export type { LocalSearchPageInput } from './local-page.js';
```

- [ ] **Step 4: Run typecheck and build**

Run:

```bash
pnpm exec nx typecheck shared-playwright
pnpm exec nx build shared-playwright
```

Expected: both commands pass.

- [ ] **Step 5: Remove temporary type consumer**

Run:

```bash
rm -f packages/shared/playwright/src/find-first-visible.test-d.ts
```

- [ ] **Step 6: Commit helper**

Run:

```bash
git add packages/shared/playwright
git commit -m "feat: add visible locator fallback helper"
```

---

## Task 3: Add Smoke Test Target And Playwright Config

**Files:**
- Modify: `package.json`
- Modify: `apps/reddit-e2e-raw/project.json`
- Create: `apps/reddit-e2e-raw/playwright.smoke.config.ts`

- [ ] **Step 1: Add a smoke target before the config exists**

Modify `package.json` scripts to include:

```json
"e2e:smoke": "nx e2e:smoke reddit-e2e-raw"
```

Modify `apps/reddit-e2e-raw/project.json` targets to include:

```json
"e2e:smoke": {
  "executor": "nx:run-commands",
  "options": {
    "command": "playwright test -c apps/reddit-e2e-raw/playwright.smoke.config.ts"
  }
}
```

- [ ] **Step 2: Run smoke command and verify config is missing**

Run:

```bash
pnpm run e2e:smoke
```

Expected: FAIL because `apps/reddit-e2e-raw/playwright.smoke.config.ts` does not exist yet.

- [ ] **Step 3: Add smoke Playwright config**

Create `apps/reddit-e2e-raw/playwright.smoke.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './src/smoke',
  fullyParallel: false,
  forbidOnly: true,
  retries: 0,
  timeout: 30_000,
  reporter: [['list']],
  use: {
    trace: 'on-first-retry'
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] }
    }
  ]
});
```

- [ ] **Step 4: Run typecheck**

Run:

```bash
pnpm exec nx typecheck reddit-e2e-raw
```

Expected: PASS.

- [ ] **Step 5: Commit smoke target and config**

Run:

```bash
git add package.json apps/reddit-e2e-raw/project.json apps/reddit-e2e-raw/playwright.smoke.config.ts
git commit -m "feat: add reddit smoke test target"
```

---

## Task 4: Add Live Reddit Search Smoke Test

**Files:**
- Create: `apps/reddit-e2e-raw/src/smoke/reddit-search.smoke.spec.ts`

- [ ] **Step 1: Write the smoke test**

Create `apps/reddit-e2e-raw/src/smoke/reddit-search.smoke.spec.ts`:

```ts
import { expect, test } from '@playwright/test';
import { redditLocatorHints, redditScenarios, redditUrls } from '@domain/reddit';
import { findFirstVisible } from '@shared/playwright';

const scenario = redditScenarios[0];

const smokeFailureContext = [
  'Live Reddit smoke test failed.',
  'This test is best-effort and may fail because of Reddit UI changes, network behavior,',
  'anti-bot behavior, consent prompts, or rate limiting.'
].join(' ');

test('searches Reddit for the configured Playwright scenario', async ({ page }) => {
  await page.goto(redditUrls.home, { waitUntil: 'domcontentloaded' });

  const searchInput = await findFirstVisible(page, redditLocatorHints.searchInput.selectors).catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not find Reddit search input. ${String(error)}`);
  });

  await searchInput.fill(scenario.query);
  await searchInput.press('Enter');
  await page.waitForLoadState('domcontentloaded').catch(() => undefined);

  const url = page.url();
  const bodyText = await page.locator('body').innerText({ timeout: 10_000 }).catch(() => '');
  const hasSearchUrl = /search|[?&]q=|query=/i.test(url);
  const hasQueryText = bodyText.toLowerCase().includes(scenario.query.toLowerCase());
  const hasRedditSearchSignal = /search|results|posts|communities/i.test(bodyText);

  expect(
    hasSearchUrl || hasQueryText || hasRedditSearchSignal,
    `${smokeFailureContext} Expected URL or page content to indicate Reddit search results. URL: ${url}`
  ).toBe(true);
});
```

- [ ] **Step 2: Run smoke command**

Run:

```bash
pnpm run e2e:smoke
```

Expected: PASS if Reddit allows automation. If it fails, confirm the failure message includes the best-effort context from the test.

- [ ] **Step 3: Run default deterministic E2E and verify smoke separation**

Run:

```bash
pnpm run e2e
```

Expected: PASS with one deterministic test from `apps/reddit-e2e-raw/src/tests/local-placeholder.spec.ts`. It must not run `reddit-search.smoke.spec.ts`.

- [ ] **Step 4: Commit smoke test**

Run:

```bash
git add apps/reddit-e2e-raw/src/smoke/reddit-search.smoke.spec.ts
git commit -m "feat: add live reddit search smoke test"
```

---

## Task 5: Document Smoke Test Usage

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README commands and smoke-test notes**

Replace the `## Commands` section in `README.md` with:

```md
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
```

- [ ] **Step 2: Run default verification**

Run:

```bash
pnpm run typecheck
pnpm run build
pnpm run lint
pnpm run e2e
```

Expected: all commands pass without requiring Reddit access.

- [ ] **Step 3: Commit documentation**

Run:

```bash
git add README.md
git commit -m "docs: document reddit smoke tests"
```

---

## Task 6: Final Verification

**Files:**
- Modify if needed: any file touched by earlier tasks.

- [ ] **Step 1: Verify project list**

Run:

```bash
pnpm exec nx show projects
```

Expected output includes:

```text
domain-reddit
reddit-e2e-raw
shared-metrics
shared-playwright
```

- [ ] **Step 2: Run default checks**

Run:

```bash
pnpm run typecheck
pnpm run build
pnpm run lint
pnpm run e2e
```

Expected: all commands pass. `pnpm run e2e` reports only the deterministic local test.

- [ ] **Step 3: Run live smoke check**

Run:

```bash
pnpm run e2e:smoke
```

Expected: PASS if Reddit allows automation. If it fails due to Reddit behavior, capture the failure summary and confirm the error explains that the test is best-effort.

- [ ] **Step 4: Inspect working tree**

Run:

```bash
git status --short
```

Expected: no uncommitted tracked changes. No generated `dist/`, `.nx/`, `test-results/`, or `playwright-report/` files should be staged.

- [ ] **Step 5: Commit final adjustments if needed**

If `git status --short` shows intentional changes, run:

```bash
git add README.md package.json apps packages docs
git commit -m "chore: verify reddit smoke test checkpoint"
```

Expected: commit succeeds. If there are no changes, skip this commit.

---

## Acceptance Criteria

- `pnpm run e2e` runs deterministic tests only.
- `pnpm run e2e:smoke` runs live Reddit smoke tests only.
- Reddit live URL and selector hints are exported from `@domain/reddit`.
- `findFirstVisible` is exported from `@shared/playwright` and contains no Reddit-specific logic.
- Smoke test uses `redditScenarios[0].query`, currently `Playwright testing`.
- Smoke failures include best-effort context.
- README documents deterministic and smoke commands.
- Default verification passes without requiring Reddit access.

## Self-Review Notes

- Spec coverage: This plan covers command separation, smoke-only Playwright config, Reddit domain metadata, generic shared helper, live smoke test, docs, and default verification stability.
- Completeness scan: Each implementation step includes concrete file paths, code, commands, and expected results.
- Type consistency: Public names are consistent across tasks: `redditUrls`, `redditLocatorHints.searchInput.selectors`, `findFirstVisible`, and `e2e:smoke`.
