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
