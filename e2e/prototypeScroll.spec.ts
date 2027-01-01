// End-to-end check of milestone 2F: a frame set to scroll vertically scrolls with the wheel
// in the presentation and stops at its content's end; start flows can be added, renamed
// and switched with N while presenting.
import { expect, test, type Page } from '@playwright/test';
import { drag, savedLayers, startDesign } from './fixtures/designSession';

async function presentationCenter(page: Page) {
  const box = await page.getByTestId('presentation-canvas').boundingBox();
  return { x: (box?.x ?? 0) + (box?.width ?? 0) / 2, y: (box?.y ?? 0) + (box?.height ?? 0) / 2 };
}

test('scrolls a frame whose content goes past its bottom edge', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await page.keyboard.press('f');
  await drag(page, at(-150, -150), at(150, 150));
  await page.keyboard.press('r');
  await drag(page, at(-100, 50), at(100, 250));
  await page.keyboard.press('r');
  await drag(page, at(-140, -140), at(140, -110));
  await page.keyboard.press('Shift+E');
  await page.getByRole('checkbox', { name: 'Stay in place when the frame scrolls' }).click();
  const header = (await savedLayers(page)).filter((layer) => layer.type === 'rectangle')[1];
  expect(header).toMatchObject({ scrollBehavior: 'fixed' });
  await page.mouse.click(...at(-145, -60));
  await expect(page.getByRole('heading', { name: 'Scrolling' })).toBeVisible();
  await page.getByRole('button', { name: /Scroll direction/ }).click();
  await page.getByRole('option', { name: 'Vertical', exact: true }).click();
  const frame = (await savedLayers(page)).find((layer) => layer.type === 'frame');
  expect(frame).toMatchObject({ scrolling: 'vertical' });
  await page.mouse.click(...at(0, 300));

  await page.getByRole('button', { name: 'Present prototype' }).click();
  const canvas = page.getByTestId('presentation-canvas');
  await expect(canvas).toHaveAttribute('data-scroll', '0,0');
  const middle = await presentationCenter(page);
  await page.mouse.move(middle.x, middle.y);
  await page.mouse.wheel(0, 40);
  await expect(canvas).toHaveAttribute('data-scroll', '0,40');
  await page.mouse.wheel(0, 1000);
  await expect(canvas).toHaveAttribute('data-scroll', '0,100');
  await page.keyboard.press('r');
  await expect(canvas).toHaveAttribute('data-scroll', '0,0');
});

test('adds, renames and switches start flows', async ({ page }) => {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await page.keyboard.press('f');
  await drag(page, at(-350, -150), at(-50, 150));
  await page.keyboard.press('f');
  await drag(page, at(50, -150), at(350, 150));
  await page.keyboard.press('Shift+E');
  await expect(page.getByText('No start flows yet.')).toBeVisible();
  const add = page.getByRole('button', { name: 'Add start flow for the selected frame' });
  await add.click();
  const name = page.getByRole('textbox', { name: 'Flow name' });
  await expect(name).toHaveValue('Flow 1');
  await name.fill('Checkout');
  await name.press('Enter');
  await page.mouse.click(...at(-340, -140));
  await add.click();
  await expect(page.getByRole('textbox', { name: 'Flow name' })).toHaveCount(2);
  const frames = (await savedLayers(page)).filter((layer) => layer.type === 'frame');
  await page.mouse.click(...at(0, 250));

  await page.getByRole('button', { name: 'Present prototype' }).click();
  const canvas = page.getByTestId('presentation-canvas');
  await expect(canvas).toHaveAttribute('data-screen', frames[1]?.id ?? '');
  await expect(page.getByRole('button', { name: 'Checkout Flow' })).toBeVisible();
  await page.keyboard.press('n');
  await expect(canvas).toHaveAttribute('data-screen', frames[0]?.id ?? '');
  await page.keyboard.press('Shift+N');
  await expect(canvas).toHaveAttribute('data-screen', frames[1]?.id ?? '');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Remove Checkout' }).click();
  await expect(page.getByRole('textbox', { name: 'Flow name' })).toHaveCount(1);
});
