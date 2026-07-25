import assert from 'node:assert/strict';
import test from 'node:test';
import {
  macroAverage,
  median,
  percentageDelta,
  summarizeAgentExperiment,
  summarizeAgentTrialUsage,
  type AgentBenchmarkCondition,
  type AgentBenchmarkSubject,
  type AgentTrialResult,
  type CodexUsage
} from '@shared/metrics';

const zeroUsage: CodexUsage = {
  inputTokens: 0,
  cachedInputTokens: 0,
  outputTokens: 0,
  reasoningOutputTokens: 0
};

test('usage aggregation counts only input and output in the primary total', () => {
  const result = summarizeAgentTrialUsage(
    [
      { inputTokens: 100, cachedInputTokens: 80, outputTokens: 20, reasoningOutputTokens: 10 },
      { inputTokens: 50, cachedInputTokens: 40, outputTokens: 10, reasoningOutputTokens: 5 }
    ],
    true
  );

  assert.deepEqual(result.aggregateUsage, {
    inputTokens: 150,
    cachedInputTokens: 120,
    outputTokens: 30,
    reasoningOutputTokens: 15
  });
  assert.equal(result.tokensSpent, 180);
  assert.equal(result.tokensToQualification, 180);
  assert.equal(summarizeAgentTrialUsage([zeroUsage], false).tokensToQualification, null);
});

test('descriptive statistics handle even samples, zero baselines, and macro averages', () => {
  assert.equal(median([]), null);
  assert.equal(median([9, 1, 5]), 5);
  assert.equal(median([10, 2, 8, 4]), 6);
  assert.equal(percentageDelta(100, 75), -25);
  assert.equal(percentageDelta(0, 10), null);
  assert.equal(macroAverage([-20, -10]), -15);
});

test('verdict supports the hypothesis only when BDD medians are lower for both subjects', () => {
  const summary = summarizeAgentExperiment(completeTrials({ ops: [120, 80], tempo: [200, 150] }));
  assert.equal(summary.verdict, 'supports-hypothesis');
  assert.equal(summary.subjects['ops-dashboard'].medianTokenDelta, -40);
  assert.ok(Math.abs((summary.macroAveragePercentageDelta ?? 0) - -29.166666666666668) < 1e-10);
});

test('verdict reports mixed and non-supporting complete evidence', () => {
  const mixed = summarizeAgentExperiment(completeTrials({ ops: [120, 80], tempo: [150, 180] }));
  assert.equal(mixed.verdict, 'mixed-evidence');

  const unsupported = summarizeAgentExperiment(completeTrials({ ops: [100, 100], tempo: [150, 180] }));
  assert.equal(unsupported.verdict, 'does-not-support-hypothesis');
});

test('failed trials make the experiment inconclusive and suppress comparative effects', () => {
  const trials = completeTrials({ ops: [120, 80], tempo: [200, 150] });
  trials[0] = {
    ...trials[0],
    qualified: false,
    tokensToQualification: null,
    runnerFailure: 'local runner failure'
  };

  const summary = summarizeAgentExperiment(trials);
  assert.equal(summary.verdict, 'inconclusive');
  assert.equal(summary.allTrialsQualified, false);
  assert.equal(summary.macroAveragePercentageDelta, null);
  assert.equal(summary.subjects['ops-dashboard'].medianTokenDelta, null);
  assert.equal(summary.subjects['ops-dashboard'].conditions['without-bdd'].medianTokensToQualification, null);
});

function completeTrials(input: { ops: [number, number]; tempo: [number, number] }): AgentTrialResult[] {
  const values: Record<AgentBenchmarkSubject, [number, number]> = {
    'ops-dashboard': input.ops,
    'tempo-marketing': input.tempo
  };
  const trials: AgentTrialResult[] = [];
  let ordinal = 0;

  for (const subject of ['ops-dashboard', 'tempo-marketing'] as const) {
    for (const condition of ['without-bdd', 'with-bdd'] as const) {
      const tokenTotal = values[subject][condition === 'without-bdd' ? 0 : 1];
      for (let trialNumber = 1; trialNumber <= 3; trialNumber += 1) {
        ordinal += 1;
        trials.push(trial(subject, condition, trialNumber, ordinal, tokenTotal));
      }
    }
  }
  return trials;
}

function trial(
  subject: AgentBenchmarkSubject,
  condition: AgentBenchmarkCondition,
  trialNumber: number,
  ordinal: number,
  tokenTotal: number
): AgentTrialResult {
  return {
    configuration: {
      runId: 'test-run',
      trialId: `${subject}-${condition}-${trialNumber}`,
      ordinal,
      trialNumber,
      subject,
      condition,
      cliVersion: 'codex-cli test',
      model: 'gpt-5.6-sol',
      reasoningEffort: 'medium',
      subjectCommit: 'subject-commit',
      promptHash: 'prompt-hash'
    },
    turns: [],
    qualified: true,
    aggregateUsage: {
      inputTokens: tokenTotal - 10,
      cachedInputTokens: 0,
      outputTokens: 10,
      reasoningOutputTokens: 0
    },
    tokensSpent: tokenTotal,
    tokensToQualification: tokenTotal,
    durationMs: 1,
    generatedTestFileCount: 1,
    generatedTestLineCount: 10,
    unauthorizedChangeCount: 0
  };
}
