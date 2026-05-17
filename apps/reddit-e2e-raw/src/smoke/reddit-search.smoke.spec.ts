import { expect, test } from '@playwright/test';
import { redditLocatorHints, redditScenarios, redditUrls } from '@domain/reddit';
import { findFirstVisible } from '@shared/playwright';

const smokeFailureContext = [
  'Live Reddit smoke test failed.',
  'This test is best-effort and may fail because of Reddit UI changes, network behavior,',
  'anti-bot behavior, consent prompts, or rate limiting.'
].join(' ');

const scenario = redditScenarios[0];

if (!scenario) {
  throw new Error(`${smokeFailureContext} Missing Reddit scenario metadata.`);
}

test('searches Reddit for the configured Playwright scenario', async ({ page }) => {
  await page.goto(redditUrls.home, { waitUntil: 'domcontentloaded' }).catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not navigate to Reddit home. ${String(error)}`);
  });

  const searchInput = await findFirstVisible(page, redditLocatorHints.searchInput.selectors).catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not find Reddit search input. ${String(error)}`);
  });

  await searchInput.fill(scenario.query).catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not fill Reddit search input. ${String(error)}`);
  });
  await searchInput.press('Enter').catch((error: unknown) => {
    throw new Error(`${smokeFailureContext} Could not submit Reddit search query. ${String(error)}`);
  });

  await expect
    .poll(
      async () => {
        const url = page.url();
        const bodyText = await page.locator('body').innerText({ timeout: 2_000 }).catch(() => '');
        return /search|[?&]q=|query=/i.test(url) || bodyText.toLowerCase().includes(scenario.query.toLowerCase());
      },
      {
        timeout: 10_000,
        message: `${smokeFailureContext} Expected URL or page content to include Reddit search signal for query: ${scenario.query}`
      }
    )
    .toBe(true);

  const url = page.url();
  const bodyText = await page.locator('body').innerText({ timeout: 10_000 }).catch(() => '');
  const hasSearchUrl = /search|[?&]q=|query=/i.test(url);
  const hasQueryText = bodyText.toLowerCase().includes(scenario.query.toLowerCase());
  expect(
    hasSearchUrl || hasQueryText,
    `${smokeFailureContext} Expected URL or page content to indicate Reddit search signal. URL: ${url}`
  ).toBe(true);
});
