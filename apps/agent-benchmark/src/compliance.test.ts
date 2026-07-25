import assert from 'node:assert/strict';
import test from 'node:test';
import { findGeneratedTestPolicyViolations } from './compliance.js';

test('generated-suite policy allows Playwright and neutral domain imports', () => {
  const source = `import { expect, test } from '@playwright/test';
import { tempoLocators } from '@domain/tempo';
test('local behavior', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId(tempoLocators.homeCta.testId)).toBeVisible();
});`;
  assert.deepEqual(findGeneratedTestPolicyViolations('apps/site/src/tests/agent/site.spec.ts', source), []);
});

test('generated-suite policy rejects imports, skips, focus, and network escapes', () => {
  const source = `import { test } from '@playwright/test';
import { secret } from '../../app';
test.skip('missing behavior', async ({ page }) => {
  await page.goto('https://example.com');
  await fetch('/probe');
});`;
  const violations = findGeneratedTestPolicyViolations('apps/site/src/tests/agent/site.spec.ts', source);
  assert.equal(violations.some((violation) => violation.includes('forbidden import')), true);
  assert.equal(violations.some((violation) => violation.includes('skipped')), true);
  assert.equal(violations.some((violation) => violation.includes('network')), true);
});

test('generated-suite policy rejects source files and Playwright request APIs', () => {
  const source = `import { test } from '@playwright/test';
test('probe', async ({ page, request }) => {
  await page.goto('file:///tmp/source.html');
  await request.get('/internal');
  await page.request.post('/internal');
});`;
  const violations = findGeneratedTestPolicyViolations('apps/site/src/tests/agent/probe.spec.ts', source);
  assert.equal(violations.filter((violation) => violation.includes('network')).length, 1);
});
