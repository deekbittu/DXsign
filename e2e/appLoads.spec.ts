// Checks that the production build loads in a real browser without console errors.
import { expect, test } from '@playwright/test';

test('app loads with its name and no console errors', async ({ page }) => {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));

  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'DXsign' })).toBeVisible();
  expect(consoleErrors).toEqual([]);
});
