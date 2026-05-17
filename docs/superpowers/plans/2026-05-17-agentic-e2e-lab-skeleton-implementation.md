# Agentic E2E Lab Skeleton Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build the first Agentic E2E Lab milestone: an Nx + pnpm TypeScript monorepo with three buildable core packages and one deterministic Playwright app.

**Architecture:** Apps live under `apps/*` and consume reusable packages from `packages/*`. The first app, `reddit-e2e-raw`, verifies workspace wiring through a local-only Playwright test; shared packages remain domain-agnostic and Reddit metadata lives in `packages/domain/reddit`.

**Tech Stack:** TypeScript, pnpm workspaces, Nx, Playwright, ESLint with Nx module-boundary rules.

---

## File Responsibility Map

### Root

- Modify: `README.md` — project overview, commands, package responsibilities, boundaries, deferred work.
- Create: `package.json` — scripts and dev dependencies.
- Create: `pnpm-workspace.yaml` — workspace globs.
- Create: `nx.json` — Nx target defaults and named inputs.
- Create: `tsconfig.base.json` — strict TypeScript config and path aliases.
- Create: `eslint.config.mjs` — Nx module-boundary enforcement.
- Create: `.gitignore` — dependency, build, cache, and Playwright artifact ignores.

### Shared Metrics Package

- Create: `packages/shared/metrics/package.json` — package metadata.
- Create: `packages/shared/metrics/project.json` — Nx project targets and tags.
- Create: `packages/shared/metrics/tsconfig.json` — package TypeScript build config.
- Create: `packages/shared/metrics/src/types.ts` — metric contracts.
- Create: `packages/shared/metrics/src/index.ts` — public exports.

### Reddit Domain Package

- Create: `packages/domain/reddit/package.json` — package metadata.
- Create: `packages/domain/reddit/project.json` — Nx project targets and tags.
- Create: `packages/domain/reddit/tsconfig.json` — package TypeScript build config.
- Create: `packages/domain/reddit/src/scenarios.ts` — Reddit scenario metadata.
- Create: `packages/domain/reddit/src/locators.ts` — Reddit locator labels and hints.
- Create: `packages/domain/reddit/src/index.ts` — public exports.

### Shared Playwright Package

- Create: `packages/shared/playwright/package.json` — package metadata.
- Create: `packages/shared/playwright/project.json` — Nx project targets and tags.
- Create: `packages/shared/playwright/tsconfig.json` — package TypeScript build config.
- Create: `packages/shared/playwright/src/local-page.ts` — deterministic local page helpers.
- Create: `packages/shared/playwright/src/index.ts` — public exports.

### Raw Reddit App

- Create: `apps/reddit-e2e-raw/package.json` — app metadata.
- Create: `apps/reddit-e2e-raw/project.json` — Nx app targets and tags.
- Create: `apps/reddit-e2e-raw/tsconfig.json` — app TypeScript config.
- Create: `apps/reddit-e2e-raw/playwright.config.ts` — Playwright config.
- Create: `apps/reddit-e2e-raw/src/tests/local-placeholder.spec.ts` — deterministic local placeholder test.

---

## Task 1: Create Root Workspace Tooling

**Files:**
- Create: `package.json`
- Create: `pnpm-workspace.yaml`
- Create: `nx.json`
- Create: `tsconfig.base.json`
- Create: `eslint.config.mjs`
- Create: `.gitignore`
- Modify: `README.md`

- [ ] **Step 1: Write the initial root configuration files**

Create `package.json`:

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
    "e2e": "nx e2e reddit-e2e-raw"
  },
  "devDependencies": {
    "@eslint/js": "latest",
    "@nx/eslint-plugin": "latest",
    "@nx/js": "latest",
    "@nx/playwright": "latest",
    "@playwright/test": "latest",
    "eslint": "latest",
    "nx": "latest",
    "typescript": "latest",
    "typescript-eslint": "latest"
  }
}
```

Create `pnpm-workspace.yaml`:

```yaml
packages:
  - "apps/*"
  - "packages/shared/*"
  - "packages/domain/*"
