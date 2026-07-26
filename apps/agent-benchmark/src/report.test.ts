import assert from 'node:assert/strict';
import test from 'node:test';
import type { AgentTrialResult } from '@shared/metrics';
import { createPublishedReport, renderMarkdownReport } from './report.js';

function trial(ordinal: number, subject: 'ops-dashboard' | 'tempo-marketing', condition: 'with-bdd' | 'without-bdd'): AgentTrialResult {
  const tokens = condition === 'with-bdd' ? 80 : 100;
  return {
    configuration: {
      runId: 'run',
      trialId: `${subject}-${condition}-${ordinal}`,
      ordinal,
      trialNumber: ((ordinal - 1) % 3) + 1,
      subject,
      condition,
      cliVersion: 'codex-cli test',
      model: 'gpt-5.6-sol',
      reasoningEffort: 'medium',
      subjectCommit: 'abc',
      promptHash: 'hash'
    },
    turns: [
      {
        turnNumber: 1,
        codexExitStatus: 0,
        durationMs: 1,
        usage: {
          inputTokens: tokens - 10,
          cachedInputTokens: 0,
          outputTokens: 10,
          reasoningOutputTokens: 0
        },
        compliant: true,
        unauthorizedPaths: [],
        baselinePassed: true,
        baselineExitStatus: 0,
        baselineDurationMs: 1,
        mutations: [],
        mutationScore: 1,
        qualified: true
      }
    ],
    qualified: true,
    aggregateUsage: {
      inputTokens: tokens - 10,
      cachedInputTokens: 0,
      outputTokens: 10,
      reasoningOutputTokens: 0
    },
    tokensSpent: tokens,
    tokensToQualification: tokens,
    durationMs: 1,
    generatedTestFileCount: 1,
    generatedTestLineCount: 10,
    unauthorizedChangeCount: 0
  };
}

test('complete lower-BDD medians produce an evidence-based sanitized report', () => {
  const trials: AgentTrialResult[] = [];
  let ordinal = 1;
  for (const subject of ['ops-dashboard', 'tempo-marketing'] as const) {
    for (const condition of ['without-bdd', 'with-bdd'] as const) {
      for (let index = 0; index < 3; index += 1) trials.push(trial(ordinal++, subject, condition));
    }
  }
  const report = createPublishedReport('run', trials, '2026-07-25T00:00:00.000Z');
  assert.equal(report.summary.verdict, 'supports-hypothesis');
  assert.equal(report.summary.macroAveragePercentageDelta, -20);
  assert.match(renderMarkdownReport(report), /Supports|supports-hypothesis/i);
});
