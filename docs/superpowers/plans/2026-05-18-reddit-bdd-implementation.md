# Reddit BDD Milestone Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a reusable shared BDD runtime package and a new Reddit BDD app that supports deterministic local runs and explicit live Reddit smoke runs.

**Architecture:** Root tooling adds Cucumber/Playwright-library support plus BDD-specific scripts and path aliases. `packages/shared/bdd` owns the typed World and browser lifecycle helpers, while `apps/reddit-e2e-bdd` owns Reddit feature files and step definitions for local and live modes. Existing Reddit metadata and generic Playwright helpers remain in their current packages.

**Tech Stack:** TypeScript, pnpm, Nx, `@cucumber/cucumber`, `tsx`, Playwright library.

---

## File Responsibility Map

- Modify: `package.json` — add BDD dependencies and root BDD scripts.
- Modify: `tsconfig.base.json` — add the `@shared/bdd` path alias.
- Modify: `README.md` — document the new BDD app and its deterministic/smoke commands.
- Create: `packages/shared/bdd/package.json` — shared BDD package manifest.
- Create: `packages/shared/bdd/project.json` — Nx project definition for the shared BDD package.
- Create: `packages/shared/bdd/tsconfig.json` — TypeScript build config for the shared BDD package.
- Create: `packages/shared/bdd/src/types.ts` — run-mode and typed world interfaces.
- Create: `packages/shared/bdd/src/world.ts` — custom Cucumber World implementation.
- Create: `packages/shared/bdd/src/browser.ts` — Playwright browser/context/page lifecycle helpers.
- Create: `packages/shared/bdd/src/index.ts` — shared BDD public API.
- Create: `apps/reddit-e2e-bdd/package.json` — Reddit BDD app manifest.
- Create: `apps/reddit-e2e-bdd/project.json` — Nx app definition with `bdd` and `bdd:smoke` targets.
- Create: `apps/reddit-e2e-bdd/tsconfig.json` — app TypeScript config.
- Create: `apps/reddit-e2e-bdd/cucumber.mjs` — deterministic local Cucumber config.
- Create: `apps/reddit-e2e-bdd/cucumber.smoke.mjs` — live smoke Cucumber config.
- Create: `apps/reddit-e2e-bdd/src/support/register.ts` — register the shared World plus common hooks.
- Create: `apps/reddit-e2e-bdd/src/features/reddit-local-search.feature` — deterministic local Gherkin coverage.
- Create: `apps/reddit-e2e-bdd/src/features/reddit-live-search.feature` — live Reddit smoke Gherkin coverage.
- Create: `apps/reddit-e2e-bdd/src/steps/reddit-local.steps.ts` — local-mode Reddit steps.
- Create: `apps/reddit-e2e-bdd/src/steps/reddit-live.steps.ts` — live-mode Reddit steps.
- Create: `apps/reddit-e2e-bdd/src/steps/reddit-shared.steps.ts` — shared assertions across local/live features.

---

## Task 1: Add Root BDD Tooling

**Files:**
- Modify: `package.json`
- Modify: `tsconfig.base.json`

- [ ] **Step 1: Add BDD scripts and dependencies before the app exists**

Replace `package.json` with:

```json
{
  "name": "agentic-e2e-lab",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "packageManager": "pnpm@9.0.0",
  "scripts": {
    "build": "nx run-many -t build --all",
    "typecheck": "nx run-many -t typecheck --all",
    "lint": "nx run-many -t lint --all",
    "e2e": "nx e2e reddit-e2e-raw",
    "e2e:smoke": "nx e2e:smoke reddit-e2e-raw",
    "e2e:bdd": "nx bdd reddit-e2e-bdd",
    "e2e:bdd:smoke": "nx bdd:smoke reddit-e2e-bdd"
  },
  "devDependencies": {
    "@cucumber/cucumber": "latest",
    "@eslint/js": "latest",
    "@nx/eslint-plugin": "latest",
    "@nx/js": "latest",
    "@nx/playwright": "latest",
    "@playwright/test": "latest",
    "@types/node": "latest",
    "eslint": "latest",
    "nx": "latest",
    "playwright": "latest",
    "tsx": "latest",
    "typescript": "latest",
    "typescript-eslint": "latest"
  }
}
```