```

Create `nx.json`:

```json
{
  "$schema": "./node_modules/nx/schemas/nx-schema.json",
  "namedInputs": {
    "default": ["{projectRoot}/**/*", "sharedGlobals"],
    "sharedGlobals": ["{workspaceRoot}/tsconfig.base.json", "{workspaceRoot}/eslint.config.mjs"]
  },
  "targetDefaults": {
    "build": {
      "cache": true,
      "inputs": ["default"]
    },
    "typecheck": {
      "cache": true,
      "inputs": ["default"]
    },
    "lint": {
      "cache": true,
      "inputs": ["default"]
    },
    "e2e": {
      "cache": false
    }
  }
}
```

Create `tsconfig.base.json`:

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
    "baseUrl": ".",
    "paths": {
      "@shared/metrics": ["packages/shared/metrics/src/index.ts"],
      "@shared/playwright": ["packages/shared/playwright/src/index.ts"],
      "@domain/reddit": ["packages/domain/reddit/src/index.ts"]
    }
  }
}
```

Create `.gitignore`:

```gitignore
node_modules/
.nx/
dist/
coverage/
playwright-report/
test-results/
blob-report/
.env
.env.*
!.env.example
```

- [ ] **Step 2: Add root ESLint module-boundary enforcement**

Create `eslint.config.mjs`:

```js
import nx from '@nx/eslint-plugin';
import js from '@eslint/js';
import tseslint from 'typescript-eslint';

export default [
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...nx.configs['flat/base'],
  ...nx.configs['flat/typescript'],
  {
    files: ['**/*.ts', '**/*.tsx', '**/*.js', '**/*.jsx'],
    rules: {
      '@nx/enforce-module-boundaries': [
        'error',
        {
          enforceBuildableLibDependency: true,
          allow: [],
          depConstraints: [
            {
              sourceTag: 'scope:app',
              onlyDependOnLibsWithTags: ['scope:shared', 'scope:domain']
            },
            {
              sourceTag: 'scope:domain',
              onlyDependOnLibsWithTags: ['scope:shared']
            },
            {
              sourceTag: 'scope:shared',
              onlyDependOnLibsWithTags: ['scope:shared']
            },
            {
              sourceTag: 'type:metrics',
              onlyDependOnLibsWithTags: ['type:metrics']
            }
          ]
        }
      ]
    }
  }
];
```

- [ ] **Step 3: Update README with milestone scope**

Replace `README.md` with:

```md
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
```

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
```

- [ ] **Step 4: Install dependencies**

Run:

```bash
pnpm install --reporter=silent
```

Expected: command exits with status 0 and creates `pnpm-lock.yaml`.

- [ ] **Step 5: Run Nx project listing before projects exist**

Run:

```bash
pnpm exec nx show projects
```

Expected: command exits with status 0 and prints no project names or an empty project list. This confirms Nx starts before project files are added.

- [ ] **Step 6: Commit root tooling**

Run:

```bash
git add package.json pnpm-workspace.yaml nx.json tsconfig.base.json eslint.config.mjs .gitignore README.md pnpm-lock.yaml
git commit -m "chore: configure nx pnpm workspace"
```

---

## Task 2: Add Shared Metrics Package

**Files:**
- Create: `packages/shared/metrics/package.json`
- Create: `packages/shared/metrics/project.json`
- Create: `packages/shared/metrics/tsconfig.json`
- Create: `packages/shared/metrics/src/types.ts`
- Create: `packages/shared/metrics/src/index.ts`

- [ ] **Step 1: Write a temporary consumer test to define the public API**

Create `packages/shared/metrics/src/index.test-d.ts`:

```ts
import type { E2eRunMetric, E2eScenarioResult } from './index.js';

const run: E2eRunMetric = {
  runId: 'local-run-1',
  projectName: 'reddit-e2e-raw',
  startedAt: '2026-05-17T00:00:00.000Z'
};

const result: E2eScenarioResult = {
  runId: run.runId,
  scenarioId: 'local-placeholder',
  passed: true,
  durationMs: 25,
  retryCount: 0
};

