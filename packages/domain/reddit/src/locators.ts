export interface LocatorHint {
  label: string;
  testId: string;
}

export interface LiveLocatorHint extends LocatorHint {
  selectors: readonly string[];
}

export const redditLocatorHints = {
  searchInput: {
    label: 'Search Reddit',
    testId: 'reddit-search-input',
    selectors: [
      'input[name="q"]',
      'input[type="search"]',
      '[aria-label*="Search" i]',
      'input[placeholder*="Search" i]'
    ]
  },
  firstResult: {
    label: 'First search result',
    testId: 'reddit-first-result'
  }
} as const satisfies {
  searchInput: LiveLocatorHint;
  firstResult: LocatorHint;
};
