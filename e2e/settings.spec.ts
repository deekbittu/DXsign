// End-to-end settings: theme is remembered, the error log lists problems and copies
// details, and storage controls work.
import { expect, test } from '@playwright/test';

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('the chosen theme is remembered after a reload', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByRole('dialog').getByRole('radio', { name: 'Light' }).check();
  await expect(page.locator('.dxsign-theme').first()).toHaveCSS('color-scheme', 'light');
  await page.keyboard.press('Escape');
  await page.reload();
  await expect(page.locator('.dxsign-theme').first()).toHaveCSS('color-scheme', 'light');
});

test('the error log starts empty, then lists a problem and copies its details', async ({
  page,
}) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open settings' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Error log' }).click();
  await expect(dialog.getByText('No problems have been recorded.')).toBeVisible();
  await page.keyboard.press('Escape');

  await page.evaluate(() => {
    window.setTimeout(() => {
      void Promise.reject(new Error('simulated failure for the log'));
    }, 0);
  });
  await expect(page.getByText(/Code: DXH-APP-001/)).toBeVisible();

  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByRole('dialog').getByRole('tab', { name: 'Error log' }).click();
  const table = page.getByRole('grid', { name: 'Recent problems' });
  await expect(table.getByText('DXH-APP-001')).toBeVisible();
  await table.getByRole('button', { name: 'Copy details' }).first().click();
  await expect(page.getByText('Details copied.', { exact: false })).toBeVisible();
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  expect(copied).toContain('Code: DXH-APP-001');
  expect(copied).toContain('simulated failure for the log');
});

test('storage settings show usage and can remove autosaved copies', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Open settings' }).click();
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('tab', { name: 'Storage' }).click();
  await expect(dialog.getByText(/DXH Studio uses .+\. .+ is still available\./)).toBeVisible();
  await dialog.getByRole('button', { name: 'Remove autosaved copies' }).click();
  const confirm = page.getByRole('alertdialog');
  await expect(confirm.getByText('Remove autosaved copies?')).toBeVisible();
  await confirm.getByRole('button', { name: 'Remove copies' }).click();
  await expect(page.getByText('Autosaved copies removed.')).toBeVisible();
});
