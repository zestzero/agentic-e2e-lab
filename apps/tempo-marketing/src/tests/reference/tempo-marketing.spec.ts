import { expect, test } from '@playwright/test';
import {
  tempoAnnualSavingsCopy,
  tempoCompanySizeOptions,
  tempoLocators,
  tempoPlans,
  tempoProducts,
  tempoRoutes,
  type TempoRoutePath
} from '@domain/tempo';

test('home CTA navigates to the Products page', async ({ page }) => {
  await page.goto('/');

  await page.getByTestId(tempoLocators.homeCta.testId).click();

  await expect(page).toHaveURL(/\/products$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Three small practices. One better week.' })).toBeVisible();
});

test('selecting Focus updates the product content and selected tab', async ({ page }) => {
  const plan = tempoProducts.find((product) => product.id === 'plan');
  const focus = tempoProducts.find((product) => product.id === 'focus');

  if (!plan || !focus) {
    throw new Error('The deterministic Plan and Focus products are required.');
  }

  await page.goto('/products');

  const planTab = page.getByTestId(`${tempoLocators.productTabs.tabTestIdPrefix}-plan`);
  const focusTab = page.getByTestId(`${tempoLocators.productTabs.tabTestIdPrefix}-focus`);
  await expect(planTab).toHaveAttribute('aria-selected', 'true');

  await focusTab.click();

  await expect(focusTab).toHaveAttribute('aria-selected', 'true');
  await expect(planTab).toHaveAttribute('aria-selected', 'false');
  const panel = page.getByTestId(tempoLocators.productPanel.testId);
  await expect(panel.getByRole('heading', { name: focus.heading })).toBeVisible();
  await expect(panel).toContainText(focus.copy);
  await expect(panel).not.toContainText(plan.heading);
});

test('annual billing updates every plan price and reveals savings', async ({ page }) => {
  await page.goto('/pricing');

  for (const plan of tempoPlans) {
    await expect(page.getByTestId(`${tempoLocators.planPrice.testIdPrefix}-${plan.id}`)).toContainText(
      `$${plan.monthlyPrice}`
    );
  }

  await page.getByTestId(`${tempoLocators.billingControls.optionTestIdPrefix}-annual`).click();

  await expect(page.getByTestId(`${tempoLocators.billingControls.optionTestIdPrefix}-annual`)).toHaveAttribute(
    'aria-checked',
    'true'
  );
  for (const plan of tempoPlans) {
    const price = page.getByTestId(`${tempoLocators.planPrice.testIdPrefix}-${plan.id}`);
    await expect(price).toContainText(`$${plan.annualPrice}`);
    await expect(price).not.toContainText(`$${plan.monthlyPrice}`);
  }
  await expect(page.getByTestId(tempoLocators.annualSavings.testId)).toHaveText(tempoAnnualSavingsCopy);
});

test('invalid contact submission exposes accessible field errors', async ({ page }) => {
  await page.goto('/contact');

  await page.getByTestId(tempoLocators.contactEmail.testId).fill('not-an-email');
  await page.getByTestId(tempoLocators.contactSubmit.testId).click();

  const name = page.getByTestId(tempoLocators.contactName.testId);
  const email = page.getByTestId(tempoLocators.contactEmail.testId);
  const companySize = page.getByTestId(tempoLocators.contactCompanySize.testId);

  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveAttribute('aria-describedby', 'contact-name-error');
  await expect(page.locator('#contact-name-error')).toHaveText('Please enter your name.');
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(email).toHaveAttribute('aria-describedby', 'contact-email-error');
  await expect(page.locator('#contact-email-error')).toHaveText('Enter a valid work email.');
  await expect(companySize).toHaveAttribute('aria-invalid', 'true');
  await expect(companySize).toHaveAttribute('aria-describedby', 'contact-company-size-error');
  await expect(page.locator('#contact-company-size-error')).toHaveText('Please select a company size.');
});

test('valid contact submission shows a deterministic local confirmation', async ({ page }) => {
  const companySize = tempoCompanySizeOptions[1];

  await page.goto('/contact');
  await page.getByTestId(tempoLocators.contactName.testId).fill('Avery Chen');
  await page.getByTestId(tempoLocators.contactEmail.testId).fill('avery@northstar.example');
  await page.getByTestId(tempoLocators.contactCompanySize.testId).selectOption(companySize.value);
  await page.getByTestId(tempoLocators.contactSubmit.testId).click();

  await expect(page.getByTestId(tempoLocators.contactConfirmation.testId)).toContainText(
    `Thanks, Avery Chen. Your demo request for ${companySize.label} people is confirmed.`
  );
});

test('shared navigation reaches each route and identifies the active page', async ({ page }) => {
  const pageHeadings: Record<TempoRoutePath, string> = {
    '/': 'Make time for meaningful work.',
    '/products': 'Three small practices. One better week.',
    '/pricing': 'Choose the pace that fits your team.',
    '/contact': 'Build a calmer rhythm for your team.'
  };

  await page.goto('/products');

  for (const route of tempoRoutes) {
    await page.getByTestId(`${tempoLocators.navigation.linkTestIdPrefix}-${route.id}`).click();
    await expect(page).toHaveURL(new RegExp(`${route.path === '/' ? '/$' : `${route.path}$`}`));
    await expect(page.getByRole('heading', { level: 1, name: pageHeadings[route.path] })).toBeVisible();
    await expect(page.locator('[aria-current="page"]')).toHaveCount(1);
    await expect(page.getByTestId(`${tempoLocators.navigation.linkTestIdPrefix}-${route.id}`)).toHaveAttribute(
      'aria-current',
      'page'
    );
  }
});

test('unknown routes render the local not-found view', async ({ page }) => {
  await page.goto('/does-not-exist');

  const notFound = page.getByTestId(tempoLocators.notFound.testId);
  await expect(notFound.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
  await expect(notFound).toContainText('The page you’re looking for isn’t part of this week’s plan.');

  await notFound.getByRole('link', { name: 'Back to home' }).click();

  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Make time for meaningful work.' })).toBeVisible();
});
