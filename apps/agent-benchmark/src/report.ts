import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { agentBenchmarkConditions, agentBenchmarkSubjects, summarizeAgentExperiment } from '@shared/metrics';
import type { AgentTrialResult } from '@shared/metrics';
import type { PublishedExperimentReport } from './types.js';

export function createPublishedReport(
  runId: string,
  trials: readonly AgentTrialResult[],
  generatedAt = new Date().toISOString()
): PublishedExperimentReport {
  const sanitizedTrials = trials.map(sanitizeTrial);
  return {
    schemaVersion: 1,
    generatedAt,
    runId,
    methodology:
      'Provider-reported input plus output tokens across up to three turns; qualification requires path compliance, a passing baseline, and all hidden mutations killed.',
    summary: summarizeAgentExperiment(sanitizedTrials),
    trials: sanitizedTrials
  };
}

export async function writePublishedReport(outputDirectory: string, report: PublishedExperimentReport): Promise<void> {
  await mkdir(outputDirectory, { recursive: true });
  await Promise.all([
    writeFile(path.join(outputDirectory, 'latest.json'), `${JSON.stringify(report, null, 2)}\n`),
    writeFile(path.join(outputDirectory, 'latest.md'), renderMarkdownReport(report))
  ]);
}

export function renderMarkdownReport(report: PublishedExperimentReport): string {
  const rows = agentBenchmarkSubjects.flatMap((subject) =>
    agentBenchmarkConditions.map((condition) => {
      const aggregate = report.summary.subjects[subject].conditions[condition];
      return `| ${subject} | ${condition} | ${aggregate.qualifiedCount}/${aggregate.trialCount} | ${formatNumber(
        aggregate.medianTokensToQualification
      )} | ${Math.round(aggregate.firstTurnQualificationRate * 100)}% |`;
    })
  );
  const effects = agentBenchmarkSubjects.map((subject) => {
    const aggregate = report.summary.subjects[subject];
    return `| ${subject} | ${formatNumber(aggregate.medianTokenDelta)} | ${formatPercent(
      aggregate.percentageTokenDelta
    )} |`;
  });
  const trialRows = report.trials.map(
    (trial) =>
      `| ${trial.configuration.ordinal} | ${trial.configuration.subject} | ${trial.configuration.condition} | ${
        trial.configuration.trialNumber
      } | ${trial.qualified ? 'yes' : 'no'} | ${trial.turns.length} | ${trial.tokensSpent} | ${
        trial.tokensToQualification ?? '—'
      } | ${trial.runnerFailure ? 'yes' : 'no'} |`
  );

  return `# BDD Token-Efficiency Agent Experiment

Generated: ${report.generatedAt}

Verdict: **${report.summary.verdict}**

${report.methodology}

| Subject | Condition | Qualified | Median tokens to qualification | First-turn qualification |
| --- | --- | ---: | ---: | ---: |
${rows.join('\n')}

| Subject | BDD median token delta | Percentage delta |
| --- | ---: | ---: |
${effects.join('\n')}

Macro-average percentage delta: ${formatPercent(report.summary.macroAveragePercentageDelta)}

## Trials

| Order | Subject | Condition | Trial | Qualified | Turns | Tokens spent | Tokens to qualification | Runner failure |
| ---: | --- | --- | ---: | --- | ---: | ---: | ---: | --- |
${trialRows.join('\n')}

This is a descriptive 12-trial experiment, not a claim of statistical significance.
`;
}

function sanitizeTrial(trial: AgentTrialResult): AgentTrialResult {
  return {
    ...trial,
    turns: trial.turns.map((turn) => ({
      ...turn,
      unauthorizedPaths: turn.unauthorizedPaths.map(() => '[unauthorized-path]'),
      ...(turn.feedback ? { feedback: '[deterministic evaluator feedback omitted]' } : {})
    })),
    ...(trial.runnerFailure ? { runnerFailure: '[runner failure details omitted]' } : {})
  };
}

function formatNumber(value: number | null): string {
  return value === null ? '—' : String(Math.round(value * 100) / 100);
}

function formatPercent(value: number | null): string {
  return value === null ? '—' : `${Math.round(value * 100) / 100}%`;
}