Replace `tsconfig.base.json` with:

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "NodeNext",
    "moduleResolution": "NodeNext",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "ignoreDeprecations": "6.0",
    "baseUrl": ".",
    "paths": {
      "@shared/bdd": ["packages/shared/bdd/src/index.ts"],
      "@shared/metrics": ["packages/shared/metrics/src/index.ts"],
      "@shared/playwright": ["packages/shared/playwright/src/index.ts"],
      "@domain/reddit": ["packages/domain/reddit/src/index.ts"]
    }
  }
}
```

- [ ] **Step 2: Install dependencies**

Run:

```bash
pnpm install --reporter=silent
```

Expected: command exits with status 0 and updates `pnpm-lock.yaml`.

- [ ] **Step 3: Run the new BDD script and verify the app target does not exist yet**

Run:

```bash
pnpm run e2e:bdd
```

Expected: FAIL with an Nx error indicating `reddit-e2e-bdd` or its `bdd` target does not exist yet.

- [ ] **Step 4: Commit root BDD tooling**

Run:

```bash
git add package.json pnpm-lock.yaml tsconfig.base.json
git commit -m "chore: add bdd workspace tooling"
```

---

## Task 2: Create The Shared BDD Package

**Files:**
- Create: `packages/shared/bdd/package.json`
- Create: `packages/shared/bdd/project.json`
- Create: `packages/shared/bdd/tsconfig.json`
- Create: `packages/shared/bdd/src/types.ts`
- Create: `packages/shared/bdd/src/world.ts`
- Create: `packages/shared/bdd/src/browser.ts`
- Create: `packages/shared/bdd/src/index.ts`

- [ ] **Step 1: Write a temporary type consumer for the shared BDD API**

Create `packages/shared/bdd/src/world-api.test-d.ts`:

```ts
import type { Browser, Page } from 'playwright';
import {
  type BddRunMode,
  type PlaywrightBddWorldShape,
  PlaywrightBddWorld,
  closeWorld,
  openWorld
} from './index.js';

const mode: BddRunMode = 'local';

declare const browser: Browser;
declare const page: Page;

const worldShape: PlaywrightBddWorldShape = {
  mode,
  browser,
  context: null,
  page,
  attach: async () => undefined,
  log: () => undefined,
  link: () => undefined,
  parameters: {}
};

void worldShape;
void PlaywrightBddWorld;
void openWorld;
void closeWorld;
```

- [ ] **Step 2: Run typecheck and verify the package is missing**

Run:

```bash
pnpm exec nx typecheck shared-bdd
```

Expected: FAIL because the `shared-bdd` project does not exist yet.

- [ ] **Step 3: Create the shared BDD package files**

Create `packages/shared/bdd/package.json`:

```json
{
  "name": "@shared/bdd",
  "version": "0.1.0",
  "private": true,
  "type": "module",
  "main": "dist/index.js",
  "types": "dist/index.d.ts",
  "exports": {
    ".": {
      "types": "./dist/index.d.ts",
      "import": "./dist/index.js"
    }
  }
}
```

Create `packages/shared/bdd/project.json`:

```json
{
  "name": "shared-bdd",
  "$schema": "../../../node_modules/nx/schemas/project-schema.json",
  "projectType": "library",
  "sourceRoot": "packages/shared/bdd/src",
  "tags": ["scope:shared", "type:util"],
  "targets": {
    "build": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p packages/shared/bdd/tsconfig.json"
      }
    },
    "typecheck": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p packages/shared/bdd/tsconfig.json --noEmit"
      }
    },
    "lint": {
      "executor": "nx:run-commands",
      "options": {
        "command": "eslint packages/shared/bdd/**/*.ts"
      }
    }
  }
}
```

Create `packages/shared/bdd/tsconfig.json`:

```json
{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "noEmitOnError": true,
    "types": ["node"]
  },
  "include": ["src/**/*.ts"],
  "exclude": ["dist", "node_modules"]
}
```

Create `packages/shared/bdd/src/types.ts`:

```ts
import type { Browser, BrowserContext, Page } from 'playwright';

export type BddRunMode = 'local' | 'live';

export interface PlaywrightBddWorldShape {
  mode: BddRunMode;
  browser: Browser | null;
  context: BrowserContext | null;
  page: Page | null;
  parameters: Record<string, unknown>;
  attach: (data: string | Buffer, mediaType?: string) => Promise<void>;
  log: (text: string) => void;
  link: (url: string, text?: string) => void;
}

