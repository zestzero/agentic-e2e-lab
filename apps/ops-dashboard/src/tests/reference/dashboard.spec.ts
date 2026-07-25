import { expect, test } from '@playwright/test';
import { opsDashboardLocators } from '@domain/ops-dashboard';

test('dashboard renders seeded metrics', async ({ page }) => {
  await page.goto('/');

  const expectedMetrics = [
    ['Open incidents', '8'],
    ['MTTR', '42m'],
    ['Deploy health', '96.8%'],
    ['SLA at risk', '3']
  ] as const;

  for (const [label, value] of expectedMetrics) {
    await expect(page.getByText(label)).toBeVisible();
    await expect(page.getByText(value, { exact: true })).toBeVisible();
  }

  await expect(page.locator('[data-testid^="incident-row-"]')).toHaveCount(5);
});

test('incident filtering changes table rows', async ({ page }) => {
  await page.goto('/');

  await page.getByTestId(opsDashboardLocators.searchInput.testId).fill('Search');
  await page.getByTestId(opsDashboardLocators.statusFilter.testId).selectOption('open');

  const table = page.getByTestId(opsDashboardLocators.incidentTable.testId);
  await expect(page.locator('[data-testid^="incident-row-"]')).toHaveCount(1);
  await expect(page.getByTestId(`${opsDashboardLocators.incidentRow.testIdPrefix}-inc-1025`)).toContainText(
    'Search indexing backlog'
  );
  await expect(table.getByText('Checkout latency above threshold')).not.toBeVisible();
});

test('selecting an incident opens the detail panel', async ({ page }) => {
  await page.goto('/');

  await page.getByRole('button', { name: 'Search indexing backlog' }).click();

  const detail = page.getByTestId(opsDashboardLocators.detailPanel.testId);
  await expect(detail).toContainText('Search indexing backlog');
  await expect(detail).toContainText('New catalog items can take up to 28 minutes to appear in search.');
  await expect(detail).toContainText('Backlog draining slower than expected');
});

test('escalation form validates required fields and creates a visible confirmation', async ({ page }) => {
  await page.goto('/');

  await page.getByTestId(opsDashboardLocators.roleToggle.testId).getByRole('button', { name: 'Commander' }).click();
  await page.getByTestId(opsDashboardLocators.escalationSubmit.testId).click();

  await expect(page.getByText('Summary is required')).toBeVisible();
  await expect(page.getByText('Owner is required')).toBeVisible();

  await page.getByTestId(opsDashboardLocators.escalationSummary.testId).fill('Page database owner');
  await page.getByTestId(opsDashboardLocators.escalationOwner.testId).selectOption('u-commander');
  await page.getByTestId(opsDashboardLocators.escalationSubmit.testId).click();

  await expect(page.getByTestId(opsDashboardLocators.escalationConfirmation.testId)).toContainText(
    'Escalation created for Checkout latency above threshold'
  );
});
