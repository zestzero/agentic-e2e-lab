import { createHash } from 'node:crypto';
import { mkdir } from 'node:fs/promises';
import { performance } from 'node:perf_hooks';
import { summarizeAgentTrialUsage } from '@shared/metrics';
import { checkGeneratedSuitePolicy } from './compliance.js';
import { CodexJsonlAdapter } from './codex.js';
import { evaluateGeneratedSuite, formatRepairFeedback, mutationScore } from './evaluator.js';
import type { ProcessRunner } from './process.js';
import type {
  AgentTrialResult,
  AgentTurnResult,
  BaselineResult,
  MutationResult,
  SubjectDefinition,
  TrialMatrixEntry
} from './types.js';

export interface RunTrialOptions {
  runId: string;
  entry: TrialMatrixEntry;
  subject: SubjectDefinition;
  prompt: string;
  repositoryRoot: string;
  artifactDirectory: string;
  subjectCommit: string;
  cliVersion: string;
  adapter: CodexJsonlAdapter;
  processRunner: ProcessRunner;
}

export async function runTrial(options: RunTrialOptions): Promise<AgentTrialResult> {
  const started = performance.now();
  const turns: AgentTurnResult[] = [];
  const trialId = `${options.entry.subject}-${options.entry.condition}-${options.entry.trialNumber}`;
  let threadId: string | undefined;
  let nextPrompt = options.prompt;
  let runnerFailure: string | undefined;
  let lastFileCount = 0;
  let lastLineCount = 0;
  let unauthorizedChangeCount = 0;

  await mkdir(options.artifactDirectory, { recursive: true });
  for (let turnNumber = 1; turnNumber <= 3; turnNumber += 1) {
    try {
      const codexTurn =
        turnNumber === 1
          ? await options.adapter.start(nextPrompt, options.repositoryRoot, options.artifactDirectory, turnNumber)
          : await options.adapter.resume(
              requireThreadId(threadId),
              nextPrompt,
              options.repositoryRoot,
              options.artifactDirectory,
              turnNumber
            );
      threadId = codexTurn.threadId;

      const compliance = await checkGeneratedSuitePolicy(
        options.repositoryRoot,
        options.subject.generatedTestDirectory,
        options.processRunner
      );
      lastFileCount = compliance.generatedFileCount;
      lastLineCount = compliance.generatedLineCount;
      unauthorizedChangeCount += compliance.unauthorizedPaths.length + compliance.policyViolations.length;

      let baseline: BaselineResult;
      let mutations: MutationResult[] = [];
      if (compliance.compliant) {
        const evaluation = await evaluateGeneratedSuite(options.repositoryRoot, options.subject, options.processRunner);
        baseline = evaluation.baseline;
        mutations = evaluation.mutations;
      } else {
        baseline = {
          passed: false,
          exitStatus: null,
          durationMs: 0,
          conciseOutput: 'Baseline was not run because generated-test path compliance failed.'
        };
      }

      const score = mutationScore(mutations, options.subject.mutations.length);
      const qualified =
        compliance.compliant &&
        baseline.passed &&
        mutations.length === options.subject.mutations.length &&
        mutations.every((mutation) => mutation.killed);
      const feedback = qualified
        ? undefined
        : formatRepairFeedback(
            compliance.unauthorizedPaths,
            baseline,
            mutations,
            options.subject.mutations,
            compliance.policyViolations
          );
      const evaluationDuration =
        baseline.durationMs + mutations.reduce((total, mutation) => total + mutation.durationMs, 0);
      turns.push({
        turnNumber,
        codexExitStatus: codexTurn.process.exitStatus,
        durationMs: codexTurn.process.durationMs + evaluationDuration,
        usage: codexTurn.usage,
        compliant: compliance.compliant,
        unauthorizedPaths: compliance.unauthorizedPaths,
        baselinePassed: baseline.passed,
        baselineExitStatus: baseline.exitStatus,
        baselineDurationMs: baseline.durationMs,
        mutations,
        mutationScore: score,
        qualified,
        ...(feedback ? { feedback } : {})
      });
      if (qualified) break;
      if (!feedback) throw new Error('Unqualified turn did not produce repair feedback.');
      nextPrompt = feedback;
    } catch (error) {
      runnerFailure = error instanceof Error ? error.message : String(error);
      break;
    }
  }

  const qualified = turns.some((turn) => turn.qualified);
  const usageSummary = summarizeAgentTrialUsage(
    turns.map((turn) => turn.usage),
    qualified
  );
  return {
    configuration: {
      runId: options.runId,
      trialId,
      ordinal: options.entry.ordinal,
      trialNumber: options.entry.trialNumber,
      subject: options.entry.subject,
      condition: options.entry.condition,
      cliVersion: options.cliVersion,
      model: options.adapter.model,
      reasoningEffort: options.adapter.reasoningEffort,
      subjectCommit: options.subjectCommit,
      promptHash: createHash('sha256').update(options.prompt).digest('hex')
    },
    turns,
    qualified,
    ...(runnerFailure ? { runnerFailure } : {}),
    aggregateUsage: usageSummary.aggregateUsage,
    tokensSpent: usageSummary.tokensSpent,
    tokensToQualification: usageSummary.tokensToQualification,
    durationMs: Math.round(performance.now() - started),
    generatedTestFileCount: lastFileCount,
    generatedTestLineCount: lastLineCount,
    unauthorizedChangeCount
  };
}

function requireThreadId(threadId: string | undefined): string {
  if (!threadId) throw new Error('Cannot resume a Codex trial without its thread id.');
  return threadId;
}
