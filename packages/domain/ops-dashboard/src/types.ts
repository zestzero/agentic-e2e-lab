export type IncidentStatus = 'open' | 'investigating' | 'mitigated' | 'resolved';

export type IncidentSeverity = 'sev1' | 'sev2' | 'sev3';

export type OpsRole = 'commander' | 'analyst';

export interface OpsUser {
  id: string;
  name: string;
  role: OpsRole;
  initials: string;
}

export interface OpsIncident {
  id: string;
  title: string;
  service: string;
  status: IncidentStatus;
  severity: IncidentSeverity;
  region: string;
  ownerId: string;
  startedAt: string;
  customerImpact: string;
  labels: string[];
  timeline: string[];
}

export interface OpsMetric {
  id: string;
  label: string;
  value: string;
  trend: string;
  intent: 'good' | 'warn' | 'bad' | 'neutral';
}

export interface OpsWorkflowScenario {
  id: string;
  title: string;
  intent: string;
  steps: string[];
  expectedOutcome: string;
}

export interface OpsLocatorHints {
  searchInput: { testId: string };
  statusFilter: { testId: string };
  roleToggle: { testId: string };
  incidentTable: { testId: string };
  incidentRow: { testIdPrefix: string };
  detailPanel: { testId: string };
  escalationSummary: { testId: string };
  escalationOwner: { testId: string };
  escalationSubmit: { testId: string };
  escalationConfirmation: { testId: string };
}
