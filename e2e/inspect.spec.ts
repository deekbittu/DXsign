// End-to-end check of milestone 3A: Inspect mode picks layers without moving them, shows
// the selected layer's size and lists the space to the hovered layer (or, with Alt, to
// its parent frame). Drawing tools and editing shortcuts are off while inspecting.
import { expect, test } from '@playwright/test';
import { drag, savedLayers, startDesign } from './fixtures/designSession';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { buildInspectDocument } from './fixtures/inspectDesign';

test('measures between layers without changing them', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await page.keyboard.press('f');
  await drag(page, at(-200, -150), at(200, 150));
  await page.keyboard.press('r');
  await drag(page, at(-150, -100), at(-50, 0));
  await page.keyboard.press('r');
  await drag(page, at(50, -100), at(150, 0));
  const before = await savedLayers(page);

  await page.keyboard.press('Shift+I');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Select a layer to see its measurements and code.')).toBeVisible();
  await page.mouse.click(...at(-100, -50));
  await expect(page.getByRole('heading', { name: 'Size and position' })).toBeVisible();
  await page.mouse.move(...at(100, -50));
  await expect(page.getByRole('heading', { name: 'Space to Rectangle' })).toBeVisible();
  const values = page.getByTestId('inspect-value');
  await expect(values.last()).toHaveText('100');

  await page.keyboard.down('Alt');
  await expect(page.getByRole('heading', { name: 'Space to Frame' })).toBeVisible();
  await page.keyboard.up('Alt');

  await drag(page, at(-100, -50), at(-20, 60));
  await page.keyboard.press('Delete');
  await page.keyboard.press('r');
  await expect(page.getByRole('radio', { name: 'Rectangle (R)' })).toBeDisabled();
  expect(await savedLayers(page)).toEqual(before);

  await expect(page.getByText('This part of DXH Studio stopped working.')).toHaveCount(0);
  await page.keyboard.press('Shift+I');
  await expect(page.getByText('Select a layer to see its measurements and code.')).toBeHidden();
  await expect(page.getByText('This part of DXH Studio stopped working.')).toHaveCount(0);
});

test.describe('values', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('shows a layer’s values in the chosen color format and copies one', async ({ page }) => {
    const center = await startDesign(page);
    const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
    await page.keyboard.press('r');
    await drag(page, at(-50, -50), at(50, 30));
    await page.keyboard.press('Shift+I');
    await page.mouse.click(...at(0, 0));
    await expect(page.getByRole('heading', { name: 'Fills' })).toBeVisible();
    const fill = page.getByRole('button', { name: /^Copy Solid: #/ });
    await expect(fill).toBeVisible();
    await page.getByRole('button', { name: /Color format/ }).click();
    await page.getByRole('option', { name: 'RGB' }).click();
    await expect(page.getByRole('button', { name: /^Copy Solid: rgb\(/ })).toBeVisible();
    await page.getByRole('button', { name: 'Copy Width: 100' }).click();
    await expect(page.getByText('Copied Width.')).toBeVisible();
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('100');
  });
});

test.describe('code', () => {
  test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

  test('generates code with token names and copies it', async ({ page }) => {
    await installTestFilePickers(page);
    await page.goto('/');
    await writeTestFile(page, 'Inspect sample.dxh', buildInspectDocument());
    await page.getByRole('button', { name: 'Open .dxh file' }).click();
    const canvas = page.getByRole('img', { name: 'Design canvas' });
    await expect(canvas).toHaveAttribute('data-input', 'on', { timeout: 30_000 });
    await page.keyboard.press('Shift+I');
    await page.getByRole('row', { name: 'Card' }).click();
    await page.keyboard.press('ArrowRight');
    await page.getByRole('row', { name: 'Button' }).click();
    const css = page.getByLabel('CSS code for the selected layer');
    await expect(css).toContainText('background: var(--brand-primary, #0E9F9A);');
    await page.getByRole('button', { name: /Language/ }).click();
    await page.getByRole('option', { name: 'SwiftUI' }).click();
    const swift = page.getByLabel('SwiftUI code for the selected layer');
    await expect(swift).toContainText('RoundedRectangle(cornerRadius: 8) // radius/md');
    await page.getByRole('button', { name: 'Copy code' }).click();
    await expect(page.getByText('Copied the code.')).toBeVisible();
    const copied = await page.evaluate(() => navigator.clipboard.readText());
    expect(copied).toContain('// Brand / Primary');
  });
});