export function resolveRunMode(value: string | undefined): BddRunMode {
  return value === 'live' ? 'live' : 'local';
}
```

Create `packages/shared/bdd/src/world.ts`:

```ts
import { World } from '@cucumber/cucumber';
import type { IWorldOptions } from '@cucumber/cucumber';
import type { Browser, BrowserContext, Page } from 'playwright';

import { resolveRunMode, type BddRunMode, type PlaywrightBddWorldShape } from './types.js';

export class PlaywrightBddWorld extends World implements PlaywrightBddWorldShape {
  mode: BddRunMode;
  browser: Browser | null = null;
  context: BrowserContext | null = null;
  page: Page | null = null;

  constructor(options: IWorldOptions) {
    super(options);
    this.mode = resolveRunMode(process.env.REDDIT_BDD_MODE);
  }
}
```

Create `packages/shared/bdd/src/browser.ts`:

```ts
import { chromium } from 'playwright';

import type { PlaywrightBddWorldShape } from './types.js';

export async function openWorld(world: PlaywrightBddWorldShape): Promise<void> {
  world.browser = await chromium.launch();
  world.context = await world.browser.newContext();
  world.page = await world.context.newPage();
}

export async function closeWorld(world: PlaywrightBddWorldShape): Promise<void> {
  await world.context?.close();
  await world.browser?.close();
  world.page = null;
  world.context = null;
  world.browser = null;
}

export function requirePage(world: PlaywrightBddWorldShape) {
  if (!world.page) {
    throw new Error('Expected an active Playwright page on the Cucumber world.');
  }

  return world.page;
}
```

Create `packages/shared/bdd/src/index.ts`:

```ts
export { closeWorld, openWorld, requirePage } from './browser.js';
export type { BddRunMode, PlaywrightBddWorldShape } from './types.js';
export { resolveRunMode } from './types.js';
export { PlaywrightBddWorld } from './world.js';
```

- [ ] **Step 4: Run typecheck, build, and lint for the new package**

Run:

```bash
pnpm exec nx typecheck shared-bdd
pnpm exec nx build shared-bdd
pnpm exec nx lint shared-bdd
```

Expected: all three commands pass.

- [ ] **Step 5: Remove the temporary type consumer**

Run:

```bash
rm -f packages/shared/bdd/src/world-api.test-d.ts
```

- [ ] **Step 6: Commit the shared BDD package**

Run:

```bash
git add packages/shared/bdd
git commit -m "feat: add shared bdd runtime package"
```

---

## Task 3: Scaffold The Reddit BDD App

**Files:**
- Create: `apps/reddit-e2e-bdd/package.json`
- Create: `apps/reddit-e2e-bdd/project.json`
- Create: `apps/reddit-e2e-bdd/tsconfig.json`
- Create: `apps/reddit-e2e-bdd/cucumber.mjs`
- Create: `apps/reddit-e2e-bdd/cucumber.smoke.mjs`
- Create: `apps/reddit-e2e-bdd/src/support/register.ts`
- Create: `apps/reddit-e2e-bdd/src/features/reddit-local-search.feature`

- [ ] **Step 1: Add the deterministic feature shell before any step definitions exist**

Create `apps/reddit-e2e-bdd/src/features/reddit-local-search.feature`:

```gherkin
Feature: Deterministic Reddit-like search

  @local
  Scenario: Search locally for the configured Reddit scenario
    Given I open the local Reddit-like search page
    Then the search input should contain the configured query
    And the first result should contain the configured result text
