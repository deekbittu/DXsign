// End-to-end check of milestone 1H: export settings make SVG and PDF files, an SVG with
// an unsupported part is imported with a report, and an exported PDF imports back as a
// frame of layers.
import { expect, test, type Page } from '@playwright/test';
import { clickEmptyCanvas, drag, savedLayers, startDesign } from './fixtures/designSession';
import { readTestFile, writeTestFile } from './fixtures/filePickers';

const TEST_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50">
  <rect id="Box" x="5" y="5" width="40" height="40" rx="4" fill="#ff8800"/>
  <circle cx="75" cy="25" r="20" fill="steelblue" stroke="#222" stroke-width="2"/>
  <foreignObject width="10" height="10"/>
</svg>`;

/** Lets the next save use its suggested name again after a test picked a file. */
async function forgetPickedFile(page: Page) {
  await page.evaluate(() => {
    delete window.nextPickedFileName;
  });
}

async function chooseFormat(page: Page, index: number, format: string) {
  await page
    .getByRole('button', { name: /Format/ })
    .nth(index)
    .click();
  await page.getByRole('option', { name: format, exact: true }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
}

async function drawFrameWithShape(page: Page) {
  const c = await startDesign(page);
  await page.keyboard.press('f');
  await drag(page, [c.x - 200, c.y - 100], [c.x, c.y]);
  await page.keyboard.press('o');
  await drag(page, [c.x - 180, c.y - 80], [c.x - 120, c.y - 20]);
  await page.mouse.click(c.x - 5, c.y - 5);
  return c;
}

test('exports a frame as SVG and PDF from its export settings', async ({ page }) => {
  await drawFrameWithShape(page);
  const add = page.getByRole('button', { name: 'Add export setting' });
  await add.click();
  await add.click();
  await chooseFormat(page, 0, 'SVG');
  await chooseFormat(page, 1, 'PDF');
  await page.getByRole('button', { name: /^Export Frame/ }).click();
  await expect(page.getByText('Exported 2 files.')).toBeVisible();
  const svg = await readTestFile(page, 'Frame.svg');
  expect(svg).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="200" height="100"/);
  expect(svg).toContain('A');
  expect((await readTestFile(page, 'Frame@2x.pdf')).startsWith('%PDF-')).toBe(true);
});

test('imports an SVG as layers and reports what was left out', async ({ page }) => {
  await startDesign(page);
  await writeTestFile(page, 'Shapes.svg', TEST_SVG);
  await page.keyboard.press('Control+Shift+KeyK');
  await expect(
    page.getByText('These SVG parts were left out: embedded web content.'),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Got it' }).click();
  await forgetPickedFile(page);
  await clickEmptyCanvas(page);
  const layers = await savedLayers(page);
  expect(layers.find((layer) => layer.type === 'frame')?.['name']).toBe('Shapes');
  expect(layers.filter((layer) => layer.type === 'vector')).toHaveLength(2);
  expect(layers.find((layer) => layer['name'] === 'Box')).toMatchObject({ width: 40, height: 40 });
});

test('imports an exported PDF back as a frame of layers', async ({ page }) => {
  await drawFrameWithShape(page);
  await page.getByRole('button', { name: 'Add export setting' }).click();
  await chooseFormat(page, 0, 'PDF');
  await page.getByRole('button', { name: /^Export Frame/ }).click();
  await expect(page.getByText('Exported 1 file.')).toBeVisible();
  await page.evaluate(() => {
    window.nextPickedFileName = 'Frame.pdf';
  });
  await page.keyboard.press('Control+Shift+KeyK');
  await expect(page.getByText('Imported Frame.')).toBeVisible();
  await forgetPickedFile(page);
  await clickEmptyCanvas(page);
  const layers = await savedLayers(page);
  expect(layers.find((layer) => layer['name'] === 'Page 1')).toMatchObject({
    width: 200,
    height: 100,
  });
  expect(layers.filter((layer) => layer.type === 'vector').length).toBeGreaterThanOrEqual(2);
});
