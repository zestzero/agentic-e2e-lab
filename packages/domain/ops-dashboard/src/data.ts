import type { OpsIncident, OpsMetric, OpsUser } from './types.js';

export const opsUsers: OpsUser[] = [
  { id: 'u-commander', name: 'Maya Chen', role: 'commander', initials: 'MC' },
  { id: 'u-analyst', name: 'Ibrahim Khan', role: 'analyst', initials: 'IK' },
  { id: 'u-observer', name: 'Elena Ruiz', role: 'analyst', initials: 'ER' }
];

export const opsMetrics: OpsMetric[] = [
  { id: 'open-incidents', label: 'Open incidents', value: '8', trend: '+2 in 24h', intent: 'bad' },
  { id: 'mttr', label: 'MTTR', value: '42m', trend: '-6m week over week', intent: 'good' },
  { id: 'deploy-health', label: 'Deploy health', value: '96.8%', trend: '4 degraded checks', intent: 'warn' },
  { id: 'sla-risk', label: 'SLA at risk', value: '3', trend: 'payments, search, email', intent: 'warn' }
];

export const opsIncidents: OpsIncident[] = [
  {
    id: 'inc-1024',
    title: 'Checkout latency above threshold',
    service: 'Payments API',
    status: 'investigating',
    severity: 'sev1',
    region: 'us-east-1',
    ownerId: 'u-commander',
    startedAt: '2026-05-18T09:30:00Z',
    customerImpact: 'Enterprise checkout flows see p95 latency above 2.4 seconds.',
    labels: ['payments', 'latency', 'enterprise'],
    timeline: ['Alert fired from synthetic checkout', 'Database pool saturation confirmed', 'Read replica failover under review']
  },
  {
    id: 'inc-1025',
    title: 'Search indexing backlog',
    service: 'Search Platform',
    status: 'open',
    severity: 'sev2',
    region: 'eu-west-1',
    ownerId: 'u-analyst',
    startedAt: '2026-05-18T10:05:00Z',
    customerImpact: 'New catalog items can take up to 28 minutes to appear in search.',
    labels: ['search', 'queue', 'catalog'],
    timeline: ['Queue depth crossed warning threshold', 'Workers scaled from 12 to 20', 'Backlog draining slower than expected']
  },
  {
    id: 'inc-1026',
    title: 'Notification delivery retries elevated',
    service: 'Messaging Gateway',
    status: 'mitigated',
    severity: 'sev2',
    region: 'global',
    ownerId: 'u-observer',
    startedAt: '2026-05-18T08:55:00Z',
    customerImpact: 'Email and push delivery delays remain below customer SLA.',
    labels: ['messaging', 'delivery', 'retry'],
    timeline: ['Provider error rate rose to 6%', 'Traffic shifted to secondary provider', 'Retry queue returning to baseline']
  },
  {
    id: 'inc-1027',
    title: 'Admin audit export timeout',
    service: 'Compliance Portal',
    status: 'resolved',
    severity: 'sev3',
    region: 'ap-southeast-1',
    ownerId: 'u-analyst',
    startedAt: '2026-05-17T22:15:00Z',
    customerImpact: 'Audit export requests over 50 MB previously timed out.',
    labels: ['admin', 'exports', 'compliance'],
    timeline: ['Timeout pattern reproduced', 'Pagination fix deployed', 'Resolution confirmed by support']
  },
  {
    id: 'inc-1028',
    title: 'Mobile session refresh errors',
    service: 'Identity Service',
    status: 'open',
    severity: 'sev3',
    region: 'us-west-2',
    ownerId: 'u-observer',
    startedAt: '2026-05-18T11:20:00Z',
    customerImpact: 'A small cohort of mobile users must sign in again after token refresh.',
    labels: ['identity', 'mobile', 'sessions'],
    timeline: ['Support ticket volume increased', 'Refresh token validation mismatch found', 'Patch candidate in staging']
  }
];