```

- [ ] **Step 2: Create the app scaffold and Cucumber wiring**

Create `apps/reddit-e2e-bdd/package.json`:

```json
{
  "name": "reddit-e2e-bdd",
  "version": "0.1.0",
  "private": true,
  "type": "module"
}
```

Create `apps/reddit-e2e-bdd/project.json`:

```json
{
  "name": "reddit-e2e-bdd",
  "$schema": "../../node_modules/nx/schemas/project-schema.json",
  "projectType": "application",
  "sourceRoot": "apps/reddit-e2e-bdd/src",
  "tags": ["scope:app", "type:e2e", "domain:reddit"],
  "targets": {
    "build": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p apps/reddit-e2e-bdd/tsconfig.json --noEmit"
      }
    },
    "typecheck": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p apps/reddit-e2e-bdd/tsconfig.json --noEmit"
      }
    },
    "lint": {
      "executor": "nx:run-commands",
      "options": {
        "command": "eslint apps/reddit-e2e-bdd/**/*.ts"
      }
    },
    "bdd": {
      "executor": "nx:run-commands",
      "options": {
        "command": "REDDIT_BDD_MODE=local cucumber-js --config apps/reddit-e2e-bdd/cucumber.mjs"
      }
    },
    "bdd:smoke": {
      "executor": "nx:run-commands",
      "options": {
        "command": "REDDIT_BDD_MODE=live cucumber-js --config apps/reddit-e2e-bdd/cucumber.smoke.mjs"
      }
    }
  }
}
```

Create `apps/reddit-e2e-bdd/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "../..",
    "outDir": "dist",
    "noEmit": true,
    "types": ["node"]
  },
  "include": ["src/**/*.ts"],
  "exclude": ["dist", "node_modules"]
}
```

Create `apps/reddit-e2e-bdd/cucumber.mjs`:

```js
export default {
  import: [
    'tsx/esm',
    'apps/reddit-e2e-bdd/src/support/register.ts',
    'apps/reddit-e2e-bdd/src/steps/**/*.ts'
  ],
  paths: ['apps/reddit-e2e-bdd/src/features/**/*.feature'],
  tags: '@local',
  format: ['progress-bar']
};
```

Create `apps/reddit-e2e-bdd/cucumber.smoke.mjs`:

```js
export default {
  import: [
    'tsx/esm',
    'apps/reddit-e2e-bdd/src/support/register.ts',
    'apps/reddit-e2e-bdd/src/steps/**/*.ts'
  ],
  paths: ['apps/reddit-e2e-bdd/src/features/**/*.feature'],
  tags: '@smoke',
  format: ['progress-bar']
};
```

Create `apps/reddit-e2e-bdd/src/support/register.ts`:

```ts
import { After, Before, setWorldConstructor } from '@cucumber/cucumber';
import { PlaywrightBddWorld, closeWorld, openWorld } from '@shared/bdd';

setWorldConstructor(PlaywrightBddWorld);

Before(async function () {
  await openWorld(this);
});

After(async function () {
  await closeWorld(this);
});
```

- [ ] **Step 3: Run the deterministic BDD command and verify the steps are undefined**

Run:

```bash
pnpm run e2e:bdd
```

Expected: FAIL with undefined Cucumber steps for the local feature.

- [ ] **Step 4: Run app typecheck and lint**

Run:

```bash
pnpm exec nx typecheck reddit-e2e-bdd
pnpm exec nx lint reddit-e2e-bdd
```

Expected: both commands pass.

- [ ] **Step 5: Commit the Reddit BDD app scaffold**

Run:

```bash
git add apps/reddit-e2e-bdd
git commit -m "feat: scaffold reddit bdd app"
```

---

## Task 4: Implement Deterministic Local BDD Coverage

**Files:**
- Create: `apps/reddit-e2e-bdd/src/steps/reddit-local.steps.ts`
- Create: `apps/reddit-e2e-bdd/src/steps/reddit-shared.steps.ts`

- [ ] **Step 1: Add local and shared step definitions**

Create `apps/reddit-e2e-bdd/src/steps/reddit-local.steps.ts`:

```ts
import { Given } from '@cucumber/cucumber';
import { redditLocatorHints, redditScenarios } from '@domain/reddit';
import { requirePage } from '@shared/bdd';
import { buildLocalSearchPageHtml } from '@shared/playwright';

const scenario = redditScenarios[0];

if (!scenario) {
  throw new Error('Missing Reddit scenario metadata for deterministic BDD coverage.');
}

Given('I open the local Reddit-like search page', async function () {
  if (this.mode !== 'local') {
    throw new Error(`Expected local mode but received ${this.mode}.`);
  }

  const page = requirePage(this);

  await page.setContent(
    buildLocalSearchPageHtml({
      searchTestId: redditLocatorHints.searchInput.testId,
      resultTestId: redditLocatorHints.firstResult.testId,
      query: scenario.query,
      resultText: scenario.expectedText
    })
  );
});
```

Create `apps/reddit-e2e-bdd/src/steps/reddit-shared.steps.ts`:

```ts
import { Then } from '@cucumber/cucumber';
import { expect } from 'playwright/test';
import { redditLocatorHints, redditScenarios } from '@domain/reddit';
import { requirePage } from '@shared/bdd';

