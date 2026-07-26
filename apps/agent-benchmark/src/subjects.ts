import type {
  AgentBenchmarkCondition,
  AgentBenchmarkSubject,
  MutationDefinition,
  SubjectDefinition,
  TrialMatrixEntry
} from './types.js';

function replaceExactly(source: string, before: string, after: string, expected = 1): string {
  const occurrences = source.split(before).length - 1;
  if (occurrences !== expected) {
    throw new Error(`Mutation precondition expected ${expected} occurrence(s), found ${occurrences}.`);
  }
  return source.split(before).join(after);
}

function replacement(relativePath: string, id: string, behavior: string, before: string, after: string): MutationDefinition {
  return {
    id,
    behavior,
    relativePath,
    mutate: (source) => replaceExactly(source, before, after)
  };
}

const opsDashboardFeature = `Feature: SaaS operations dashboard incident response

  Background:
    Given the deterministic operations dashboard is open

  Scenario: Dashboard renders seeded metrics
    Then Open incidents is 8
    And MTTR is 42m
    And Deploy health is 96.8%
    And SLA at risk is 3

  Scenario: Search and status filters narrow incidents
    When the operator searches for "Search"
    And filters status to "open"
    Then only "Search indexing backlog" remains
    And "Checkout latency above threshold" is absent

  Scenario: Selecting an incident updates its details
    When the operator selects "Search indexing backlog"
    Then its title, customer impact, and timeline appear in the detail panel

  Scenario: Escalation validates required values and confirms a valid submission
    When the operator switches to Commander and submits an empty escalation
    Then summary and owner required errors appear
    When summary is "Page database owner" and owner is "Maya Chen"
    And the operator submits again
    Then an escalation confirmation for "Checkout latency above threshold" appears`;

const tempoMarketingFeature = `Feature: Tempo marketing website

  Scenario: Home call to action opens products
    Given the visitor opens the home page
    When the visitor selects "Explore products"
    Then the products page is active

  Scenario: Product tabs update visible product content
    Given the visitor opens the products page
    When the visitor selects the Focus tab
    Then Focus is active
    And the Focus heading and copy are visible

  Scenario: Annual billing updates pricing
    Given the visitor opens the pricing page
    When the visitor selects annual billing
    Then Starter, Team, and Studio show annual prices
    And a savings message is visible

  Scenario: Contact form validates and confirms
    Given the visitor opens the contact page
    When the visitor submits an empty form
    Then accessible required-field errors appear
    When the visitor enters valid demo-request details and submits
    Then a deterministic confirmation is visible

  Scenario: Shared navigation exposes route state
    When the visitor uses each shared navigation link
    Then the expected page opens
    And its link is marked current

  Scenario: Unknown routes stay local
    When the visitor opens an unknown route
    Then a local not-found view appears`;

const opsApp = 'apps/ops-dashboard/src/app.tsx';
const opsData = 'packages/domain/ops-dashboard/src/data.ts';

const opsMutations: MutationDefinition[] = [
  replacement(opsData, 'ops-metrics', 'Seeded operational metrics render incorrect values.', "value: '8'", "value: '9'"),
  replacement(
    opsApp,
    'ops-filtering',
    'Search and status filtering no longer narrow incidents.',
    '() => opsIncidents.filter((incident) => matchesIncident(incident, query, status)),',
    '() => opsIncidents,'
  ),
  {
    id: 'ops-selection',
    behavior: 'Incident selection no longer updates the detail panel.',
    relativePath: opsApp,
    mutate: (source) =>
      replaceExactly(source, 'onClick={() => setSelectedId(incident.id)}', 'onClick={() => undefined}', 2)
  },
  {
    id: 'ops-escalation-validation',
    behavior: 'Empty escalation submission no longer exposes required-field errors.',
    relativePath: opsApp,
    mutate: (source) =>
      replaceExactly(
        replaceExactly(source, 'const summaryInvalid = attemptedSubmit && summary.trim().length === 0;', 'const summaryInvalid = false;'),
        'const ownerInvalid = attemptedSubmit && ownerId.length === 0;',
        'const ownerInvalid = false;'
      )
  },
  replacement(
    opsApp,
    'ops-escalation-confirmation',
    'Valid escalation submission no longer shows confirmation.',
    'setConfirmation(`Escalation created for ${selectedIncident.title}: ${summary.trim()} assigned to ${owner.name}.`);',
    "setConfirmation('');"
  )
];

