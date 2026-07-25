import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { summarizeAgentTrialUsage } from '@shared/metrics';
import type { AgentTrialResult, CodexUsage } from '@shared/metrics';
import { CodexJsonlAdapter } from './codex.js';
import { evaluateGeneratedSuite, seedReferenceSuite } from './evaluator.js';
import {
  assertSubjectIsolation,
  cloneExportedSubject,
  exportSubject,
  type ExportedSubject
} from './exporter.js';
import { NodeProcessRunner, type ProcessRunner } from './process.js';
import { createPublishedReport, writePublishedReport } from './report.js';
import { assertPromptParity, renderPrompt, subjectDefinitions, trialMatrix } from './subjects.js';
import { runTrial } from './trial.js';
import type { TrialMatrixEntry } from './types.js';

export interface ExperimentOptions {
  workspaceRoot: string;
  artifactRoot: string;
  processRunner?: ProcessRunner;
  codexExecutable?: string;
  now?: () => Date;
}

const noUsage: CodexUsage = {
  inputTokens: 0,
  cachedInputTokens: 0,
  outputTokens: 0,
  reasoningOutputTokens: 0
};

export async function runDryRun(options: ExperimentOptions): Promise<void> {
  const runner = options.processRunner ?? new NodeProcessRunner();
  const dryRunRoot = path.join(options.artifactRoot, 'dry-run');
  await mkdir(dryRunRoot, { recursive: true });

  for (const subject of Object.values(subjectDefinitions)) {
    assertPromptParity(subject);
    const exported = await exportSubject(
      options.workspaceRoot,
      path.join(dryRunRoot, subject.id),
      subject,
      runner
    );
    await assertSubjectIsolation(exported.root, subject);
    await seedReferenceSuite(options.workspaceRoot, exported.root, subject);
    const evaluation = await evaluateGeneratedSuite(exported.root, subject, runner);
    if (!evaluation.baseline.passed) {
      throw new Error(`Reference baseline failed for ${subject.id}: ${evaluation.baseline.conciseOutput}`);
    }
    const survivors = evaluation.mutations.filter((mutation) => !mutation.killed);
    if (survivors.length > 0 || evaluation.mutations.length !== subject.mutations.length) {
      throw new Error(
        `Reference oracle did not kill every ${subject.id} mutation: ${survivors
          .map((mutation) => mutation.mutationId)
          .join(', ')}`
      );
    }
  }

  await writeFile(
    path.join(dryRunRoot, 'result.json'),
    `${JSON.stringify({ ok: true, subjects: Object.keys(subjectDefinitions), modelCalls: 0 }, null, 2)}\n`
  );
}

export async function runPaidExperiment(options: ExperimentOptions): Promise<ReturnType<typeof createPublishedReport>> {
  const runner = options.processRunner ?? new NodeProcessRunner();
  const now = options.now ?? (() => new Date());
  await runDryRun({ ...options, processRunner: runner });
  const runId = now().toISOString().replaceAll(':', '-');
  const runRoot = path.join(options.artifactRoot, 'runs', runId);
  await mkdir(runRoot, { recursive: true });
  const adapter = new CodexJsonlAdapter(runner, { executable: options.codexExecutable });
  const cliVersion = await adapter.preflight(options.workspaceRoot);
  const seeds = new Map<string, ExportedSubject>();
  let seedIndex = 0;
  for (const subject of Object.values(subjectDefinitions)) {
    seedIndex += 1;
    const seed = await exportSubject(
      options.workspaceRoot,
      path.join(runRoot, '.seeds', `subject-${seedIndex}`),
      subject,
      runner
    );
    await assertSubjectIsolation(seed.root, subject);
    seeds.set(subject.id, seed);
  }
  const trials: AgentTrialResult[] = [];

  for (const entry of trialMatrix) {
    const subject = subjectDefinitions[entry.subject];
    const trialRoot = path.join(runRoot, `trial-${String(entry.ordinal).padStart(2, '0')}`);
    const seed = seeds.get(entry.subject);
    if (!seed) throw new Error(`Missing immutable seed for ${entry.subject}.`);
    try {
      assertPromptParity(subject);
      const exported = await cloneExportedSubject(seed, path.join(trialRoot, 'repository'), runner);
      await assertSubjectIsolation(exported.root, subject);
      const result = await runTrial({
        runId,
        entry,
        subject,
        prompt: renderPrompt(subject, entry.condition),
        repositoryRoot: exported.root,
        artifactDirectory: path.join(trialRoot, 'raw'),
        subjectCommit: seed.commit,
        cliVersion,
        adapter,
        processRunner: runner
      });
      trials.push(result);
      await writeFile(path.join(trialRoot, 'trial.json'), `${JSON.stringify(result, null, 2)}\n`);
    } catch (error) {
      const failed = failedTrial(runId, entry, seed.commit, cliVersion, error);
      trials.push(failed);
      await mkdir(trialRoot, { recursive: true });
      await writeFile(path.join(trialRoot, 'trial.json'), `${JSON.stringify(failed, null, 2)}\n`);
    }
  }

  const report = createPublishedReport(runId, trials, now().toISOString());
  if (!report.summary.allScheduledTrialsPresent) {
    throw new Error('Refusing to publish a partial agent experiment summary.');
  }
  await writePublishedReport(path.join(options.artifactRoot, 'latest'), report);
  await writePublishedReport(path.join(runRoot, 'summary'), report);
  await writePublishedReport(path.join(options.workspaceRoot, 'docs', 'benchmarks', 'bdd-token-efficiency'), report);
  return report;
}

function failedTrial(
  runId: string,
  entry: TrialMatrixEntry,
  sourceCommit: string,
  cliVersion: string,
  error: unknown
): AgentTrialResult {
  const usage = summarizeAgentTrialUsage([], false);
  return {
    configuration: {
      runId,
      trialId: `${entry.subject}-${entry.condition}-${entry.trialNumber}`,
      ordinal: entry.ordinal,
      trialNumber: entry.trialNumber,
      subject: entry.subject,
      condition: entry.condition,
      cliVersion,
      model: 'gpt-5.6-sol',
      reasoningEffort: 'medium',
      subjectCommit: sourceCommit,
      promptHash: ''
    },
    turns: [],
    qualified: false,
    runnerFailure: error instanceof Error ? error.message : String(error),
    aggregateUsage: usage.aggregateUsage ?? noUsage,
    tokensSpent: usage.tokensSpent,
    tokensToQualification: null,
    durationMs: 0,
    generatedTestFileCount: 0,
    generatedTestLineCount: 0,
    unauthorizedChangeCount: 0
  };
}