void result;
```

- [ ] **Step 2: Run typecheck and confirm the API is missing**

Run:

```bash
pnpm exec tsc -p packages/shared/metrics/tsconfig.json --noEmit
```

Expected: FAIL because `packages/shared/metrics/tsconfig.json` does not exist yet.

- [ ] **Step 3: Add metrics package config**

Create `packages/shared/metrics/package.json`:

```json
{
  "name": "@shared/metrics",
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

Create `packages/shared/metrics/project.json`:

```json
{
  "name": "shared-metrics",
  "$schema": "../../../node_modules/nx/schemas/project-schema.json",
  "projectType": "library",
  "sourceRoot": "packages/shared/metrics/src",
  "tags": ["scope:shared", "type:metrics"],
  "targets": {
    "build": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p packages/shared/metrics/tsconfig.json"
      }
    },
    "typecheck": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p packages/shared/metrics/tsconfig.json --noEmit"
      }
    },
    "lint": {
      "executor": "nx:run-commands",
      "options": {
        "command": "eslint packages/shared/metrics/**/*.ts"
      }
    }
  }
}
```

Create `packages/shared/metrics/tsconfig.json`:

```json
{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "noEmitOnError": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["dist", "node_modules"]
}
```

- [ ] **Step 4: Add metrics types and public exports**

Create `packages/shared/metrics/src/types.ts`:

```ts
export interface E2eRunMetric {
  runId: string;
  projectName: string;
  startedAt: string;
  completedAt?: string;
}

export interface E2eScenarioResult {
  runId: string;
  scenarioId: string;
  passed: boolean;
  durationMs: number;
  retryCount: number;
  errorMessage?: string;
}
```

Create `packages/shared/metrics/src/index.ts`:

```ts
export type { E2eRunMetric, E2eScenarioResult } from './types.js';
```

- [ ] **Step 5: Run typecheck and build**

Run:

```bash
pnpm exec nx typecheck shared-metrics
pnpm exec nx build shared-metrics
```

Expected: both commands pass.

- [ ] **Step 6: Remove temporary type test**

Run:

```bash
rm -f packages/shared/metrics/src/index.test-d.ts
```

- [ ] **Step 7: Commit metrics package**

Run:

```bash
git add packages/shared/metrics
git commit -m "feat: add shared metrics package"
```

---

## Task 3: Add Reddit Domain Package

**Files:**
- Create: `packages/domain/reddit/package.json`
- Create: `packages/domain/reddit/project.json`
- Create: `packages/domain/reddit/tsconfig.json`
- Create: `packages/domain/reddit/src/scenarios.ts`
- Create: `packages/domain/reddit/src/locators.ts`
- Create: `packages/domain/reddit/src/index.ts`

- [ ] **Step 1: Write a temporary consumer test to define the domain API**

Create `packages/domain/reddit/src/index.test-d.ts`:

```ts
import { redditLocatorHints, redditScenarios } from './index.js';

const firstScenario = redditScenarios[0];
const searchInputLabel = redditLocatorHints.searchInput.label;

if (firstScenario.id !== 'local-placeholder') {
  throw new Error('Unexpected first scenario id');
}

void searchInputLabel;
```

- [ ] **Step 2: Run typecheck and confirm package config is missing**

Run:

```bash
pnpm exec tsc -p packages/domain/reddit/tsconfig.json --noEmit
```

Expected: FAIL because `packages/domain/reddit/tsconfig.json` does not exist yet.

- [ ] **Step 3: Add Reddit domain package config**

Create `packages/domain/reddit/package.json`:

```json
{
  "name": "@domain/reddit",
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

Create `packages/domain/reddit/project.json`:

```json
{
  "name": "domain-reddit",
  "$schema": "../../../node_modules/nx/schemas/project-schema.json",
  "projectType": "library",
  "sourceRoot": "packages/domain/reddit/src",
  "tags": ["scope:domain", "domain:reddit", "type:util"],
  "targets": {
    "build": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p packages/domain/reddit/tsconfig.json"
      }
    },
    "typecheck": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p packages/domain/reddit/tsconfig.json --noEmit"
      }
    },
    "lint": {
      "executor": "nx:run-commands",
      "options": {
        "command": "eslint packages/domain/reddit/**/*.ts"
      }
    }
  }
}
```

Create `packages/domain/reddit/tsconfig.json`:

```json
{
  "extends": "../../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true,
    "noEmitOnError": true
  },
  "include": ["src/**/*.ts"],
  "exclude": ["dist", "node_modules"]
}
```

- [ ] **Step 4: Add Reddit scenario and locator metadata**

Create `packages/domain/reddit/src/scenarios.ts`:

```ts
export interface RedditScenario {
  id: string;
  title: string;
  query: string;
  expectedText: string;
}

