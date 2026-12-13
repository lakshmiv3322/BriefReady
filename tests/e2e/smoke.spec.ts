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

test('narrow viewport and tabs remain usable', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/');
  await page.getByRole('button', { name: 'Sample requests' }).click();
  await page.getByRole('button', { name: 'Bakery website' }).click();
  await page.getByRole('button', { name: 'Review request' }).click();
  await expect(page.getByRole('heading', { name: 'Request review' })).toBeVisible();

  const originalPanel = page.locator('details').nth(1);
  for (const width of [320, 360, 768, 1024, 1280, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    const hasHorizontalOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(hasHorizontalOverflow, `horizontal overflow at ${width}px`).toBe(false);
    await expect(originalPanel).toHaveJSProperty('open', width >= 1024);
  }

  await page.getByRole('tab', { name: 'Review' }).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab', { name: 'Brief' })).toHaveAttribute('aria-selected', 'true');
});
