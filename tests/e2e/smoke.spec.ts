import { test, expect } from '@playwright/test';

test('smoke review, brief, questions, and copy', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const issues: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error' || message.type() === 'warning') {
      issues.push(`${message.type()}: ${message.text()}`);
    }
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Sample requests' }).click();
  await page.getByRole('button', { name: 'Bakery website' }).click();
  await page.getByRole('button', { name: 'Review request' }).click();

  await expect(page.getByRole('heading', { name: 'Request review' })).toBeVisible();
  await expect(page.getByRole('button', { name: /Confirmed \d+/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Unclear \d+/ })).toBeVisible();
  await expect(page.getByRole('button', { name: /Missing \d+/ })).toBeVisible();

  await page.getByRole('tab', { name: 'Brief' }).click();
  await page.getByLabel('Pages or screens item 1').fill('Home and Contact');
  await page.getByRole('button', { name: 'Copy brief' }).click();
  await expect(page.getByText('Copied to clipboard.', { exact: true }).last()).toBeVisible();

  await page.getByRole('tab', { name: 'Questions' }).click();
  await expect(page.getByText('Ask first')).toBeVisible();
  await page.getByRole('button', { name: 'Copy selected questions' }).click();
  await expect(page.getByText('Copied to clipboard.', { exact: true }).last()).toBeVisible();

  expect(issues).toEqual([]);
});
