// End-to-end check of milestone 1E: typing text with the text tool, auto-sized boxes,
// editing text again, and changing font, size and alignment in the Text section.
import { expect, test } from '@playwright/test';
import { clickEmptyCanvas, drag, savedLayers, startDesign } from './fixtures/designSession';

test('types a line that grows with its text, then edits it again', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('t');
  await page.mouse.click(center.x - 200, center.y);
  await page.keyboard.type('Hello');
  await page.keyboard.press('Escape');
  let [text] = await savedLayers(page);
  expect(text).toMatchObject({ type: 'text', characters: 'Hello', sizing: 'auto-width' });
  const shortWidth = text.width;
  expect(shortWidth).toBeGreaterThan(20);

  await page.mouse.dblclick(center.x - 190, center.y + 10);
  await page.keyboard.press('End');
  await page.keyboard.type(' world');
  await page.keyboard.press('Escape');
  [text] = await savedLayers(page);
  expect(text.characters).toBe('Hello world');
  expect(text.width).toBeGreaterThan(shortWidth);
  expect(text.name).toBe('Hello');
});

test('wraps text in a drawn box and changes it in the Text section', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('t');
  await drag(page, [center.x - 200, center.y - 100], [center.x, center.y - 60]);
  await page.keyboard.type('A longer sentence that wraps inside its box.');
  await page.keyboard.press('Escape');
  const fontSize = page.getByRole('textbox', { name: 'Size' });
  await fontSize.fill('32');
  await fontSize.press('Enter');
  await page.getByRole('radio', { name: 'Align center' }).click();
  await clickEmptyCanvas(page);
  const [text] = await savedLayers(page);
  expect(text).toMatchObject({
    sizing: 'auto-height',
    width: 200,
    fontSize: 32,
    textAlign: 'center',
  });
  expect(text.height).toBeGreaterThan(80);
});

test('an empty new text layer is not kept', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('t');
  await page.mouse.click(center.x, center.y);
  await page.keyboard.press('Escape');
  await page.keyboard.press('r');
  await drag(page, [center.x, center.y], [center.x + 50, center.y + 50]);
  const layers = await savedLayers(page);
  expect(layers.map((layer) => layer.type)).toEqual(['rectangle']);
});
