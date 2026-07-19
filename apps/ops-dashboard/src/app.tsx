import { useMemo, useState, type FormEvent } from 'react';
import {
  opsDashboardLocators,
  opsIncidents,
  opsMetrics,
  opsUsers,
  type IncidentStatus,
  type OpsIncident,
  type OpsRole
} from '@domain/ops-dashboard';

const statusLabels: Record<IncidentStatus, string> = {
  open: 'Open',
  investigating: 'Investigating',
  mitigated: 'Mitigated',
  resolved: 'Resolved'
};

const statusFilters: Array<'all' | IncidentStatus> = ['all', 'open', 'investigating', 'mitigated', 'resolved'];

function findOwner(ownerId: string) {
  return opsUsers.find((user) => user.id === ownerId) ?? opsUsers[0];
}

function matchesIncident(incident: OpsIncident, query: string, status: 'all' | IncidentStatus) {
  const normalizedQuery = query.trim().toLowerCase();
  const searchableText = [
    incident.title,
    incident.service,
    incident.region,
    incident.customerImpact,
    ...incident.labels
  ]
    .join(' ')
    .toLowerCase();

  return (!normalizedQuery || searchableText.includes(normalizedQuery)) && (status === 'all' || incident.status === status);
}

export function App() {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<'all' | IncidentStatus>('all');
  const [role, setRole] = useState<OpsRole>('analyst');
  const [selectedId, setSelectedId] = useState(opsIncidents[0].id);
  const [summary, setSummary] = useState('');
  const [ownerId, setOwnerId] = useState('');
  const [attemptedSubmit, setAttemptedSubmit] = useState(false);
  const [confirmation, setConfirmation] = useState('');

  const visibleIncidents = useMemo(
    () => opsIncidents.filter((incident) => matchesIncident(incident, query, status)),
    [query, status]
  );
  const selectedIncident = opsIncidents.find((incident) => incident.id === selectedId) ?? opsIncidents[0];
  const selectedOwner = findOwner(selectedIncident.ownerId);
  const commanderMode = role === 'commander';
  const summaryInvalid = attemptedSubmit && summary.trim().length === 0;
  const ownerInvalid = attemptedSubmit && ownerId.length === 0;

  function submitEscalation(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setAttemptedSubmit(true);
    setConfirmation('');

    if (summary.trim().length === 0 || ownerId.length === 0) {
      return;
    }

    const owner = findOwner(ownerId);
    setConfirmation(`Escalation created for ${selectedIncident.title}: ${summary.trim()} assigned to ${owner.name}.`);
    setSummary('');
    setOwnerId('');
    setAttemptedSubmit(false);
  }

  return (
    <main className="shell">
      <aside className="sidebar" aria-label="Operations navigation">
        <div className="brand">OrbitOps</div>
        <nav>
          <a aria-current="page" href="#incidents">
            Incidents
          </a>
          <a href="#deploys">Deploys</a>
          <a href="#services">Services</a>
          <a href="#on-call">On-call</a>
        </nav>
      </aside>

      <section className="workspace">
        <header className="topbar">
          <div>
            <p className="eyebrow">Command center</p>
            <h1>Production operations</h1>
          </div>
          <div className="role-switch" data-testid={opsDashboardLocators.roleToggle.testId}>
            <span>Role</span>
            <button
              type="button"
              aria-pressed={role === 'analyst'}
              className={role === 'analyst' ? 'active' : ''}
              onClick={() => setRole('analyst')}
            >
              Analyst
            </button>
            <button
              type="button"
              aria-pressed={role === 'commander'}
              className={role === 'commander' ? 'active' : ''}
              onClick={() => setRole('commander')}
            >
              Commander
            </button>
          </div>
        </header>

        <section className="metrics" aria-label="Operational metrics">
          {opsMetrics.map((metric) => (
            <article className={`metric ${metric.intent}`} key={metric.id}>
              <span>{metric.label}</span>
              <strong>{metric.value}</strong>
              <small>{metric.trend}</small>
            </article>
          ))}
        </section>

        <section className="content-grid">
          <section className="incident-console" id="incidents">
            <div className="section-head">
              <div>
                <h2>Incident queue</h2>
                <p>{visibleIncidents.length} matching incidents</p>
              </div>
              <div className="filters">
                <label>
                  <span>Search</span>
                  <input
                    data-testid={opsDashboardLocators.searchInput.testId}
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search incidents"
                  />
                </label>
                <label>
                  <span>Status</span>
                  <select
                    data-testid={opsDashboardLocators.statusFilter.testId}
                    value={status}
                    onChange={(event) => setStatus(event.target.value as 'all' | IncidentStatus)}
                  >
                    {statusFilters.map((filter) => (
                      <option key={filter} value={filter}>
                        {filter === 'all' ? 'All statuses' : statusLabels[filter]}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <table data-testid={opsDashboardLocators.incidentTable.testId}>
              <thead>
                <tr>
                  <th>Incident</th>
                  <th>Service</th>
                  <th>Status</th>
                  <th>Severity</th>
                  <th>Owner</th>
                </tr>
              </thead>
              <tbody>
                {visibleIncidents.map((incident) => (
                  <tr
                    className={incident.id === selectedIncident.id ? 'selected' : ''}
                    data-testid={`${opsDashboardLocators.incidentRow.testIdPrefix}-${incident.id}`}
                    key={incident.id}
                    onClick={() => setSelectedId(incident.id)}
                  >
                    <td>
                      <button type="button" onClick={() => setSelectedId(incident.id)}>
                        {incident.title}
                      </button>
                      <span>{incident.region}</span>
                    </td>
                    <td>{incident.service}</td>
                    <td>
                      <span className={`status ${incident.status}`}>{statusLabels[incident.status]}</span>
                    </td>
                    <td>{incident.severity.toUpperCase()}</td>
                    <td>{findOwner(incident.ownerId).name}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          <aside className="detail-stack">
            <section className="detail-panel" data-testid={opsDashboardLocators.detailPanel.testId}>
              <div className="section-head compact">
                <div>
                  <h2>{selectedIncident.title}</h2>
                  <p>{selectedIncident.service}</p>
                </div>
                <span className={`status ${selectedIncident.status}`}>{statusLabels[selectedIncident.status]}</span>
              </div>
              <p className="impact">{selectedIncident.customerImpact}</p>
              <div className="chips">
                {selectedIncident.labels.map((label) => (
                  <span key={label}>{label}</span>
                ))}
              </div>
              <dl className="detail-list">
                <div>
                  <dt>Owner</dt>
                  <dd>
                    {selectedOwner.name} ({selectedOwner.initials})
                  </dd>
                </div>
                <div>
                  <dt>Started</dt>
                  <dd>{new Date(selectedIncident.startedAt).toUTCString()}</dd>
                </div>
              </dl>
              <ol className="timeline">
                {selectedIncident.timeline.map((entry) => (
                  <li key={entry}>{entry}</li>
                ))}
              </ol>
            </section>

            <section className="escalation-panel" aria-label="Escalation form">
              <div className="section-head compact">
                <div>
                  <h2>Escalation</h2>
                  <p>{commanderMode ? 'Commander actions enabled' : 'Switch role to submit'}</p>
                </div>
              </div>
              <form onSubmit={submitEscalation} noValidate>
                <label>
                  <span>Summary</span>
                  <input
                    aria-invalid={summaryInvalid}
                    data-testid={opsDashboardLocators.escalationSummary.testId}
                    disabled={!commanderMode}
                    value={summary}
                    onChange={(event) => setSummary(event.target.value)}
                    placeholder="What needs attention?"
                  />
                  {summaryInvalid ? <small className="field-error">Summary is required</small> : null}
                </label>
                <label>
                  <span>Owner</span>
                  <select
                    aria-invalid={ownerInvalid}
                    data-testid={opsDashboardLocators.escalationOwner.testId}
                    disabled={!commanderMode}
                    value={ownerId}
                    onChange={(event) => setOwnerId(event.target.value)}
                  >
                    <option value="">Assign owner</option>
                    {opsUsers.map((user) => (
                      <option key={user.id} value={user.id}>
                        {user.name}
                      </option>
                    ))}
                  </select>
                  {ownerInvalid ? <small className="field-error">Owner is required</small> : null}
                </label>
                <button data-testid={opsDashboardLocators.escalationSubmit.testId} disabled={!commanderMode} type="submit">
                  Create escalation
                </button>
              </form>
              {confirmation ? (
                <p className="confirmation" data-testid={opsDashboardLocators.escalationConfirmation.testId}>
                  {confirmation}
                </p>
              ) : null}
            </section>
          </aside>
        </section>

        <section className="activity-feed" aria-label="Activity feed">
          <h2>Activity feed</h2>
          <ul>
            <li>09:42 Maya Chen linked checkout latency to database pool saturation.</li>
            <li>10:18 Ibrahim Khan scaled search workers in eu-west-1.</li>
            <li>10:34 Elena Ruiz shifted notification traffic to secondary provider.</li>
          </ul>
        </section>
      </section>
    </main>
  );
}
