// End-to-end check of milestone 3F: a frame is marked as a form and a text as a field in
// Inspect mode (undoably), then File > Export as React project saves a zip whose page
// uses a <form>, an input for the field and the submit function from api.ts.
import { expect, test, type Page } from '@playwright/test';
import { unzipSync } from 'fflate';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { buildExportQueueDocument } from './fixtures/exportQueueDesign';
import { buildInspectDocument } from './fixtures/inspectDesign';

const ZIP_NAME = 'Inspect sample React project.zip';
const SPEED_FRAMES = 20;
const SPEED_TARGET_MS = 5000;

async function openDesign(page: Page, name = 'Inspect sample.dxh', text = buildInspectDocument()) {
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, name, text);
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on', { timeout: 30_000 });
  await page.keyboard.press('Shift+I');
}

async function useAs(page: Page, layer: string, role: string) {
  await page.getByRole('treegrid', { name: 'Layers' }).getByRole('row', { name: layer }).click();
  await page.getByRole('button', { name: /Use as/ }).click();
  await page.getByRole('option', { name: role, exact: true }).click();
}

async function readZip(page: Page): Promise<Record<string, string>> {
  const bytes = await page.evaluate(async (fileName) => {
    const root = await navigator.storage.getDirectory();
    const file = await (await root.getFileHandle(fileName)).getFile();
    return [...new Uint8Array(await file.arrayBuffer())];
  }, ZIP_NAME);
  const decoder = new TextDecoder();
  const files = unzipSync(new Uint8Array(bytes));
  return Object.fromEntries(
    Object.entries(files).map(([path, data]) => [path, decoder.decode(data)]),
  );
}

test('marks a form and exports the design as a React project', async ({ page }) => {
  await openDesign(page);
  await useAs(page, 'Card', 'Form');
  await expect(page.getByRole('textbox', { name: 'Name in code' })).toHaveValue('Card');
  const tree = page.getByRole('treegrid', { name: 'Layers' });
  await tree.getByRole('row', { name: 'Card' }).click();
  await page.keyboard.press('ArrowRight');
  await useAs(page, 'Three items, ready to ship', 'Field');
  await page.getByRole('textbox', { name: 'Name in code' }).fill('note');
  await page.keyboard.press('Enter');

  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Export as React project…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Export as React project' });
  await expect(dialog.getByText('1 frame will be exported.', { exact: false })).toBeVisible();
  await page.evaluate((fileName) => {
    window.nextPickedFileName = fileName;
  }, ZIP_NAME);
  await dialog.getByRole('button', { name: 'Export project' }).click();
  await expect(page.getByText('Exported a React project with 1 page.')).toBeVisible();
  await expect(dialog).toBeHidden();

  const files = await readZip(page);
  const pageFile = files['inspect-sample/src/pages/Card.tsx'] ?? '';
  expect(pageFile).toContain('onSubmit={onCardValues}');
  expect(pageFile).toContain('name="note"');
  expect(pageFile).toContain('type="submit"');
  expect(files['inspect-sample/src/api.ts']).toContain('export async function submitCard');
  expect(files['inspect-sample/src/theme.css']).toContain('--brand-primary');

  // Three changes: the form mark, the field mark and its name.
  for (let step = 0; step < 3; step += 1) await page.keyboard.press('Control+z');
  await page.getByRole('treegrid', { name: 'Layers' }).getByRole('row', { name: 'Card' }).click();
  await expect(page.getByRole('textbox', { name: 'Name in code' })).toBeHidden();
  await expect(page.getByText('This part of DXH Studio stopped working.')).toHaveCount(0);
});

test('exports 20 frames as a React project in under 5 seconds', async ({ page }) => {
  // The queue design has 50 frames; keep the first 20 marked ready and export those.
  const design = JSON.parse(buildExportQueueDocument()) as {
    nodes: Partial<Record<string, Record<string, unknown>>>;
  };
  for (let index = 1; index <= SPEED_FRAMES; index += 1) {
    const frame = design.nodes[`node_frame${String(index)}`];
    if (frame) frame.readyForDev = { markedAt: '2027-01-01T00:00:00.000Z' };
  }
  await openDesign(page, 'Queue sample.dxh', JSON.stringify(design));
  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Export as React project…' }).click();
  const dialog = page.getByRole('dialog', { name: 'Export as React project' });
  await dialog.getByRole('radio', { name: 'Frames marked ready for dev' }).click();
  await expect(dialog.getByText('20 frames will be exported.', { exact: false })).toBeVisible();
  await page.evaluate(() => {
    window.nextPickedFileName = 'Queue sample React project.zip';
  });
  const started = Date.now();
  await dialog.getByRole('button', { name: 'Export project' }).click();
  await expect(page.getByText('Exported a React project with 20 pages.')).toBeVisible();
  const took = Date.now() - started;
  process.stdout.write(
    `[performance] React project, ${String(SPEED_FRAMES)} frames: ${String(took)} ms\n`,
  );
  expect(took).toBeLessThan(SPEED_TARGET_MS);
});
