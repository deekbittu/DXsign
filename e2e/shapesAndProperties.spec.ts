// End-to-end check of milestone 1B: the new shape tools, frame size presets, and the
// properties panel (gradient fill, stroke, shadow, opacity and blend mode), with undo.
import { expect, test } from '@playwright/test';
import { clickEmptyCanvas, drag, savedLayers, startDesign } from './fixtures/designSession';

test('draws ellipses, polygons, stars, lines and arrows', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await page.keyboard.press('o');
  await drag(page, at(-300, -150), at(-200, -50));
  await page.getByRole('radio', { name: 'Polygon' }).click();
  await drag(page, at(-150, -150), at(-50, -50));
  await page.getByRole('radio', { name: 'Star' }).click();
  await drag(page, at(0, -150), at(100, -50));
  await page.keyboard.press('l');
  await drag(page, at(-300, 50), at(-100, 50));
  await page.keyboard.press('Shift+L');
  await drag(page, at(0, 50), at(0, 150));
  const layers = await savedLayers(page);
  expect(layers.map((layer) => layer.type).sort()).toEqual(
    ['ellipse', 'line', 'line', 'polygon', 'star'].sort(),
  );
  const arrow = layers.find((layer) => layer.endCap === 'arrow');
  expect(arrow).toMatchObject({ width: 100, height: 0, rotation: 90 });
  expect(layers.find((layer) => layer.type === 'star')).toMatchObject({ pointCount: 5 });
});

test('adds a frame from a size preset', async ({ page }) => {
  await startDesign(page);
  await page.keyboard.press('f');
  await page.getByRole('button', { name: 'Phone 390 × 844' }).click();
  const layers = await savedLayers(page);
  expect(layers).toEqual([
    expect.objectContaining({ type: 'frame', name: 'Phone 390 × 844', width: 390, height: 844 }),
  ]);
});

test('changes fills, strokes, effects, opacity and blend mode, then undoes', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('r');
  await drag(page, [center.x - 100, center.y - 50], [center.x + 100, center.y + 50]);
  await page.getByRole('button', { name: /Fill type/ }).click();
  await page.getByRole('option', { name: 'Linear gradient' }).click();
  await page.getByRole('button', { name: 'Add stroke' }).click();
  await page.getByRole('button', { name: 'Add effect' }).click();
  await page.getByLabel('Opacity').first().fill('50%');
  await page.keyboard.press('Enter');
  await page.getByRole('button', { name: /Blend mode/ }).click();
  await page.getByRole('option', { name: 'Multiply' }).click();
  await clickEmptyCanvas(page);
  await page.mouse.click(center.x, center.y);
  let [rectangle] = await savedLayers(page);
  expect(rectangle).toMatchObject({
    opacity: 0.5,
    blendMode: 'multiply',
    fills: [expect.objectContaining({ type: 'linear' })],
    strokes: [expect.objectContaining({ weight: 1, align: 'inside' })],
    effects: [expect.objectContaining({ type: 'drop-shadow' })],
  });
  await page.keyboard.press('Control+z');
  [rectangle] = await savedLayers(page);
  expect(rectangle).toMatchObject({ blendMode: 'normal', opacity: 0.5 });
});
