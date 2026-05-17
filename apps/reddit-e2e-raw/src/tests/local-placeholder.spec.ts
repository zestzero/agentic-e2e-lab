import { expect, test } from '@playwright/test';
import { redditLocatorHints, redditScenarios } from '@domain/reddit';
import { buildLocalSearchPageHtml } from '@shared/playwright';

const scenario = redditScenarios[0];

test('renders deterministic local Reddit-like search result', async ({ page }) => {
  await page.setContent(
    buildLocalSearchPageHtml({
      searchTestId: redditLocatorHints.searchInput.testId,
      resultTestId: redditLocatorHints.firstResult.testId,
      query: scenario.query,
      resultText: scenario.expectedText
    })
  );

  await expect(page.getByTestId(redditLocatorHints.searchInput.testId)).toHaveValue(scenario.query);
  await expect(page.getByTestId(redditLocatorHints.firstResult.testId)).toContainText(scenario.expectedText);
});
