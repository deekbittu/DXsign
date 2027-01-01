// End-to-end check of milestone 3D: frames can be marked ready for dev (undoably), the
// layers panel can show only marked frames, and queued layers export as one zip with
// every export setting. Also times a 50-frame queue at 2x against the 10-second target.
import { expect, test, type Page } from '@playwright/test';
import { unzipSync } from 'fflate';
import { buildExportQueueDocument, QUEUE_FRAME_COUNT } from './fixtures/exportQueueDesign';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { buildInspectDocument } from './fixtures/inspectDesign';

const ZIP_TARGET_MS = 10_000;

async function openDesign(page: Page, name: string, text: string) {
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, name, text);
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on', { timeout: 30_000 });
  await page.keyboard.press('Shift+I');
}

/** Makes the next save picker write to this file name. */
async function saveNextAs(page: Page, name: string) {
  await page.evaluate((fileName) => {
    window.nextPickedFileName = fileName;
  }, name);
}

async function readZipNames(page: Page, name: string): Promise<string[]> {
  const bytes = await page.evaluate(async (fileName) => {
    const root = await navigator.storage.getDirectory();
    const file = await (await root.getFileHandle(fileName)).getFile();
    return [...new Uint8Array(await file.arrayBuffer())];
  }, name);
  return Object.keys(unzipSync(new Uint8Array(bytes))).sort();
}

test('marks a frame ready for dev and filters the layers panel', async ({ page }) => {
  await openDesign(page, 'Queue sample.dxh', buildExportQueueDocument());
  const tree = page.getByRole('treegrid', { name: 'Layers' });
  await tree.getByRole('row', { name: 'Screen 50', exact: true }).click();
  await page.getByRole('button', { name: 'Mark ready for dev' }).click();
  await expect(page.getByText('Marked ready for dev.')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Remove ready for dev' })).toBeVisible();
  const row = tree.getByRole('row', { name: 'Screen 50', exact: true });
  await expect(row.getByLabel('Ready for dev')).toBeVisible();

  const filter = page.getByRole('switch', { name: 'Show only ready for dev' });
  await filter.click();
  await expect(tree.getByRole('row')).toHaveCount(1);
  await filter.click();
  await expect(tree.getByRole('row', { name: 'Screen 49', exact: true })).toBeVisible();

  await row.click();
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('button', { name: 'Mark ready for dev' })).toBeVisible();
  await expect(filter).toBeHidden();
  await expect(page.getByText('This part of DXH Studio stopped working.')).toHaveCount(0);
});

test('exports the queued layers as one zip', async ({ page }) => {
  await openDesign(page, 'Inspect sample.dxh', buildInspectDocument());
  await expect(page.getByText('The export queue is empty.')).toBeVisible();
  await page.getByRole('row', { name: 'Card' }).click();
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Add to export queue' }).click();
  await page.getByRole('row', { name: 'Button' }).click();
  await page.getByRole('button', { name: 'Add to export queue' }).click();
  await page.getByRole('row', { name: 'Order summary' }).click();
  await page.getByRole('button', { name: 'Add to export queue' }).click();
  await page.getByRole('button', { name: 'Remove Order summary from the export queue' }).click();
  await saveNextAs(page, 'cards.zip');
  await page.getByRole('button', { name: 'Export 2 files as zip' }).click();
  await expect(page.getByText('Exported 2 files in one zip.')).toBeVisible();
  expect(await readZipNames(page, 'cards.zip')).toEqual(['Button.png', 'Card.png']);
});

test('exports 50 frames at 2x in one zip within 10 seconds', async ({ page }) => {
  test.setTimeout(120_000);
  await openDesign(page, 'Queue sample.dxh', buildExportQueueDocument());
  await page.keyboard.press('Control+a');
  await page
    .getByRole('button', { name: `Add ${String(QUEUE_FRAME_COUNT)} layers to export queue` })
    .click();
  const button = page.getByRole('button', {
    name: `Export ${String(QUEUE_FRAME_COUNT)} files as zip`,
  });
  await saveNextAs(page, 'screens.zip');
  const started = Date.now();
  await button.click();
  await expect(
    page.getByText(`Exported ${String(QUEUE_FRAME_COUNT)} files in one zip.`),
  ).toBeVisible({
    timeout: 60_000,
  });
  const elapsed = Date.now() - started;
  const summary = `${String(QUEUE_FRAME_COUNT)} frames at 2x zipped in ${String(elapsed)} ms`;
  process.stdout.write(`[performance] Export queue: ${summary}\n`);
  expect(elapsed).toBeLessThan(ZIP_TARGET_MS);
  const names = await readZipNames(page, 'screens.zip');
  expect(names).toHaveLength(QUEUE_FRAME_COUNT);
  expect(names).toContain('Screen 1@2x.png');
});