const scenario = redditScenarios[0];

if (!scenario) {
  throw new Error('Missing Reddit scenario metadata for shared BDD assertions.');
}

Then('the search input should contain the configured query', async function () {
  const page = requirePage(this);

  await expect(page.getByTestId(redditLocatorHints.searchInput.testId)).toHaveValue(scenario.query);
});

Then('the first result should contain the configured result text', async function () {
  const page = requirePage(this);

  await expect(page.getByTestId(redditLocatorHints.firstResult.testId)).toContainText(scenario.expectedText);
});
```

- [ ] **Step 2: Run deterministic BDD and verify it passes**

Run:

```bash
pnpm run e2e:bdd
```

Expected: PASS with one deterministic local scenario.

- [ ] **Step 3: Run app build, typecheck, and lint**

Run:

```bash
pnpm exec nx build reddit-e2e-bdd
pnpm exec nx typecheck reddit-e2e-bdd
pnpm exec nx lint reddit-e2e-bdd
```

Expected: all three commands pass.

- [ ] **Step 4: Commit deterministic BDD coverage**

Run:

```bash
git add apps/reddit-e2e-bdd
git commit -m "feat: add deterministic reddit bdd coverage"
```

---

## Task 5: Implement Live Reddit BDD Smoke Coverage

**Files:**
- Create: `apps/reddit-e2e-bdd/src/features/reddit-live-search.feature`
- Create: `apps/reddit-e2e-bdd/src/steps/reddit-live.steps.ts`

- [ ] **Step 1: Add the live smoke feature shell**

Create `apps/reddit-e2e-bdd/src/features/reddit-live-search.feature`:

```gherkin
Feature: Live Reddit smoke search

  @smoke
  Scenario: Search live Reddit for the configured Playwright scenario
    Given I open the live Reddit home page
    When I search live Reddit for the configured query
    Then the live page should show a Reddit search signal
```

- [ ] **Step 2: Run the live BDD smoke command and verify the steps are undefined**

Run:

```bash
pnpm run e2e:bdd:smoke
```

Expected: FAIL with undefined Cucumber steps for the smoke feature.

- [ ] **Step 3: Implement the live step definitions**

Create `apps/reddit-e2e-bdd/src/steps/reddit-live.steps.ts`:

```ts
import { Given, Then, When } from '@cucumber/cucumber';
import { expect } from 'playwright/test';
import { redditLocatorHints, redditScenarios, redditUrls } from '@domain/reddit';
import { requirePage } from '@shared/bdd';
import { findFirstVisible } from '@shared/playwright';

const smokeFailureContext = [
  'Live Reddit BDD smoke test failed.',
  'This test is best-effort and may fail because of Reddit UI changes, network behavior,',
  'anti-bot behavior, consent prompts, or rate limiting.'
].join(' ');

const scenario = redditScenarios[0];

if (!scenario) {
  throw new Error(`${smokeFailureContext} Missing Reddit scenario metadata.`);
}

Given('I open the live Reddit home page', async function () {
  if (this.mode !== 'live') {
    throw new Error(`Expected live mode but received ${this.mode}.`);
  }

  const page = requirePage(this);

  await page.goto(redditUrls.home, { waitUntil: 'domcontentloaded' }).catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not navigate to Reddit home. ${String(error)}`);
  });
});

When('I search live Reddit for the configured query', async function () {
  const page = requirePage(this);
  const searchInput = await findFirstVisible(page, redditLocatorHints.searchInput.selectors).catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not find Reddit search input. ${String(error)}`);
  });

  await searchInput.fill(scenario.query).catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not fill Reddit search input. ${String(error)}`);
  });
  await searchInput.press('Enter').catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not submit Reddit search query. ${String(error)}`);
  });
});

