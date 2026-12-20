// End-to-end canvas editing: draw a frame and a rectangle, move and resize, then undo.
// The result is checked in the saved .dxh file, which holds exactly what the canvas shows.
import { expect, test, type Page } from '@playwright/test';
import { installTestFilePickers, readTestFile } from './fixtures/filePickers';

interface SavedLayer {
  readonly type: string;
  readonly parentId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * Toasts appear with a page view transition, and the browser ignores clicks until it ends
 * (a frame or two, slower in headless test browsers). Waits until the canvas gets clicks.
 */
async function waitUntilClickable(page: Page, point: { x: number; y: number }) {
  await expect
    .poll(() => page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, point))
    .toBe('CANVAS');
}

async function startDesign(page: Page) {
  await installTestFilePickers(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Create new design' }).click();
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill('Canvas');
  await nameField.press('Enter');
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('The canvas has no size');
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await waitUntilClickable(page, center);
  // Clicking empty canvas moves keyboard focus out of the name field, so shortcuts work.
  await page.mouse.click(box.x + box.width - 20, box.y + box.height - 20);
  return center;
}

async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 8 });
  await page.mouse.up();
}

async function savedLayers(page: Page): Promise<SavedLayer[]> {
  await page.keyboard.press('Control+s');
  await expect(page.getByText('All changes saved')).toBeVisible();
  const box = await page.getByRole('img', { name: 'Design canvas' }).boundingBox();
  if (box) await waitUntilClickable(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  const saved = JSON.parse(await readTestFile(page, 'Canvas.dxh')) as {
    nodes: Record<string, SavedLayer>;
  };
  return Object.values(saved.nodes);
}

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
