// Checks that the production build loads with the DXsign theme and no console errors.
import { expect, test, type Page } from '@playwright/test';

function collectConsoleErrors(page: Page): string[] {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  return consoleErrors;
}

test('app loads in the dark DXsign theme with no console errors', async ({ page }) => {
  const consoleErrors = collectConsoleErrors(page);
  await page.goto('/');

  await expect(page.getByRole('heading', { name: 'DXsign' })).toBeVisible();
  const themeRoot = page.locator('.dxsign-theme');
  await expect(themeRoot).toHaveCSS('color-scheme', 'dark');
  const fontFamily = await themeRoot.evaluate((element) => getComputedStyle(element).fontFamily);
  expect(fontFamily).toContain('IBM Plex Sans');
  const fontLoaded = await page.evaluate(async () => {
    await document.fonts.ready;
    return document.fonts.check('16px "IBM Plex Sans"');
  });
  expect(fontLoaded).toBe(true);
  expect(consoleErrors).toEqual([]);
});

test('theme button switches to the light theme', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(page.locator('.dxsign-theme')).toHaveCSS('color-scheme', 'light');
  await expect(page.getByRole('button', { name: 'Switch to dark theme' })).toBeVisible();
});

test('an unexpected background problem is shown as a toast with its code', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'DXsign' })).toBeVisible();
  await page.evaluate(() => {
    window.setTimeout(() => {
      void Promise.reject(new Error('simulated background failure'));
    }, 0);
  });
  const toast = page.getByText(/DXsign ran into a problem it didn’t expect/);
  await expect(toast).toBeVisible();
  await expect(toast).toContainText('Code: DXH-APP-001');
});