export const redditScenarios: readonly RedditScenario[] = [
  {
    id: 'local-placeholder',
    title: 'Render a deterministic local Reddit-like search result',
    query: 'Playwright testing',
    expectedText: 'Playwright testing discussion'
  }
];
```

Create `packages/domain/reddit/src/locators.ts`:

```ts
export interface LocatorHint {
  label: string;
  testId: string;
}

export const redditLocatorHints = {
  searchInput: {
    label: 'Search Reddit',
    testId: 'reddit-search-input'
  },
  firstResult: {
    label: 'First search result',
    testId: 'reddit-first-result'
  }
} as const satisfies Record<string, LocatorHint>;
```

Create `packages/domain/reddit/src/index.ts`:

```ts
export { redditLocatorHints } from './locators.js';
export type { LocatorHint } from './locators.js';
export { redditScenarios } from './scenarios.js';
export type { RedditScenario } from './scenarios.js';
```

- [ ] **Step 5: Run typecheck and build**

Run:

```bash
pnpm exec nx typecheck domain-reddit
pnpm exec nx build domain-reddit
```

Expected: both commands pass.

- [ ] **Step 6: Remove temporary type test**

Run:

```bash
rm -f packages/domain/reddit/src/index.test-d.ts
```

- [ ] **Step 7: Commit Reddit domain package**

Run:

```bash
git add packages/domain/reddit
git commit -m "feat: add reddit domain package"
```

---

## Task 4: Add Shared Playwright Package

**Files:**
- Create: `packages/shared/playwright/package.json`
- Create: `packages/shared/playwright/project.json`
- Create: `packages/shared/playwright/tsconfig.json`
- Create: `packages/shared/playwright/src/local-page.ts`
- Create: `packages/shared/playwright/src/index.ts`

- [ ] **Step 1: Write a temporary consumer test to define the Playwright helper API**

Create `packages/shared/playwright/src/index.test-d.ts`:

```ts
import { buildLocalSearchPageHtml } from './index.js';

const html = buildLocalSearchPageHtml({
  searchTestId: 'reddit-search-input',
  resultTestId: 'reddit-first-result',
  query: 'Playwright testing',
  resultText: 'Playwright testing discussion'
});

