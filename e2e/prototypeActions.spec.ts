// End-to-end check of milestone 2B: a link's trigger and action can be changed in the
// Prototype panel (delay, key, overlay with its settings, web address with checking), and
// the + button adds a Back link.
import { expect, test, type Page } from '@playwright/test';
import { drag, savedDocument, savedLayers, startDesign } from './fixtures/designSession';

async function choose(page: Page, picker: string, option: string) {
  await page
    .getByRole('button', { name: new RegExp(picker) })
    .first()
    .click();
  await page.getByRole('option', { name: option, exact: true }).click();
  await expect(page.getByRole('listbox')).toHaveCount(0);
}

async function linkedDesign(page: Page) {
  const center = await startDesign(page);
  const at = (x: number, y: number): [number, number] => [center.x + x, center.y + y];
  await page.keyboard.press('f');
  await drag(page, at(-350, -150), at(-50, 150));
  await page.keyboard.press('f');
  await drag(page, at(50, -150), at(350, 150));
  await page.keyboard.press('r');
  await drag(page, at(-300, -100), at(-200, -50));
  await page.keyboard.press('Shift+E');
  await drag(page, at(-200, -75), at(200, 0));
  await expect(page.getByText('On click: Navigate to Frame')).toBeVisible();
}

const linkOf = async (page: Page) =>
  (await savedLayers(page)).find((layer) => layer.type === 'rectangle')?.reactions;

test('changes when a link runs and what it does', async ({ page }) => {
  await linkedDesign(page);
  await choose(page, 'When', 'After delay');
  await expect(page.getByText('After delay: Navigate to Frame')).toBeVisible();
  const delay = page.getByRole('textbox', { name: 'Delay (ms)' });
  await delay.fill('1500');
  await delay.press('Enter');
  await choose(page, 'When', 'On key press');
  const key = page.getByRole('textbox', { name: 'Key' });
  await key.click();
  await key.press('ArrowLeft');
  await expect(page.getByText('On key press: Navigate to Frame')).toBeVisible();

  await choose(page, 'Then', 'Open overlay');
  await expect(page.getByRole('heading', { name: 'Overlay' })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Dim the background' }).click();
  await choose(page, 'Position', 'Bottom');
  expect(await linkOf(page)).toMatchObject([
    { trigger: { type: 'key', key: 'ArrowLeft' }, action: { type: 'open-overlay' } },
  ]);
  const frames = Object.values((await savedDocument(page)).nodes).filter(
    (node) => node?.type === 'frame' && node.overlay,
  );
  expect(frames).toMatchObject([{ overlay: { position: 'bottom', background: null } }]);
});

test('checks web addresses and adds a Back link', async ({ page }) => {
  await linkedDesign(page);
  await choose(page, 'Then', 'Open link');
  const url = page.getByRole('textbox', { name: 'Web address' });
  await url.fill('example.com');
  await url.press('Tab');
  await expect(page.getByText('Enter a web address that starts with https://')).toBeVisible();
  await url.fill('https://example.com');
  await url.press('Tab');
  await expect(page.getByText('On click: Open link https://example.com')).toBeVisible();

  await page.getByRole('button', { name: 'Add link' }).click();
  await expect(page.getByText('On click: Back')).toBeVisible();
  expect(await linkOf(page)).toMatchObject([
    { action: { type: 'open-url', url: 'https://example.com' } },
    { action: { type: 'back' } },
  ]);
});
