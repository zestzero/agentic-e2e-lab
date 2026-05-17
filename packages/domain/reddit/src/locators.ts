export interface LocatorHint {
  label: string;
  testId: string;
}

export const redditLocatorHints = {
  searchInput: {
    label: 'Search Reddit',
    testId: 'reddit-search-input'
  },
  firstResult: {
    label: 'First search result',
    testId: 'reddit-first-result'
  }
} as const satisfies Record<string, LocatorHint>;
