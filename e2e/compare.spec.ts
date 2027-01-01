// End-to-end check of milestone 3E: save a version, change the design, compare the frame
// side by side and overlaid with the change list, and carry versions inside the .dxh with
// Save with versions.
import { expect, test, type Page } from '@playwright/test';
import { clickEmptyCanvas, drag, startDesign } from './fixtures/designSession';
import { installTestFilePickers, readTestFile, writeTestFile } from './fixtures/filePickers';

async function drawAndSaveVersion(page: Page) {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await page.keyboard.press('f');
  await drag(page, at(-200, -150), at(200, 150));
  await page.keyboard.press('r');
  await drag(page, at(-150, -100), at(-50, 0));
  await page.keyboard.press('Shift+I');
  await page.getByRole('textbox', { name: 'Version name' }).fill('Draft');
  await page.getByRole('button', { name: 'Save version' }).click();
  await expect(page.getByText('Saved version “Draft”.')).toBeVisible();
  await expect(page.getByRole('list', { name: 'Saved versions' })).toContainText('Draft');
  return at;
}

test('compares a saved version with the current design', async ({ page }) => {
  const at = await drawAndSaveVersion(page);
  await page.keyboard.press('Shift+I');
  await clickEmptyCanvas(page);
  await drag(page, at(-100, -50), at(0, 20));
  await page.keyboard.press('Shift+I');
  await page.getByRole('button', { name: 'Compare versions' }).click();

  const dialog = page.getByRole('dialog');
  await expect(dialog.getByRole('heading', { name: 'Compare versions' })).toBeVisible();
  await expect(dialog.getByRole('list', { name: 'Changes in this frame' })).toHaveText(
    'Rectangle: moved',
  );
  await expect(dialog.getByRole('img', { name: /, Before$/ })).toBeVisible();
  await expect(dialog.getByRole('img', { name: /, After$/ })).toBeVisible();
  await dialog.getByRole('radio', { name: 'Overlay' }).click();
  await expect(dialog.getByRole('slider', { name: 'Show after' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Close compare' }).click();
  await expect(dialog).toBeHidden();
  await expect(page.getByText('This part of DXH Studio stopped working.')).toHaveCount(0);
});

test('keeps versions inside the file with Save with versions', async ({ page, browser }) => {
  await drawAndSaveVersion(page);
  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Save with versions' }).click();
  await expect(page.getByText('Saved Canvas.dxh.')).toBeVisible();
  const text = await readTestFile(page, 'Canvas.dxh');
  expect(JSON.parse(text)).toMatchObject({ versions: [{ name: 'Draft' }] });

  const fresh = await browser.newPage();
  await installTestFilePickers(fresh);
  await fresh.goto('/');
  await writeTestFile(fresh, 'Canvas.dxh', text);
  await fresh.getByRole('button', { name: 'Open .dxh file' }).click();
  const canvas = fresh.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on', { timeout: 30_000 });
  await fresh.keyboard.press('Shift+I');
  await expect(fresh.getByRole('list', { name: 'Saved versions' })).toContainText('Draft');
  await fresh.close();
});
