// End-to-end check of milestone 2C: the Present button plays the prototype in the same
// tab; a click on a linked layer changes the screen, Backspace goes back, arrow keys step
// between frames, R restarts and Escape leaves. An empty page says how to add a frame.
import { expect, test, type Page } from '@playwright/test';
import { drag, savedLayers, startDesign } from './fixtures/designSession';

async function linkedScreens(page: Page, at: (x: number, y: number) => [number, number]) {
  await page.keyboard.press('f');
  await drag(page, at(-350, -150), at(-50, 150));
  await page.keyboard.press('f');
  await drag(page, at(50, -150), at(350, 150));
  await page.keyboard.press('r');
  await drag(page, at(-300, -100), at(-200, -50));
  await page.keyboard.press('Shift+E');
  await drag(page, at(-200, -75), at(200, 0));
  await expect(page.getByText('On click: Navigate to Frame')).toBeVisible();
  await page.keyboard.press('Shift+E');
  const frames = (await savedLayers(page)).filter((layer) => layer.type === 'frame');
  return frames.map((frame) => frame.id);
}

test('plays the prototype and moves between screens', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  const [first, second] = await linkedScreens(page, at);
  await page.mouse.click(...at(0, 250));

  await page.getByRole('button', { name: 'Present prototype' }).click();
  const canvas = page.getByTestId('presentation-canvas');
  await expect(canvas).toHaveAttribute('data-screen', first ?? '');
  const box = await canvas.boundingBox();
  const middle = {
    x: (box?.x ?? 0) + (box?.width ?? 0) / 2,
    y: (box?.y ?? 0) + (box?.height ?? 0) / 2,
  };

  await page.mouse.click(middle.x + 120, middle.y + 120);
  await expect(canvas).toHaveAttribute('data-screen', first ?? '');
  await page.mouse.click(middle.x - 50, middle.y - 75);
  await expect(canvas).toHaveAttribute('data-screen', second ?? '');
  await page.keyboard.press('Backspace');
  await expect(canvas).toHaveAttribute('data-screen', first ?? '');
  await page.keyboard.press('ArrowRight');
  await expect(canvas).toHaveAttribute('data-screen', second ?? '');
  await page.keyboard.press('r');
  await expect(canvas).toHaveAttribute('data-screen', first ?? '');

  await page.keyboard.press('Escape');
  await expect(canvas).toBeHidden();
  expect(await savedLayers(page)).toHaveLength(3);
});

test('says how to add a frame when the page has none', async ({ page }) => {
  await startDesign(page);
  await page.getByRole('button', { name: 'Present prototype' }).click();
  await expect(
    page.getByText('Add a frame to this page to present it. Press F and drag on the canvas.'),
  ).toBeVisible();
  await expect(page.getByTestId('presentation-canvas')).toHaveCount(0);
});
