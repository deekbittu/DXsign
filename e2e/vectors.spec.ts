// End-to-end check of milestone 1D: drawing paths with the pen and pencil, combining
// shapes with boolean operations, flattening, and masks.
import { expect, test, type Page } from '@playwright/test';
import { clickEmptyCanvas, drag, savedLayers, startDesign } from './fixtures/designSession';

async function chooseFromEditMenu(page: Page, item: string) {
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('menuitem', { name: item }).click();
}

test('draws a closed path with the pen and a smooth stroke with the pencil', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('p');
  await page.mouse.click(center.x - 200, center.y - 100);
  await drag(page, [center.x - 100, center.y - 100], [center.x - 60, center.y - 60]);
  await page.mouse.click(center.x - 100, center.y);
  await page.mouse.click(center.x - 200, center.y - 100);
  await page.keyboard.press('Shift+p');
  await page.mouse.move(center.x + 50, center.y);
  await page.mouse.down();
  for (let step = 0; step <= 20; step += 1) {
    await page.mouse.move(center.x + 50 + step * 8, center.y + Math.sin(step / 3) * 30);
  }
  await page.mouse.up();
  const vectors = (await savedLayers(page)).filter((layer) => layer.type === 'vector');
  expect(vectors).toHaveLength(2);
  const firstPath = (index: number) =>
    (vectors[index]?.paths as { closed: boolean; points: object[] }[] | undefined)?.[0];
  expect(firstPath(0)).toMatchObject({ closed: true });
  expect(firstPath(0)?.points).toHaveLength(3);
  expect(firstPath(1)?.closed).toBe(false);
});

test('unites, subtracts and flattens shapes from the Edit menu', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('r');
  await drag(page, [center.x - 100, center.y - 100], [center.x, center.y]);
  await page.keyboard.press('o');
  await drag(page, [center.x - 50, center.y - 50], [center.x + 50, center.y + 50]);
  await page.keyboard.press('Control+a');
  await chooseFromEditMenu(page, 'Union selection');
  await expect(page.getByRole('row', { name: 'Union' })).toBeVisible();
  let layers = await savedLayers(page);
  expect(layers).toHaveLength(1);
  expect(layers[0]).toMatchObject({ type: 'vector', width: 150, height: 150 });

  await clickEmptyCanvas(page);
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('row', { name: 'Rectangle' })).toBeVisible();
  await page.keyboard.press('Control+a');
  await chooseFromEditMenu(page, 'Subtract selection');
  layers = await savedLayers(page);
  expect(layers[0]).toMatchObject({ type: 'vector', width: 100, height: 100 });

  await clickEmptyCanvas(page);
  await page.keyboard.press('Control+z');
  await expect(page.getByRole('row', { name: 'Rectangle' })).toBeVisible();
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+e');
  layers = await savedLayers(page);
  expect(layers.map((layer) => layer.type)).toEqual(['vector']);
});

test('uses the bottom layer as a mask for the layers above it', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('o');
  await drag(page, [center.x - 100, center.y - 100], [center.x + 100, center.y + 100]);
  await page.keyboard.press('r');
  await drag(page, [center.x - 50, center.y - 150], [center.x + 150, center.y + 50]);
  await page.keyboard.press('Control+a');
  await chooseFromEditMenu(page, 'Use as mask');
  await expect(page.getByRole('row', { name: 'Mask group' })).toBeVisible();
  const layers = await savedLayers(page);
  const ellipse = layers.find((layer) => layer.type === 'ellipse');
  expect(ellipse?.isMask).toBe(true);
  expect(layers.find((layer) => layer.type === 'rectangle')?.parentId).toBe(ellipse?.parentId);
});

test('edits the points of a path: drag a point, delete a point', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('p');
  await page.mouse.click(center.x - 100, center.y);
  await page.mouse.click(center.x, center.y - 100);
  await page.mouse.click(center.x + 100, center.y);
  await page.keyboard.press('Enter');
  await page.mouse.dblclick(center.x - 50, center.y - 50);
  await drag(page, [center.x, center.y - 100], [center.x, center.y - 150]);
  const [path] = (await savedLayers(page)).filter((layer) => layer.type === 'vector');
  expect(path).toMatchObject({ height: 150 });
  await page.mouse.click(center.x + 100, center.y);
  await page.keyboard.press('Delete');
  await page.keyboard.press('Escape');
  const [edited] = await savedLayers(page);
  const points = (edited.paths as { points: object[] }[] | undefined)?.[0]?.points;
  expect(points).toHaveLength(2);
  expect(edited).toMatchObject({ width: 100, height: 150 });
});
