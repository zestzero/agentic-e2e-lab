export const agentBenchmarkSubjects = ['ops-dashboard', 'tempo-marketing'] as const;
export const agentBenchmarkConditions = ['without-bdd', 'with-bdd'] as const;
export const expectedTrialsPerCondition = 3;

export type AgentBenchmarkSubject = (typeof agentBenchmarkSubjects)[number];
export type AgentBenchmarkCondition = (typeof agentBenchmarkConditions)[number];

export type ExperimentVerdict =
  | 'supports-hypothesis'
  | 'mixed-evidence'
  | 'inconclusive'
  | 'does-not-support-hypothesis';

export interface CodexUsage {
  inputTokens: number;
  cachedInputTokens: number;
  outputTokens: number;
  reasoningOutputTokens: number;
}

export type MutationFailureKind = 'assertion' | 'infrastructure' | null;

export interface MutationResult {
  mutationId: string;
  killed: boolean;
  exitStatus: number | null;
  durationMs: number;
  failureKind: MutationFailureKind;
}

export interface AgentTurnResult {
  turnNumber: number;
  codexExitStatus: number | null;
  durationMs: number;
  usage: CodexUsage;
  compliant: boolean;
  unauthorizedPaths: string[];
  baselinePassed: boolean;
  baselineExitStatus: number | null;
  baselineDurationMs: number;
  mutations: MutationResult[];
  mutationScore: number;
  qualified: boolean;
  feedback?: string;
}

export interface AgentTrialConfiguration {
  runId: string;
  trialId: string;
  ordinal: number;
  trialNumber: number;
  subject: AgentBenchmarkSubject;
  condition: AgentBenchmarkCondition;
  cliVersion: string;
  model: string;
  reasoningEffort: string;
  subjectCommit: string;
  promptHash: string;
}

export interface AgentTrialResult {
  configuration: AgentTrialConfiguration;
  turns: AgentTurnResult[];
  qualified: boolean;
  runnerFailure?: string;
  aggregateUsage: CodexUsage;
  tokensSpent: number;
  tokensToQualification: number | null;
  durationMs: number;
  generatedTestFileCount: number;
  generatedTestLineCount: number;
  unauthorizedChangeCount: number;
}

export interface AgentTrialUsageSummary {
  aggregateUsage: CodexUsage;
  tokensSpent: number;
  tokensToQualification: number | null;
}

export interface AgentConditionAggregate {
  subject: AgentBenchmarkSubject;
  condition: AgentBenchmarkCondition;
  trialCount: number;
  qualifiedCount: number;
  finalQualificationRate: number;
  firstTurnQualifiedCount: number;
  firstTurnQualificationRate: number;
  tokensSpent: number[];
  tokensToQualification: number[];
  medianTokensToQualification: number | null;
}

export interface AgentSubjectAggregate {
  subject: AgentBenchmarkSubject;
  conditions: Record<AgentBenchmarkCondition, AgentConditionAggregate>;
  medianTokenDelta: number | null;
  percentageTokenDelta: number | null;
}

export interface AgentExperimentSummary {
  trialCount: number;
  allScheduledTrialsPresent: boolean;
  allTrialsQualified: boolean;
  subjects: Record<AgentBenchmarkSubject, AgentSubjectAggregate>;
  macroAveragePercentageDelta: number | null;
  verdict: ExperimentVerdict;
}

const zeroUsage: CodexUsage = {
  inputTokens: 0,
  cachedInputTokens: 0,
  outputTokens: 0,
  reasoningOutputTokens: 0
};

export function totalCodexTokens(usage: CodexUsage): number {
  return usage.inputTokens + usage.outputTokens;
}

export function sumCodexUsage(usages: readonly CodexUsage[]): CodexUsage {
  return usages.reduce<CodexUsage>(
    (total, usage) => ({
      inputTokens: total.inputTokens + usage.inputTokens,
      cachedInputTokens: total.cachedInputTokens + usage.cachedInputTokens,
      outputTokens: total.outputTokens + usage.outputTokens,
      reasoningOutputTokens: total.reasoningOutputTokens + usage.reasoningOutputTokens
    }),
    { ...zeroUsage }
  );
}

export function summarizeAgentTrialUsage(
  usages: readonly CodexUsage[],
  qualified: boolean
): AgentTrialUsageSummary {
  const aggregateUsage = sumCodexUsage(usages);
  const tokensSpent = totalCodexTokens(aggregateUsage);

  return {
    aggregateUsage,
    tokensSpent,
    tokensToQualification: qualified ? tokensSpent : null
  };
}

export function median(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  const sortedValues = [...values].sort((left, right) => left - right);
  const midpoint = Math.floor(sortedValues.length / 2);

  if (sortedValues.length % 2 === 1) {
    return sortedValues[midpoint];
  }

  return (sortedValues[midpoint - 1] + sortedValues[midpoint]) / 2;
}

export function percentageDelta(baseline: number, comparison: number): number | null {
  if (baseline === 0) {
    return null;
  }

  return ((comparison - baseline) / baseline) * 100;
}

