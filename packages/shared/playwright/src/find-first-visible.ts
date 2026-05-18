import type { Locator, Page } from '@playwright/test';

export async function findFirstVisible(page: Page, selectors: readonly string[]): Promise<Locator> {
  const errors: string[] = [];

  for (const selector of selectors) {
    const locator = page.locator(selector).filter({ visible: true }).first();

    try {
      if (await locator.isVisible()) {
        return locator;
      }
    } catch (error) {
      errors.push(`${selector}: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  const attemptedSelectors = selectors.join(', ');
  const errorDetails = errors.length > 0 ? ` Errors: ${errors.join(' | ')}` : '';

  throw new Error(`No visible locator found. Tried selectors: ${attemptedSelectors}.${errorDetails}`);
}