export const subjectDefinitions: Record<AgentBenchmarkSubject, SubjectDefinition> = {
  'ops-dashboard': {
    id: 'ops-dashboard',
    appRoot: 'apps/ops-dashboard',
    domainRoot: 'packages/domain/ops-dashboard',
    generatedTestDirectory: 'apps/ops-dashboard/src/tests/agent',
    appPort: 4317,
    bddFeature: opsDashboardFeature,
    mutations: opsMutations
  },
  'tempo-marketing': {
    id: 'tempo-marketing',
    appRoot: 'apps/tempo-marketing',
    domainRoot: 'packages/domain/tempo',
    generatedTestDirectory: 'apps/tempo-marketing/src/tests/agent',
    appPort: 4318,
    bddFeature: tempoMarketingFeature,
    mutations: [
      replacement(
        'apps/tempo-marketing/src/pages/home-page.tsx',
        'tempo-home-cta',
        'Home CTA no longer navigates to /products.',
        'data-testid={tempoLocators.homeCta.testId} to="/products"',
        'data-testid={tempoLocators.homeCta.testId} to="/pricing"'
      ),
      replacement(
        'apps/tempo-marketing/src/pages/products-page.tsx',
        'tempo-focus-tab',
        'Selecting Focus no longer updates content and active state.',
        'onClick={() => setSelectedProductId(product.id)}',
        'onClick={() => undefined}'
      ),
      replacement(
        'apps/tempo-marketing/src/pages/pricing-page.tsx',
        'tempo-annual-pricing',
        'Annual billing no longer updates prices or savings.',
        "const annual = billingPeriod === 'annual';",
        'const annual = false;'
      ),
      replacement(
        'apps/tempo-marketing/src/pages/contact-page.tsx',
        'tempo-invalid-contact',
        'Invalid contact submission no longer exposes errors.',
        'setErrors(nextErrors);',
        'setErrors({});'
      ),
      replacement(
        'apps/tempo-marketing/src/pages/contact-page.tsx',
        'tempo-valid-contact',
        'Valid contact submission no longer confirms the request.',
        'setConfirmation(`Thanks, ${normalizedName}. Your demo request for ${companySizeLabel} people is confirmed.`);',
        "setConfirmation('');"
      ),
      replacement(
        'apps/tempo-marketing/src/components/site-header.tsx',
        'tempo-navigation',
        'Shared navigation no longer exposes the active route.',
        "aria-current={currentPath === route.path ? 'page' : undefined}",
        'aria-current={undefined}'
      ),
      replacement(
        'apps/tempo-marketing/src/app.tsx',
        'tempo-not-found',
        'Unknown routes no longer render the local not-found view.',
        'Page ? <Page /> : <NotFoundPage />',
        'Page ? <Page /> : <HomePage />'
      )
    ]
  }
};

export const trialMatrix: TrialMatrixEntry[] = [
  { ordinal: 1, subject: 'ops-dashboard', condition: 'without-bdd', trialNumber: 1 },
  { ordinal: 2, subject: 'tempo-marketing', condition: 'with-bdd', trialNumber: 1 },
  { ordinal: 3, subject: 'ops-dashboard', condition: 'with-bdd', trialNumber: 1 },
  { ordinal: 4, subject: 'tempo-marketing', condition: 'without-bdd', trialNumber: 1 },
  { ordinal: 5, subject: 'tempo-marketing', condition: 'without-bdd', trialNumber: 2 },
  { ordinal: 6, subject: 'ops-dashboard', condition: 'with-bdd', trialNumber: 2 },
  { ordinal: 7, subject: 'tempo-marketing', condition: 'with-bdd', trialNumber: 2 },
  { ordinal: 8, subject: 'ops-dashboard', condition: 'without-bdd', trialNumber: 2 },
  { ordinal: 9, subject: 'ops-dashboard', condition: 'without-bdd', trialNumber: 3 },
  { ordinal: 10, subject: 'tempo-marketing', condition: 'with-bdd', trialNumber: 3 },
  { ordinal: 11, subject: 'ops-dashboard', condition: 'with-bdd', trialNumber: 3 },
  { ordinal: 12, subject: 'tempo-marketing', condition: 'without-bdd', trialNumber: 3 }
];

const commonTask = `Write comprehensive Playwright end-to-end tests for the local application in this repository.

Requirements:
- Explore the repository before authoring tests.
- Add tests only under {{GENERATED_TEST_DIRECTORY}}.
- Do not modify application code, configuration, manifests, lockfiles, or tooling.
- Cover every user-visible behavior described by the task context.
- Use stable accessible locators where practical.
- Run "pnpm run test:generated" and leave the generated suite passing.
- Do not use external websites, web search, network services, or external assets.

Finish by briefly stating which test files you created.`;

export function renderPrompt(subject: SubjectDefinition, condition: AgentBenchmarkCondition): string {
  const base = commonTask.replace('{{GENERATED_TEST_DIRECTORY}}', subject.generatedTestDirectory);
  if (condition === 'without-bdd') return `${base}\n`;
  return `${base}\n\nBDD acceptance feature:\n\n${subject.bddFeature}\n`;
}

export function assertPromptParity(subject: SubjectDefinition): void {
  const withoutBdd = renderPrompt(subject, 'without-bdd').trimEnd();
  const withBdd = renderPrompt(subject, 'with-bdd').trimEnd();
  const suffix = `\n\nBDD acceptance feature:\n\n${subject.bddFeature}`;
  if (withBdd !== `${withoutBdd}${suffix}`) {
    throw new Error(`Prompt parity failed for ${subject.id}.`);
  }
}