export function macroAverage(values: readonly number[]): number | null {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

export function aggregateAgentCondition(
  trials: readonly AgentTrialResult[],
  subject: AgentBenchmarkSubject,
  condition: AgentBenchmarkCondition
): AgentConditionAggregate {
  const matchingTrials = trials.filter(
    (trial) => trial.configuration.subject === subject && trial.configuration.condition === condition
  );
  const qualifiedTrials = matchingTrials.filter((trial) => trial.qualified);
  const firstTurnQualifiedCount = matchingTrials.filter((trial) => trial.turns[0]?.qualified === true).length;

  return {
    subject,
    condition,
    trialCount: matchingTrials.length,
    qualifiedCount: qualifiedTrials.length,
    finalQualificationRate: rate(qualifiedTrials.length, matchingTrials.length),
    firstTurnQualifiedCount,
    firstTurnQualificationRate: rate(firstTurnQualifiedCount, matchingTrials.length),
    tokensSpent: matchingTrials.map((trial) => trial.tokensSpent),
    tokensToQualification: qualifiedTrials.flatMap((trial) =>
      trial.tokensToQualification === null ? [] : [trial.tokensToQualification]
    ),
    medianTokensToQualification: median(
      qualifiedTrials.flatMap((trial) =>
        trial.tokensToQualification === null ? [] : [trial.tokensToQualification]
      )
    )
  };
}

export function aggregateAgentSubject(
  trials: readonly AgentTrialResult[],
  subject: AgentBenchmarkSubject
): AgentSubjectAggregate {
  const withoutBdd = aggregateAgentCondition(trials, subject, 'without-bdd');
  const withBdd = aggregateAgentCondition(trials, subject, 'with-bdd');
  const complete =
    withoutBdd.trialCount === expectedTrialsPerCondition &&
    withBdd.trialCount === expectedTrialsPerCondition &&
    withoutBdd.qualifiedCount === expectedTrialsPerCondition &&
    withBdd.qualifiedCount === expectedTrialsPerCondition &&
    withoutBdd.tokensToQualification.length === expectedTrialsPerCondition &&
    withBdd.tokensToQualification.length === expectedTrialsPerCondition;
  const baselineMedian = withoutBdd.medianTokensToQualification;
  const comparisonMedian = withBdd.medianTokensToQualification;
  const medianTokenDelta =
    complete && baselineMedian !== null && comparisonMedian !== null ? comparisonMedian - baselineMedian : null;

  return {
    subject,
    conditions: {
      'without-bdd': withoutBdd,
      'with-bdd': withBdd
    },
    medianTokenDelta,
    percentageTokenDelta:
      complete && baselineMedian !== null && comparisonMedian !== null
        ? percentageDelta(baselineMedian, comparisonMedian)
        : null
  };
}

export function determineExperimentVerdict(
  subjects: Record<AgentBenchmarkSubject, AgentSubjectAggregate>,
  allScheduledTrialsPresent: boolean,
  allTrialsQualified: boolean
): ExperimentVerdict {
  if (!allScheduledTrialsPresent || !allTrialsQualified) {
    return 'inconclusive';
  }

  const subjectsWithLowerBddMedian = agentBenchmarkSubjects.filter((subject) => {
    const aggregate = subjects[subject];
    const withoutBddMedian = aggregate.conditions['without-bdd'].medianTokensToQualification;
    const withBddMedian = aggregate.conditions['with-bdd'].medianTokensToQualification;

    return withoutBddMedian !== null && withBddMedian !== null && withBddMedian < withoutBddMedian;
  }).length;

  if (subjectsWithLowerBddMedian === agentBenchmarkSubjects.length) {
    return 'supports-hypothesis';
  }

  if (subjectsWithLowerBddMedian === 1) {
    return 'mixed-evidence';
  }

  return 'does-not-support-hypothesis';
}

export function summarizeAgentExperiment(trials: readonly AgentTrialResult[]): AgentExperimentSummary {
  const calculatedSubjects = Object.fromEntries(
    agentBenchmarkSubjects.map((subject) => [subject, aggregateAgentSubject(trials, subject)])
  ) as Record<AgentBenchmarkSubject, AgentSubjectAggregate>;
  const expectedTrialCount =
    agentBenchmarkSubjects.length * agentBenchmarkConditions.length * expectedTrialsPerCondition;
  const allScheduledTrialsPresent =
    trials.length === expectedTrialCount &&
    agentBenchmarkSubjects.every((subject) =>
      agentBenchmarkConditions.every(
        (condition) => calculatedSubjects[subject].conditions[condition].trialCount === expectedTrialsPerCondition
      )
    );
  const allTrialsQualified =
    allScheduledTrialsPresent &&
    trials.every(
      (trial) => trial.qualified && trial.tokensToQualification !== null && trial.runnerFailure === undefined
    );
  const subjects = allTrialsQualified ? calculatedSubjects : removeComparativeEffects(calculatedSubjects);
  const percentageDeltas = agentBenchmarkSubjects.flatMap((subject) => {
    const delta = subjects[subject].percentageTokenDelta;
    return delta === null ? [] : [delta];
  });
  const macroAveragePercentageDelta =
    allTrialsQualified && percentageDeltas.length === agentBenchmarkSubjects.length
      ? macroAverage(percentageDeltas)
      : null;

  return {
    trialCount: trials.length,
    allScheduledTrialsPresent,
    allTrialsQualified,
    subjects,
    macroAveragePercentageDelta,
    verdict: determineExperimentVerdict(subjects, allScheduledTrialsPresent, allTrialsQualified)
  };
}

function rate(numerator: number, denominator: number): number {
  return denominator === 0 ? 0 : numerator / denominator;
}

function removeComparativeEffects(
  subjects: Record<AgentBenchmarkSubject, AgentSubjectAggregate>
): Record<AgentBenchmarkSubject, AgentSubjectAggregate> {
  return Object.fromEntries(
    agentBenchmarkSubjects.map((subject) => {
      const aggregate = subjects[subject];

      return [
        subject,
        {
          ...aggregate,
          conditions: {
            'without-bdd': {
              ...aggregate.conditions['without-bdd'],
              medianTokensToQualification: null
            },
            'with-bdd': {
              ...aggregate.conditions['with-bdd'],
              medianTokensToQualification: null
            }
          },
          medianTokenDelta: null,
          percentageTokenDelta: null
        }
      ];
    })
  ) as Record<AgentBenchmarkSubject, AgentSubjectAggregate>;
}
