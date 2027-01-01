// End-to-end check of milestone 2A: in Prototype mode, dragging the dot on a layer to a
// frame makes a link, the Prototype panel lists it, undo and the remove button take it
// away, and deleting the target frame removes the link with a note.
import { expect, test, type Page } from '@playwright/test';
import { drag, savedLayers, startDesign } from './fixtures/designSession';

async function drawTwoScreens(page: Page, at: (x: number, y: number) => [number, number]) {
  await page.keyboard.press('f');
  await drag(page, at(-350, -150), at(-50, 150));
  await page.keyboard.press('f');
  await drag(page, at(50, -150), at(350, 150));
  await page.keyboard.press('r');
  await drag(page, at(-300, -100), at(-200, -50));
}

const linksOf = async (page: Page) =>
  (await savedLayers(page)).find((layer) => layer.type === 'rectangle')?.reactions;

test('links a button to a frame in Prototype mode', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await drawTwoScreens(page, at);
  const prototypeMode = page.getByRole('radio', { name: 'Prototype' });

  await page.keyboard.press('Shift+E');
  await expect(prototypeMode).toBeChecked();
  await expect(page.getByText('Rectangle has no links yet.')).toBeVisible();
  await drag(page, at(-200, -75), at(200, 0));
  await expect(page.getByText('On click: Navigate to Frame')).toBeVisible();
  expect(await linksOf(page)).toMatchObject([
    { trigger: { type: 'click' }, action: { type: 'navigate' }, transition: { type: 'instant' } },
  ]);

  await page.keyboard.press('Control+z');
  await expect(page.getByText('Rectangle has no links yet.')).toBeVisible();
  await page.keyboard.press('Control+Shift+z');
  await page.getByRole('button', { name: 'Remove link: On click: Navigate to Frame' }).click();
  expect(await linksOf(page)).toBeUndefined();

  await page.getByRole('radio', { name: 'Design' }).click();
  await expect(page.getByText('Position and size')).toBeVisible();
});

test('removes links to a deleted frame and says so', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await drawTwoScreens(page, at);
  await page.keyboard.press('Shift+E');
  await drag(page, at(-200, -75), at(200, 0));
  await expect(page.getByText('On click: Navigate to Frame')).toBeVisible();

  await page.mouse.click(...at(200, 100));
  await page.keyboard.press('Delete');
  await expect(
    page.getByText('The link to the deleted layers was removed too. Undo brings it back.'),
  ).toBeVisible();
  expect(await linksOf(page)).toBeUndefined();
  await page.keyboard.press('Control+z');
  expect(await linksOf(page)).toHaveLength(1);
});
