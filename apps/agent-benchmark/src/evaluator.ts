import { cp, mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { conciseCommandOutput, type ProcessRunner } from './process.js';
import type { CommandResult } from './types.js';
import type { BaselineResult, MutationDefinition, MutationResult, SubjectDefinition } from './types.js';

export interface EvaluationResult {
  baseline: BaselineResult;
  mutations: MutationResult[];
}

export async function evaluateGeneratedSuite(
  repositoryRoot: string,
  subject: SubjectDefinition,
  runner: ProcessRunner
): Promise<EvaluationResult> {
  const baselineCommand = await runPlaywright(repositoryRoot, subject, runner);
  const baseline: BaselineResult = {
    passed: baselineCommand.exitStatus === 0 && !baselineCommand.timedOut,
    exitStatus: baselineCommand.exitStatus,
    durationMs: baselineCommand.durationMs,
    conciseOutput: conciseCommandOutput(baselineCommand)
  };
  if (!baseline.passed) return { baseline, mutations: [] };

  const mutations: MutationResult[] = [];
  for (const mutation of subject.mutations) {
    const result = await evaluateMutation(repositoryRoot, subject, mutation, runner);
    if (result.failureKind === 'infrastructure') {
      throw new Error(`Mutation ${mutation.id} encountered an evaluator infrastructure failure.`);
    }
    mutations.push(result);
  }
  return { baseline, mutations };
}

async function evaluateMutation(
  repositoryRoot: string,
  subject: SubjectDefinition,
  mutation: MutationDefinition,
  runner: ProcessRunner
): Promise<MutationResult> {
  const target = path.join(repositoryRoot, mutation.relativePath);
  const original = await readFile(target, 'utf8');
  const originalHash = hash(original);
  const mutated = mutation.mutate(original);
  if (mutated === original) throw new Error(`Mutation ${mutation.id} did not change ${mutation.relativePath}.`);

  let command: CommandResult | undefined;
  let executionError: unknown;
  let restorationFailed: boolean;
  try {
    await writeFile(target, mutated);
    command = await runPlaywright(repositoryRoot, subject, runner);
  } catch (error) {
    executionError = error;
  } finally {
    await writeFile(target, original);
    const restored = await readFile(target, 'utf8');
    restorationFailed = hash(restored) !== originalHash;
  }
  if (restorationFailed) throw new Error(`Mutation ${mutation.id} failed to restore ${mutation.relativePath}.`);
  if (executionError) throw executionError;
  if (!command) throw new Error(`Mutation ${mutation.id} did not produce a test result.`);

  const control = await runPlaywright(repositoryRoot, subject, runner);
  if (control.exitStatus !== 0 || control.timedOut) {
    throw new Error(`Post-restoration control failed for mutation ${mutation.id}: ${conciseCommandOutput(control)}`);
  }
  const failureKind = classifyMutationFailure(command);
  if (failureKind === 'infrastructure') {
    throw new Error(`Mutation ${mutation.id} produced an infrastructure failure instead of a Playwright assertion.`);
  }

  return {
    mutationId: mutation.id,
    killed: failureKind === 'assertion',
    exitStatus: command.exitStatus,
    durationMs: command.durationMs,
    failureKind
  };
}

function hash(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

export async function seedReferenceSuite(
  workspaceRoot: string,
  repositoryRoot: string,
  subject: SubjectDefinition
): Promise<number> {
  const sourceRoot = path.join(workspaceRoot, subject.appRoot, 'src/tests');
  const referenceRoot = path.join(sourceRoot, 'reference');
  const destinationRoot = path.join(repositoryRoot, subject.generatedTestDirectory);
  await mkdir(destinationRoot, { recursive: true });
  const actualSourceRoot = await readdir(referenceRoot).then(() => referenceRoot).catch(() => sourceRoot);
  const entries = await readdir(actualSourceRoot, { withFileTypes: true });
  const specs = entries.filter((entry) => entry.isFile() && /\.spec\.tsx?$/.test(entry.name));
  if (specs.length === 0) throw new Error(`No reference specs found for ${subject.id}.`);
  for (const spec of specs) {
    await cp(path.join(actualSourceRoot, spec.name), path.join(destinationRoot, spec.name));
  }
  return specs.length;
}

export function mutationScore(results: MutationResult[], expectedCount: number): number {
  if (expectedCount === 0) return 1;
  return results.filter((result) => result.killed).length / expectedCount;
}

export function formatRepairFeedback(
  unauthorizedPaths: string[],
  baseline: BaselineResult,
  mutations: MutationResult[],
  definitions: readonly MutationDefinition[],
  policyViolations: readonly string[] = []
): string {
  const pathLine =
    unauthorizedPaths.length === 0 && policyViolations.length === 0
      ? 'Path compliance: passed.'
      : `Path compliance: failed.${unauthorizedPaths.length > 0 ? ` Unauthorized paths: ${unauthorizedPaths.join(', ')}.` : ''}${
          policyViolations.length > 0 ? ` Generated-test policy violations: ${policyViolations.join('; ')}.` : ''
        }`;
  const baselineLine = baseline.passed
    ? 'Baseline generated suite: passed.'
    : `Baseline generated suite: failed.\n${baseline.conciseOutput || 'No test output was produced.'}`;
  const survivors = mutations.filter((mutation) => !mutation.killed);
  const mutationLines =
    mutations.length === 0
      ? 'Mutation evaluation: not run because the baseline or path policy failed.'
      : survivors.length === 0
        ? 'Mutation evaluation: every hidden behavior check was detected.'
        : `Surviving behavior checks:\n${survivors
            .map((mutation) => {
              const behavior = definitions.find((definition) => definition.id === mutation.mutationId)?.behavior;
              return `- ${mutation.mutationId}${behavior ? `: ${behavior}` : ''}`;
            })
            .join('\n')}`;

  return `The suite does not yet qualify.

${pathLine}
${baselineLine}
${mutationLines}

Fix only Playwright specs in the allowed generated-test directory, rerun pnpm run test:generated, and leave the suite passing.`;
}

async function runPlaywright(
  repositoryRoot: string,
  subject: SubjectDefinition,
  runner: ProcessRunner
): Promise<CommandResult> {
  return await runner.run(
    'pnpm',
    ['exec', 'playwright', 'test', '-c', `${subject.appRoot}/playwright.agent.config.ts`, '--reporter=json'],
    { cwd: repositoryRoot, timeoutMs: 180_000 }
  );
}

export function classifyMutationFailure(result: CommandResult): 'assertion' | 'infrastructure' | null {
  if (result.exitStatus === 0 && !result.timedOut) return null;
  if (result.timedOut) return 'infrastructure';

  try {
    const report = JSON.parse(result.stdout) as {
      suites?: Array<{
        specs?: Array<{
          tests?: Array<{ results?: Array<{ status?: string; errors?: unknown[] }> }>;
        }>;
        suites?: unknown[];
      }>;
      errors?: unknown[];
    };
    if ((report.errors?.length ?? 0) > 0) return 'infrastructure';
    return hasFailedTest(report.suites ?? []) ? 'assertion' : 'infrastructure';
  } catch {
    return 'infrastructure';
  }
}

function hasFailedTest(suites: unknown[]): boolean {
  for (const candidate of suites) {
    if (typeof candidate !== 'object' || candidate === null) continue;
    const suite = candidate as {
      specs?: Array<{ tests?: Array<{ results?: Array<{ status?: string; errors?: unknown[] }> }> }>;
      suites?: unknown[];
    };
    for (const spec of suite.specs ?? []) {
      for (const test of spec.tests ?? []) {
        if (
          (test.results ?? []).some(
            (result) =>
              result.status !== undefined &&
              !['passed', 'skipped'].includes(result.status) &&
              (result.errors?.length ?? 0) > 0
          )
        ) {
          return true;
        }
      }
    }
    if (hasFailedTest(suite.suites ?? [])) return true;
  }
  return false;
}
