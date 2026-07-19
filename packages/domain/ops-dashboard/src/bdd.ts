export const opsDashboardFeature = `Feature: SaaS operations dashboard incident response

  Background:
    Given the deterministic ops dashboard data is loaded
    And the operator opens the dashboard

  Scenario: Dashboard renders seeded metrics
    Then the metrics rail shows Open incidents as 8
    And the metrics rail shows MTTR as 42m
    And the metrics rail shows Deploy health as 96.8%
    And the metrics rail shows SLA at risk as 3

  Scenario: Filter incidents by search text and status
    When the operator searches for "Search"
    And the operator filters incidents by "open"
    Then the incident table shows "Search indexing backlog"
    And the incident table does not show "Checkout latency above threshold"

  Scenario: Select an incident to review details
    When the operator selects "Checkout latency above threshold"
    Then the detail panel shows "Checkout latency above threshold"
    And the detail panel shows "Enterprise checkout flows see p95 latency above 2.4 seconds."

  Scenario: Commander creates an escalation
    When the operator switches to commander role
    And the operator submits an empty escalation form
    Then the summary field reports that it is required
    When the operator enters escalation summary "Page database owner"
    And the operator assigns the escalation to "Maya Chen"
    And the operator submits the escalation form
    Then the dashboard confirms "Escalation created for Checkout latency above threshold"`;
