// Checks that the production build loads the full window in the DXH Studio theme, the canvas
// draws with CanvasKit, and nothing logs a console error.
import { expect, test, type Locator, type Page } from '@playwright/test';

function collectConsoleErrors(page: Page): string[] {
  const consoleErrors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  page.on('pageerror', (error) => consoleErrors.push(error.message));
  return consoleErrors;
}

/** Reads the center pixel of an element as it appears on screen, as "#rrggbb". */
async function centerPixelColor(page: Page, element: Locator): Promise<string> {
  const png = await element.screenshot();
  return page.evaluate(
    async (dataUrl) => {
      const image = await createImageBitmap(await (await fetch(dataUrl)).blob());
      const canvas = new OffscreenCanvas(image.width, image.height);
      const context = canvas.getContext('2d');
      if (!context) throw new Error('No 2D context');
      context.drawImage(image, 0, 0);
      const [red = 0, green = 0, blue = 0] = context.getImageData(
        image.width / 2,
        image.height / 2,
        1,
        1,
      ).data;
      return `#${[red, green, blue].map((value) => value.toString(16).padStart(2, '0')).join('')}`;
    },
    `data:image/png;base64,${png.toString('base64')}`,
  );
}

async function openNewDesign(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByRole('button', { name: 'Create new design' }).click();
}

test('the main window loads in the dark DXH Studio theme with no console errors', async ({
  page,
}) => {
  const consoleErrors = collectConsoleErrors(page);
  await openNewDesign(page);

  await expect(page.getByRole('img', { name: 'DXH Studio logo' })).toBeVisible();
  await expect(page.getByRole('textbox', { name: 'Document name' })).toHaveValue('Untitled design');
  await expect(page.getByText('This page has no layers yet.')).toBeVisible();
  await expect(page.getByText('Nothing is selected.')).toBeVisible();
  await expect(page.getByText('All changes saved')).toBeVisible();
  const themeRoot = page.locator('.dxsign-theme');
  await expect(themeRoot).toHaveCSS('color-scheme', 'dark');
  const fontFamily = await themeRoot.evaluate((element) => getComputedStyle(element).fontFamily);
  expect(fontFamily).toContain('IBM Plex Sans');
  expect(consoleErrors).toEqual([]);
});

test('the canvas is drawn by CanvasKit in the theme color', async ({ page }) => {
  await openNewDesign(page);
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toBeVisible();
  await expect
    .poll(() => canvas.evaluate((element: HTMLCanvasElement) => element.width))
    .toBeGreaterThan(1);
  await expect.poll(() => centerPixelColor(page, canvas)).toBe('#1b1b1b');

  await page.getByRole('button', { name: 'Switch to light theme' }).click();
  await expect(themeRootOf(page)).toHaveCSS('color-scheme', 'light');
  await expect.poll(() => centerPixelColor(page, canvas)).toBe('#ececec');
});

function themeRootOf(page: Page): Locator {
  // A toast or tooltip can open its own themed layer; the app's root comes first.
  return page.locator('.dxsign-theme').first();
}

test('renaming the document shows unsaved changes', async ({ page }) => {
  await openNewDesign(page);
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill('Poster');
  await nameField.press('Enter');
  await expect(page.getByText('Unsaved changes')).toBeVisible();
});

test('an unexpected background problem is shown as a toast with its code', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('img', { name: 'DXH Studio logo' })).toBeVisible();
  await page.evaluate(() => {
    window.setTimeout(() => {
      void Promise.reject(new Error('simulated background failure'));
    }, 0);
  });
  const toast = page.getByText(/DXH Studio ran into a problem it didn’t expect/);
  await expect(toast).toBeVisible();
  await expect(toast).toContainText('Code: DXH-APP-001');
});
