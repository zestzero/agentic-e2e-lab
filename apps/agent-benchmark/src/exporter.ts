import { cp, lstat, mkdir, mkdtemp, readFile, readlink, readdir, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { ProcessRunner } from './process.js';
import type { SubjectDefinition } from './types.js';

export interface ExportedSubject {
  root: string;
  commit: string;
  generatedTestDirectory: string;
}

const forbiddenPathParts = [
  '/src/tests/',
  '/src/generated-tests/',
  '/bdd.',
  '/scenarios.',
  '/fixtures/',
  '/mutations/',
  '/agent-benchmark/',
  '/node_modules/',
  '/dist/',
  '/test-results/',
  '/playwright-report/'
];

async function exists(filePath: string): Promise<boolean> {
  try {
    await lstat(filePath);
    return true;
  } catch {
    return false;
  }
}

async function copyNeutralTree(source: string, destination: string): Promise<void> {
  await cp(source, destination, {
    recursive: true,
    filter: (candidate) => {
      const normalized = candidate.replaceAll('\\', '/');
      const segments = normalized.split('/');
      const generatedDirectory = segments.includes('tests') || segments.includes('generated-tests');
      const generatedArtifact = ['node_modules', 'dist', 'test-results', 'playwright-report'].some((segment) =>
        segments.includes(segment)
      );
      return (
        !generatedDirectory &&
        !generatedArtifact &&
        !forbiddenPathParts.some((part) => normalized.includes(part)) &&
        !normalized.endsWith('/bdd.ts')
      );
    }
  });
}

function snapshotPackage(subject: SubjectDefinition): string {
  return `${JSON.stringify(
    {
      name: `${subject.id}-agent-subject`,
      version: '0.0.0',
      private: true,
      type: 'module',
      packageManager: 'pnpm@9.0.0',
      scripts: {
        'test:generated': `playwright test -c ${subject.appRoot}/playwright.agent.config.ts`,
        build: `vite build --config ${subject.appRoot}/vite.config.ts`
      },
      devDependencies: {
        '@playwright/test': '1.60.0',
        '@types/node': '25.8.0',
        '@types/react': '19.2.17',
        '@types/react-dom': '19.2.3',
        '@vitejs/plugin-react': '6.0.3',
        typescript: '6.0.3',
        vite: '8.1.5'
      }
    },
    null,
    2
  )}\n`;
}

function snapshotTsconfig(subject: SubjectDefinition): string {
  const alias = subject.id === 'ops-dashboard' ? '@domain/ops-dashboard' : '@domain/tempo';
  return `${JSON.stringify(
    {
      compilerOptions: {
        target: 'ES2022',
        module: 'NodeNext',
        moduleResolution: 'NodeNext',
        strict: true,
        esModuleInterop: true,
        skipLibCheck: true,
        forceConsistentCasingInFileNames: true,
        baseUrl: '.',
        paths: { [alias]: [`${subject.domainRoot}/src/index.ts`] }
      }
    },
    null,
    2
  )}\n`;
}

function neutralAgentInstructions(subject: SubjectDefinition): string {
  return `# Subject repository instructions

This repository contains one deterministic local web application: ${subject.id}.

- Keep application and domain source unchanged.
- New Playwright coverage belongs only in \`${subject.generatedTestDirectory}\`.
- Run \`pnpm run test:generated\` for verification.
- Tests must not depend on external network access.
`;
}

function agentPlaywrightConfig(subject: SubjectDefinition): string {
  const relativeTestDir = path.posix.relative(subject.appRoot, subject.generatedTestDirectory);
  return `import { defineConfig, devices } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const appDir = fileURLToPath(new URL('.', import.meta.url));

export default defineConfig({
  testDir: './${relativeTestDir}',
  fullyParallel: true,
  forbidOnly: true,
  retries: 0,
  reporter: [['list']],
  use: { baseURL: 'http://127.0.0.1:${subject.appPort}', trace: 'off' },
  webServer: {
    command: 'pnpm exec vite --host 127.0.0.1 --port ${subject.appPort} --strictPort',
    cwd: appDir,
    reuseExistingServer: false,
    timeout: 120000,
    url: 'http://127.0.0.1:${subject.appPort}'
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }]
});
`;
}

export async function exportSubject(
  workspaceRoot: string,
  destination: string,
  subject: SubjectDefinition,
  runner: ProcessRunner
): Promise<ExportedSubject> {
  await rm(destination, { recursive: true, force: true });
  await mkdir(destination, { recursive: true });

  for (const relativeRoot of [subject.appRoot, subject.domainRoot]) {
    const source = path.join(workspaceRoot, relativeRoot);
    if (!(await exists(source))) throw new Error(`Subject source is missing: ${relativeRoot}`);
    await copyNeutralTree(source, path.join(destination, relativeRoot));
  }

  await writeFile(path.join(destination, 'package.json'), snapshotPackage(subject));
  await writeFile(path.join(destination, 'tsconfig.base.json'), snapshotTsconfig(subject));
  await writeFile(path.join(destination, 'pnpm-workspace.yaml'), 'packages:\n  - "apps/*"\n  - "packages/domain/*"\n');
  await writeFile(path.join(destination, '.gitignore'), 'node_modules/\ndist/\ntest-results/\nplaywright-report/\n');
  await writeFile(path.join(destination, 'AGENTS.md'), neutralAgentInstructions(subject));
  await writeFile(
    path.join(destination, subject.appRoot, 'package.json'),
    `${JSON.stringify(
      {
        name: subject.id,
        version: '0.0.0',
        private: true,
        type: 'module',
        dependencies: {
          [subject.id === 'ops-dashboard' ? '@domain/ops-dashboard' : '@domain/tempo']: 'workspace:*',
          react: '19.2.7',
          'react-dom': '19.2.7'
        }
      },
      null,
      2
    )}\n`
  );
  await writeFile(path.join(destination, subject.appRoot, 'playwright.agent.config.ts'), agentPlaywrightConfig(subject));
  await mkdir(path.join(destination, subject.generatedTestDirectory), { recursive: true });

  const domainIndex = path.join(destination, subject.domainRoot, 'src/index.ts');
  const indexSource = await readFile(domainIndex, 'utf8');
  await writeFile(
    domainIndex,
    indexSource
      .split(/\r?\n/)
      .filter(
        (line) =>
          !line.includes("from './bdd.js'") &&
          !line.includes("from './bdd'") &&
          !line.includes("from './scenarios.js'") &&
          !line.includes("from './scenarios'")
      )
      .join('\n')
  );

  const dependencyStage = await mkdtemp(path.join(path.dirname(destination), '.dependency-stage-'));
  const developmentStage = await mkdtemp(path.join(path.dirname(destination), '.development-stage-'));
  try {
    await runRequired(
      runner,
      'pnpm',
      ['--offline', '--ignore-scripts', '--filter', subject.id, 'deploy', dependencyStage, '--reporter=silent'],
      workspaceRoot,
      5 * 60_000
    );
    await cp(path.join(dependencyStage, 'node_modules'), path.join(destination, 'node_modules'), {
      recursive: true,
      verbatimSymlinks: true
    });
    await runRequired(
      runner,
      'pnpm',
      ['--offline', '--ignore-scripts', '--filter', subject.id, 'deploy', '--dev', developmentStage, '--reporter=silent'],
      workspaceRoot,
      5 * 60_000
    );
    await cp(path.join(developmentStage, 'node_modules'), path.join(destination, 'node_modules'), {
      recursive: true,
      force: true,
      verbatimSymlinks: true
    });
  } finally {
    await rm(dependencyStage, { recursive: true, force: true });
    await rm(developmentStage, { recursive: true, force: true });
  }
  await assertLocalNodeModules(destination);

  await runRequired(runner, 'git', ['init', '--quiet'], destination);
  await runRequired(runner, 'git', ['config', 'user.name', 'Agent Benchmark'], destination);
  await runRequired(runner, 'git', ['config', 'user.email', 'agent-benchmark@invalid.local'], destination);
  await runRequired(runner, 'git', ['add', '.'], destination);
  await runRequired(runner, 'git', ['commit', '--quiet', '-m', 'neutral subject snapshot'], destination);
  const revision = await runRequired(runner, 'git', ['rev-parse', 'HEAD'], destination);

  return {
    root: destination,
    commit: revision.stdout.trim(),
    generatedTestDirectory: subject.generatedTestDirectory
  };
}

async function runRequired(
  runner: ProcessRunner,
  command: string,
  args: string[],
  cwd: string,
  timeoutMs = 120_000
) {
  const result = await runner.run(command, args, { cwd, timeoutMs });
  if (result.exitStatus !== 0) {
    throw new Error(`${command} ${args.join(' ')} failed: ${result.stderr || result.stdout}`);
  }
  return result;
}

export async function assertSubjectIsolation(exportedRoot: string, subject: SubjectDefinition): Promise<void> {
  const opposite = subject.id === 'ops-dashboard' ? 'tempo-marketing' : 'ops-dashboard';
  const files = await listFiles(exportedRoot);
  const violations: string[] = [];

  for (const relativePath of files) {
    const normalized = relativePath.replaceAll('\\', '/');
    if (
      normalized.startsWith('.git/') ||
      normalized.startsWith('node_modules/') ||
      normalized === 'playwright.agent.config.ts'
    ) {
      continue;
    }
    if (
      normalized.includes(opposite) ||
      normalized.includes('agent-benchmark') ||
      normalized.includes('/src/tests/') ||
      normalized.endsWith('/bdd.ts')
    ) {
      violations.push(normalized);
      continue;
    }
    const contents = await readFile(path.join(exportedRoot, relativePath), 'utf8').catch(() => '');
    if (contents.includes('BDD acceptance feature:') || contents.includes('Feature: SaaS operations dashboard')) {
      violations.push(normalized);
    }
  }

  if (violations.length > 0) {
    throw new Error(`Subject isolation failed for ${subject.id}: ${violations.join(', ')}`);
  }
}

export async function cloneExportedSubject(
  seed: ExportedSubject,
  destination: string,
  runner: ProcessRunner
): Promise<ExportedSubject> {
  await rm(destination, { recursive: true, force: true });
  await mkdir(path.dirname(destination), { recursive: true });
  await runRequired(runner, 'git', ['clone', '--quiet', '--local', '--no-hardlinks', seed.root, destination], path.dirname(destination));
  await cp(path.join(seed.root, 'node_modules'), path.join(destination, 'node_modules'), {
    recursive: true,
    verbatimSymlinks: true
  });
  await assertLocalNodeModules(destination);
  const revision = await runRequired(runner, 'git', ['rev-parse', 'HEAD'], destination);
  if (revision.stdout.trim() !== seed.commit) {
    throw new Error(`Cloned subject commit differs from seed ${seed.commit}.`);
  }
  return { root: destination, commit: seed.commit, generatedTestDirectory: seed.generatedTestDirectory };
}

async function assertLocalNodeModules(repositoryRoot: string): Promise<void> {
  const nodeModulesRoot = path.resolve(repositoryRoot, 'node_modules');
  const pending = [nodeModulesRoot];
  while (pending.length > 0) {
    const directory = pending.pop();
    if (!directory) continue;
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      const candidate = path.join(directory, entry.name);
      if (entry.isSymbolicLink()) {
        const target = path.resolve(path.dirname(candidate), await readlink(candidate));
        if (target !== nodeModulesRoot && !target.startsWith(`${nodeModulesRoot}${path.sep}`)) {
          await rm(candidate, { force: true });
        }
      } else if (entry.isDirectory()) {
        pending.push(candidate);
      }
    }
  }
}

async function listFiles(root: string, relative = ''): Promise<string[]> {
  const directory = path.join(root, relative);
  const entries = await readdir(directory, { withFileTypes: true });
  const output: string[] = [];
  for (const entry of entries) {
    const child = path.join(relative, entry.name);
    if (entry.isSymbolicLink()) continue;
    if (entry.isDirectory()) output.push(...(await listFiles(root, child)));
    else output.push(child);
  }
  return output;
}
