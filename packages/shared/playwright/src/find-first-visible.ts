import type { Locator, Page } from '@playwright/test';

export async function findFirstVisible(page: Page, selectors: readonly string[]): Promise<Locator> {
  for (const selector of selectors) {
    const locator = page.locator(selector).first();

    if (await locator.isVisible().catch(() => false)) {
      return locator;
    }
  }

  throw new Error(`No visible locator found. Tried selectors: ${selectors.join(', ')}`);
}
