// End-to-end check of milestone 1F: wrapping layers in Auto Layout with Shift+A, changing
// gap and padding in the panel, fill sizing, and aligning and distributing with shortcuts.
import { expect, test, type Page } from '@playwright/test';
import { clickEmptyCanvas, drag, savedLayers, startDesign } from './fixtures/designSession';

type Point = { x: number; y: number };

async function rectangle(page: Page, from: [number, number], to: [number, number]) {
  await clickEmptyCanvas(page);
  await page.keyboard.press('r');
  await drag(page, from, to);
}

async function setField(page: Page, name: string, value: string) {
  const field = page.getByRole('textbox', { name, exact: true });
  await field.fill(value);
  await field.press('Enter');
}

async function threeRectangles(page: Page, c: Point) {
  await rectangle(page, [c.x - 300, c.y - 100], [c.x - 240, c.y - 40]);
  await rectangle(page, [c.x - 200, c.y - 60], [c.x - 100, c.y]);
  await rectangle(page, [c.x - 40, c.y - 120], [c.x, c.y - 20]);
}

test('wraps layers in Auto Layout and lays them out from the panel', async ({ page }) => {
  const center = await startDesign(page);
  await threeRectangles(page, center);
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Shift+A');
  await setField(page, 'Gap', '10');
  await setField(page, 'Left padding', '20');
  let layers = await savedLayers(page);
  const frame = layers.find((layer) => layer.type === 'frame');
  expect(frame).toMatchObject({ autoLayout: { direction: 'horizontal', gap: 10 } });
  const kids = layers.filter((layer) => layer.parentId === (frame?.['id'] as string));
  expect(kids.map((kid) => kid.x)).toEqual([20, 90, 200]);
  expect(frame?.width).toBe(240);

  await setField(page, 'Width', '400');
  await page.mouse.click(center.x - 150, center.y - 70);
  await page.getByRole('button', { name: /Width sizing/ }).click();
  await page.getByRole('option', { name: 'Fill container' }).click();
  layers = await savedLayers(page);
  const middle = layers.find((layer) => layer.x === 90);
  expect(middle?.width).toBe(260);
});

test('aligns bottoms and distributes with shortcuts', async ({ page }) => {
  const center = await startDesign(page);
  await threeRectangles(page, center);
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Alt+KeyS');
  await page.keyboard.press('Alt+Shift+KeyH');
  const layers = await savedLayers(page);
  const bottoms = layers.map((layer) => layer.y + layer.height);
  expect(new Set(bottoms).size).toBe(1);
  const sorted = [...layers].sort((a, b) => a.x - b.x);
  const gaps = sorted.slice(1).map((layer, i) => layer.x - (sorted[i].x + sorted[i].width));
  expect(gaps[0]).toBeCloseTo(gaps[1] ?? 0);
});
