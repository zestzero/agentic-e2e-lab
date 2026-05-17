export interface RedditScenario {
  id: string;
  title: string;
  query: string;
  expectedText: string;
}

export const redditScenarios: readonly RedditScenario[] = [
  {
    id: 'local-placeholder',
    title: 'Render a deterministic local Reddit-like search result',
    query: 'Playwright testing',
    expectedText: 'Playwright testing discussion'
  }
];
