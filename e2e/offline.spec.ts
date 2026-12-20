// Checks that after one online visit the installed app starts and draws with no network.
import { expect, test } from '@playwright/test';

test('DXH Studio starts and opens a new design while offline', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.getByText('DXH Studio is ready to work offline.')).toBeVisible();
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });

  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'Create new design' }).click();
  await expect(page.getByRole('img', { name: 'DXH Studio logo' })).toBeVisible();
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect
    .poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.width))
    .toBeGreaterThan(1);
  await expect(
    page.getByText('You’re offline. Everything still works and saves on this device.'),
  ).toBeVisible();
});
