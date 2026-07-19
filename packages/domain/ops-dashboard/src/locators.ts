import type { OpsLocatorHints } from './types.js';

export const opsDashboardLocators: OpsLocatorHints = {
  searchInput: { testId: 'incident-search' },
  statusFilter: { testId: 'incident-status-filter' },
  roleToggle: { testId: 'role-toggle' },
  incidentTable: { testId: 'incident-table' },
  incidentRow: { testIdPrefix: 'incident-row' },
  detailPanel: { testId: 'incident-detail-panel' },
  escalationSummary: { testId: 'escalation-summary' },
  escalationOwner: { testId: 'escalation-owner' },
  escalationSubmit: { testId: 'escalation-submit' },
  escalationConfirmation: { testId: 'escalation-confirmation' }
};
