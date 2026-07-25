import type {
  AgentBenchmarkCondition,
  AgentBenchmarkSubject,
  AgentTrialResult
} from '@shared/metrics';

export type {
  AgentBenchmarkCondition,
  AgentBenchmarkSubject,
  AgentTrialResult,
  AgentTurnResult,
  CodexUsage,
  ExperimentVerdict,
  MutationResult
} from '@shared/metrics';

export interface CommandResult {
  command: string;
  args: string[];
  exitStatus: number | null;
  signal?: NodeJS.Signals;
  stdout: string;
  stderr: string;
  durationMs: number;
  timedOut: boolean;
}

export interface ComplianceResult {
  compliant: boolean;
  changedPaths: string[];
  unauthorizedPaths: string[];
  policyViolations: string[];
  generatedFileCount: number;
  generatedLineCount: number;
}

export interface BaselineResult {
  passed: boolean;
  exitStatus: number | null;
  durationMs: number;
  conciseOutput: string;
}

export interface TrialMatrixEntry {
  ordinal: number;
  subject: AgentBenchmarkSubject;
  condition: AgentBenchmarkCondition;
  trialNumber: number;
}

export interface MutationDefinition {
  id: string;
  behavior: string;
  relativePath: string;
  mutate(source: string): string;
}

export interface SubjectDefinition {
  id: AgentBenchmarkSubject;
  appRoot: string;
  domainRoot: string;
  generatedTestDirectory: string;
  appPort: number;
  bddFeature: string;
  mutations: MutationDefinition[];
}

export interface PublishedExperimentReport {
  schemaVersion: 1;
  generatedAt: string;
  runId: string;
  methodology: string;
  summary: import('@shared/metrics').AgentExperimentSummary;
  trials: AgentTrialResult[];
}
