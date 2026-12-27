// End-to-end canvas editing: draw a frame and a rectangle, move and resize, then undo.
// The result is checked in the saved .dxh file, which holds exactly what the canvas shows.
import { expect, test } from '@playwright/test';
import { drag, savedLayers, startDesign } from './fixtures/designSession';

test('draws, moves, resizes and undoes layers on the canvas', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];

  await page.keyboard.press('f');
  await drag(page, at(-200, -150), at(200, 150));
  await page.keyboard.press('r');
  await drag(page, at(-100, -100), at(0, -50));
  let layers = await savedLayers(page);
  const frame = layers.find((layer) => layer.type === 'frame');
  expect(frame).toMatchObject({ width: 400, height: 300 });
  expect(layers.find((layer) => layer.type === 'rectangle')).toMatchObject({
    x: 100,
    y: 50,
    width: 100,
    height: 50,
  });

  await drag(page, at(-50, -75), at(-20, -45));
  await drag(page, at(30, -20), at(60, 0));
  layers = await savedLayers(page);
  expect(layers.find((layer) => layer.type === 'rectangle')).toMatchObject({
    x: 130,
    y: 80,
    width: 130,
    height: 70,
  });

  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+z');
  layers = await savedLayers(page);
  expect(layers.find((layer) => layer.type === 'rectangle')).toMatchObject({ x: 100, y: 50 });
});

test('zooms with the zoom menu and the keyboard', async ({ page }) => {
  await startDesign(page);
  const zoomButton = page.getByRole('button', { name: 'Zoom and view' });
  await expect(zoomButton).toHaveText('Zoom 100%');
  await page.keyboard.press('Equal');
  await expect(zoomButton).toHaveText('Zoom 200%');
  await zoomButton.click();
  await page
    .getByRole('menuitemcheckbox', { name: /Zoom to 100%/ })
    .or(page.getByRole('menuitem', { name: /Zoom to 100%/ }))
    .click();
  await expect(zoomButton).toHaveText('Zoom 100%');
});