Then('the live page should show a Reddit search signal', async function () {
  const page = requirePage(this);

  await expect
    .poll(
      async () => {
        const url = page.url();
        const bodyText = await page.locator('body').innerText({ timeout: 2_000 }).catch(() => '');
        return /search|[?&]q=|query=/i.test(url) || bodyText.toLowerCase().includes(scenario.query.toLowerCase());
      },
      {
        timeout: 10_000,
        message: `${smokeFailureContext} Expected URL or page content to include Reddit search signal for query: ${scenario.query}`
      }
    )
    .toBe(true);
});
```

- [ ] **Step 4: Run live BDD smoke and capture the best-effort result**

Run:

```bash
pnpm run e2e:bdd:smoke
```

Expected: command starts the live smoke scenario. PASS is acceptable, and FAIL is also acceptable if the failure message clearly includes the best-effort Reddit context.

- [ ] **Step 5: Run typecheck and lint**

Run:

```bash
pnpm exec nx typecheck reddit-e2e-bdd
pnpm exec nx lint reddit-e2e-bdd
```

Expected: both commands pass.

- [ ] **Step 6: Commit live BDD smoke coverage**

Run:

```bash
git add apps/reddit-e2e-bdd
git commit -m "feat: add reddit bdd smoke coverage"
```

---

## Task 6: Document And Verify The BDD Milestone

**Files:**
- Modify: `README.md`

- [ ] **Step 1: Update README milestone scope and commands**

Replace the app/package bullet section in `README.md` with:

```md
- `apps/reddit-e2e-raw` — deterministic raw Playwright app shell
- `apps/reddit-e2e-bdd` — Reddit BDD app with deterministic local and live smoke paths
- `packages/shared/playwright` — reusable Playwright helpers
- `packages/shared/bdd` — reusable Cucumber + Playwright BDD support
- `packages/shared/metrics` — shared metric contracts
- `packages/domain/reddit` — Reddit domain metadata
```

Replace the command block and follow-up descriptions in `README.md` with:

```md
~~~bash
pnpm install --reporter=silent
pnpm run typecheck
pnpm run build
pnpm run lint
pnpm run e2e
pnpm run e2e:smoke
pnpm run e2e:bdd
pnpm run e2e:bdd:smoke
~~~

`pnpm run e2e` runs deterministic raw Playwright tests only.

`pnpm run e2e:smoke` runs live Reddit raw Playwright smoke tests. Smoke tests are best-effort and may fail because of Reddit network behavior, anti-bot behavior, cookie/consent prompts, UI changes, or rate limiting.

`pnpm run e2e:bdd` runs deterministic local Reddit BDD coverage only.

`pnpm run e2e:bdd:smoke` runs live Reddit BDD smoke coverage. Smoke tests are best-effort and may fail because of Reddit network behavior, anti-bot behavior, cookie/consent prompts, UI changes, or rate limiting.
```

Replace the `## Deferred Work` list in `README.md` with:

```md
- BDD + semantic memory app
- AI provider integration
- token tracking
- semantic repair
- reporting dashboards
- CI pipeline
```

- [ ] **Step 2: Run full verification**

Run:

```bash
pnpm run typecheck
pnpm run build
pnpm run lint
pnpm run e2e
pnpm run e2e:bdd
pnpm run e2e:smoke
pnpm run e2e:bdd:smoke
git status --short
```

Expected:

- `typecheck`, `build`, `lint`, `e2e`, and `e2e:bdd` pass.
- `e2e:smoke` and `e2e:bdd:smoke` are best-effort; PASS is acceptable, and FAIL is acceptable only if each failure surfaces the explicit Reddit smoke disclaimer/context.
- `git status --short` shows only the expected modified files before the final commit, then a clean tree after committing.

- [ ] **Step 3: Commit docs and final wiring**

Run:

```bash
git add README.md apps/reddit-e2e-bdd package.json pnpm-lock.yaml tsconfig.base.json packages/shared/bdd
git commit -m "feat: add reddit bdd milestone"
```

---

## Spec Coverage Check

- Shared BDD package with typed World and browser lifecycle helpers: Tasks 2 and 3.
- New Reddit BDD app with reusable shared/domain dependencies: Tasks 3, 4, and 5.
- Deterministic local BDD plus explicit live smoke BDD split: Tasks 3, 4, and 5.
- Root scripts/tooling/documentation updates: Tasks 1 and 6.
- Out-of-scope protection (no semantic memory/repair/AI/reporting work): enforced by the file map and task list; no such files are introduced anywhere in the plan.
