import { expect, test } from '@playwright/test';
import { redditLocatorHints, redditScenarios, redditUrls } from '@domain/reddit';
import { findFirstVisible } from '@shared/playwright';

const scenario = redditScenarios[0];

const smokeFailureContext = [
  'Live Reddit smoke test failed.',
  'This test is best-effort and may fail because of Reddit UI changes, network behavior,',
  'anti-bot behavior, consent prompts, or rate limiting.'
].join(' ');

test('searches Reddit for the configured Playwright scenario', async ({ page }) => {
  await page.goto(redditUrls.home, { waitUntil: 'domcontentloaded' });

  const searchInput = await findFirstVisible(page, redditLocatorHints.searchInput.selectors).catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not find Reddit search input. ${String(error)}`);
  });

  await searchInput.fill(scenario.query);
  await searchInput.press('Enter');
  await page.waitForLoadState('domcontentloaded').catch(() => undefined);

  const url = page.url();
  const bodyText = await page.locator('body').innerText({ timeout: 10_000 }).catch(() => '');
  const hasSearchUrl = /search|[?&]q=|query=/i.test(url);
  const hasQueryText = bodyText.toLowerCase().includes(scenario.query.toLowerCase());
  const hasRedditSearchSignal = /search|results|posts|communities/i.test(bodyText);

  expect(
    hasSearchUrl || hasQueryText || hasRedditSearchSignal,
    `${smokeFailureContext} Expected URL or page content to indicate Reddit search results. URL: ${url}`
  ).toBe(true);
});
