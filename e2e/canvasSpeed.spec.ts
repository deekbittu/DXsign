// Phase 1 speed target: panning and zooming a page of 10,000 layers stays at 60 frames per
// second. The test pans, then zooms, with the wheel for two seconds each, one event per
// frame, and records how long frames took. Headless test browsers draw without a GPU, so
// the result is reported here; the 60 fps target is checked on a real machine (see
// ARCHITECTURE.md). Phase 2 adds the same check in Prototype mode with 200 link arrows;
// Phase 3 times moving the pointer over layers in Inspect mode, which measures each frame.
import { expect, test, type Page } from '@playwright/test';
import { measurePanAndZoom } from './fixtures/frameTiming';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { buildManyLayersDocument, MANY_LAYERS_COUNT } from './fixtures/manyLayers';

/** Phase 2 target: pan and zoom stay at the Phase 1 numbers with this many arrows shown. */
const LINK_COUNT = 200;

async function openManyLayers(page: Page, linkCount: number) {
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, 'Many layers.dxh', buildManyLayersDocument(linkCount));
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on', { timeout: 30_000 });
}

test('pans and zooms 10,000 layers smoothly', async ({ page }) => {
  test.setTimeout(120_000);
  await openManyLayers(page, 0);
  await measurePanAndZoom(page, `${String(MANY_LAYERS_COUNT)} layers`);
});

test('pans and zooms with 200 link arrows in Prototype mode', async ({ page }) => {
  test.setTimeout(120_000);
  await openManyLayers(page, LINK_COUNT);
  await page.keyboard.press('Shift+E');
  await expect(page.getByRole('radio', { name: 'Prototype' })).toBeChecked();
  await measurePanAndZoom(page, `${String(MANY_LAYERS_COUNT)} layers, ${String(LINK_COUNT)} links`);
});

test('measures while the pointer moves over 10,000 layers in Inspect mode', async ({ page }) => {
  test.setTimeout(120_000);
  await openManyLayers(page, 0);
  await page.keyboard.press('Shift+I');
  await expect(page.getByRole('radio', { name: 'Inspect' })).toBeChecked();
  const box = await page.getByRole('img', { name: 'Design canvas' }).boundingBox();
  await page.mouse.click(
    (box?.x ?? 0) + (box?.width ?? 0) / 2,
    (box?.y ?? 0) + (box?.height ?? 0) / 2,
  );
  await measurePanAndZoom(page, `${String(MANY_LAYERS_COUNT)} layers, Inspect`, ['hover', 'pan']);
});