if (!html.includes('Playwright testing discussion')) {
  throw new Error('Expected result text in generated HTML');
}
```

- [ ] **Step 2: Run typecheck and confirm package config is missing**

Run:

```bash
pnpm exec tsc -p packages/shared/playwright/tsconfig.json --noEmit
```

Expected: FAIL because `packages/shared/playwright/tsconfig.json` does not exist yet.

- [ ] **Step 3: Add Playwright package config**

Create `packages/shared/playwright/package.json`:

```json
{
  "name": "@shared/playwright",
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
  },
  "dependencies": {
    "@playwright/test": "workspace:*"
  }
}
```

Create `packages/shared/playwright/project.json`:

```json
{
  "name": "shared-playwright",
  "$schema": "../../../node_modules/nx/schemas/project-schema.json",
  "projectType": "library",
  "sourceRoot": "packages/shared/playwright/src",
  "tags": ["scope:shared", "type:util"],
  "targets": {
    "build": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p packages/shared/playwright/tsconfig.json"
      }
    },
    "typecheck": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p packages/shared/playwright/tsconfig.json --noEmit"
      }
    },
    "lint": {
      "executor": "nx:run-commands",
      "options": {
        "command": "eslint packages/shared/playwright/**/*.ts"
      }
    }
  }
}
```

Create `packages/shared/playwright/tsconfig.json`:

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

- [ ] **Step 4: Add deterministic local page helper**

Create `packages/shared/playwright/src/local-page.ts`:

```ts
export interface LocalSearchPageInput {
  searchTestId: string;
  resultTestId: string;
  query: string;
  resultText: string;
}

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function buildLocalSearchPageHtml(input: LocalSearchPageInput): string {
  const query = escapeHtml(input.query);
  const resultText = escapeHtml(input.resultText);
  const searchTestId = escapeHtml(input.searchTestId);
  const resultTestId = escapeHtml(input.resultTestId);

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <title>Local Reddit-like Search</title>
  </head>
  <body>
    <main>
      <label for="search">Search Reddit</label>
      <input id="search" data-testid="${searchTestId}" value="${query}" />
      <article data-testid="${resultTestId}">
        <h1>${resultText}</h1>
      </article>
    </main>
  </body>
</html>`;
}
```

Create `packages/shared/playwright/src/index.ts`:

```ts
export { buildLocalSearchPageHtml } from './local-page.js';
export type { LocalSearchPageInput } from './local-page.js';
```

- [ ] **Step 5: Run typecheck and build**

Run:

```bash
pnpm exec nx typecheck shared-playwright
pnpm exec nx build shared-playwright
```

Expected: both commands pass.

- [ ] **Step 6: Remove temporary type test**

Run:

```bash
rm -f packages/shared/playwright/src/index.test-d.ts
```

- [ ] **Step 7: Commit Playwright package**

Run:

```bash
git add packages/shared/playwright
git commit -m "feat: add shared playwright package"
```

---

## Task 5: Add Deterministic Raw Reddit Playwright App

**Files:**
- Create: `apps/reddit-e2e-raw/package.json`
- Create: `apps/reddit-e2e-raw/project.json`
- Create: `apps/reddit-e2e-raw/tsconfig.json`
- Create: `apps/reddit-e2e-raw/playwright.config.ts`
- Create: `apps/reddit-e2e-raw/src/tests/local-placeholder.spec.ts`

- [ ] **Step 1: Write the failing app test first**

Create `apps/reddit-e2e-raw/src/tests/local-placeholder.spec.ts`:

```ts
import { expect, test } from '@playwright/test';
import { redditLocatorHints, redditScenarios } from '@domain/reddit';
import { buildLocalSearchPageHtml } from '@shared/playwright';

const scenario = redditScenarios[0];

test('renders deterministic local Reddit-like search result', async ({ page }) => {
  await page.setContent(
    buildLocalSearchPageHtml({
      searchTestId: redditLocatorHints.searchInput.testId,
      resultTestId: redditLocatorHints.firstResult.testId,
      query: scenario.query,
      resultText: scenario.expectedText
    })
  );

  await expect(page.getByTestId(redditLocatorHints.searchInput.testId)).toHaveValue(scenario.query);
  await expect(page.getByTestId(redditLocatorHints.firstResult.testId)).toContainText(scenario.expectedText);
});
```

- [ ] **Step 2: Run app e2e and confirm config is missing**

Run:

```bash
pnpm exec nx e2e reddit-e2e-raw
```

Expected: FAIL because the `reddit-e2e-raw` Nx project does not exist yet.

- [ ] **Step 3: Add app package and Nx project config**

Create `apps/reddit-e2e-raw/package.json`:

```json
{
  "name": "reddit-e2e-raw",
  "version": "0.1.0",
  "private": true,
  "type": "module"
}
```

Create `apps/reddit-e2e-raw/project.json`:

```json
{
  "name": "reddit-e2e-raw",
  "$schema": "../../node_modules/nx/schemas/project-schema.json",
  "projectType": "application",
  "sourceRoot": "apps/reddit-e2e-raw/src",
  "tags": ["scope:app", "type:e2e", "domain:reddit"],
  "targets": {
    "build": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p apps/reddit-e2e-raw/tsconfig.json --noEmit"
      }
    },
    "typecheck": {
      "executor": "nx:run-commands",
      "options": {
        "command": "tsc -p apps/reddit-e2e-raw/tsconfig.json --noEmit"
      }
    },
    "lint": {
      "executor": "nx:run-commands",
      "options": {
        "command": "eslint apps/reddit-e2e-raw/**/*.ts"
      }
    },
    "e2e": {
      "executor": "nx:run-commands",
      "options": {
        "command": "playwright test -c apps/reddit-e2e-raw/playwright.config.ts"
      }
    }
  }
}
```

Create `apps/reddit-e2e-raw/tsconfig.json`:

```json
{
  "extends": "../../tsconfig.base.json",
  "compilerOptions": {
    "rootDir": "src",
    "outDir": "dist",
    "noEmit": true,
    "types": ["node", "@playwright/test"]
  },
  "include": ["src/**/*.ts", "playwright.config.ts"],
  "exclude": ["dist", "node_modules"]
}
```

Create `apps/reddit-e2e-raw/playwright.config.ts`:

```ts
import { defineConfig, devices } from '@playwright/test';

export default defineConfig({
  testDir: './src/tests',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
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

- [ ] **Step 4: Install Playwright browser binaries**

Run:

```bash
pnpm exec playwright install chromium
```

Expected: Chromium browser dependency is available for local Playwright runs.

- [ ] **Step 5: Run app typecheck and e2e**

Run:

```bash
pnpm exec nx typecheck reddit-e2e-raw
pnpm exec nx e2e reddit-e2e-raw
```

Expected: typecheck passes and Playwright reports 1 passing test.

- [ ] **Step 6: Commit raw app**

Run:

```bash
git add apps/reddit-e2e-raw
git commit -m "feat: add deterministic raw reddit e2e app"
```

---

## Task 6: Verify Workspace Boundaries And Root Commands

**Files:**
- Modify if needed: `eslint.config.mjs`
- Modify if needed: project `project.json` files
- Modify if needed: `README.md`

- [ ] **Step 1: Verify Nx discovers all projects**

Run:

```bash
pnpm exec nx show projects
```

Expected output includes exactly these project names among any Nx formatting lines:

```text
domain-reddit
reddit-e2e-raw
shared-metrics
shared-playwright
```

- [ ] **Step 2: Run typecheck for all projects**

Run:

```bash
pnpm run typecheck
```

Expected: all four projects pass.

- [ ] **Step 3: Run build for all projects**

Run:

```bash
pnpm run build
```

Expected: all package builds pass and the app build target typechecks successfully.

- [ ] **Step 4: Run lint for all projects**

Run:

```bash
pnpm run lint
```

Expected: ESLint passes and Nx module-boundary rules do not report violations.

- [ ] **Step 5: Run deterministic e2e test**

Run:

```bash
pnpm run e2e
```

Expected: Playwright reports 1 passing Chromium test. The command must not access Reddit or any external URL.

- [ ] **Step 6: Inspect git status**

Run:

```bash
git status --short
```

Expected: only intentional files are changed. No `dist/`, `.nx/`, `test-results/`, or `playwright-report/` files are staged.

- [ ] **Step 7: Commit final verification adjustments if any files changed**

If `git status --short` shows changes, run:

```bash
git add README.md package.json pnpm-workspace.yaml nx.json tsconfig.base.json eslint.config.mjs .gitignore apps packages pnpm-lock.yaml
git commit -m "chore: verify skeleton workspace"
```

Expected: commit succeeds. If there are no changes, skip this commit.

---

## Acceptance Criteria

- `pnpm install --reporter=silent` exits successfully.
- `pnpm exec nx show projects` lists `reddit-e2e-raw`, `shared-playwright`, `shared-metrics`, and `domain-reddit`.
- `pnpm run typecheck` passes.
- `pnpm run build` passes.
- `pnpm run lint` passes and enforces module boundaries.
- `pnpm run e2e` runs one deterministic local Playwright test.
- No live Reddit URL is used in milestone-one tests.
- Every project has `project.json`, `package.json`, `tsconfig.json`, and `src/index.ts` where applicable.
- `@shared/metrics`, `@shared/playwright`, and `@domain/reddit` path aliases resolve.
- README documents commands, boundaries, milestone scope, and deferred work.

## Self-Review Notes

- Spec coverage: The plan covers root tooling, Nx + pnpm, three buildable packages, one deterministic app, path aliases, module-boundary tags, README docs, and verification commands.
- Completeness scan: The plan contains concrete file contents, commands, expected results, and no unfinished milestone-scope instructions.
- Type consistency: Public names are consistent across tasks: `E2eRunMetric`, `E2eScenarioResult`, `redditScenarios`, `redditLocatorHints`, `buildLocalSearchPageHtml`, and `LocalSearchPageInput`.
