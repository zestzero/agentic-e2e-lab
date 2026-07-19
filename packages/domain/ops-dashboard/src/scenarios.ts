import type { OpsWorkflowScenario } from './types.js';

export const opsDashboardScenarios: OpsWorkflowScenario[] = [
  {
    id: 'dashboard-metrics',
    title: 'Dashboard renders seeded operational metrics',
    intent: 'Confirm the app opens with deterministic summary metrics and incident volume.',
    steps: ['Open the operations dashboard', 'Read the metric rail', 'Compare visible values with seeded data'],
    expectedOutcome: 'The metric cards show open incidents, MTTR, deploy health, and SLA risk values from the domain package.'
  },
  {
    id: 'filter-incidents',
    title: 'Incident filtering narrows the incident table',
    intent: 'Confirm operators can search and filter active incidents.',
    steps: ['Search for Search', 'Filter the table to open incidents', 'Inspect visible rows'],
    expectedOutcome: 'The table contains the Search indexing backlog incident and excludes unrelated services.'
  },
  {
    id: 'select-incident',
    title: 'Selecting an incident opens a detail panel',
    intent: 'Confirm incident context is available without leaving the dashboard.',
    steps: ['Select Checkout latency above threshold', 'Review the detail panel', 'Read impact and timeline entries'],
    expectedOutcome: 'The detail panel shows the selected incident title, customer impact, labels, owner, and timeline.'
  },
  {
    id: 'escalation-validation',
    title: 'Escalation form validates required fields and confirms creation',
    intent: 'Confirm commanders can create an escalation only after providing required information.',
    steps: ['Switch to commander role', 'Submit the empty escalation form', 'Fill summary and owner', 'Submit again'],
    expectedOutcome: 'Required-field validation appears first, then a visible escalation confirmation is created.'
  }
];
