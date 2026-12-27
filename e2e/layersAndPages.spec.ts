// End-to-end check of milestone 1C: groups, the layer tree (select, rename, hide,
// reorder), pages, copy/paste/duplicate, the Edit menu and the shortcuts dialog.
import { expect, test } from '@playwright/test';
import {
  clickEmptyCanvas,
  drag,
  savedDocument,
  savedLayers,
  startDesign,
} from './fixtures/designSession';

test('groups and ungroups layers, and the layer tree follows', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('r');
  await drag(page, [center.x - 200, center.y - 50], [center.x - 100, center.y + 50]);
  await page.keyboard.press('r');
  await drag(page, [center.x + 100, center.y - 50], [center.x + 200, center.y + 50]);
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Control+g');
  const tree = page.getByRole('treegrid', { name: 'Layers' });
  await expect(tree.getByRole('row', { name: 'Group' })).toBeVisible();
  let layers = await savedLayers(page);
  const group = layers.find((layer) => layer.type === 'group');
  expect(group).toMatchObject({ width: 400, height: 100 });
  expect(layers.filter((layer) => layer.parentId === group?.id)).toHaveLength(2);
  await page.keyboard.press('Control+Shift+g');
  layers = await savedLayers(page);
  expect(layers.map((layer) => layer.type)).toEqual(['rectangle', 'rectangle']);
});

test('renames, hides and reorders layers from the layer tree', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('r');
  await drag(page, [center.x - 200, center.y - 50], [center.x - 100, center.y + 50]);
  await page.keyboard.press('o');
  await drag(page, [center.x + 100, center.y - 50], [center.x + 200, center.y + 50]);
  const tree = page.getByRole('treegrid', { name: 'Layers' });
  await tree.getByRole('row', { name: 'Rectangle' }).dblclick();
  const nameField = page.getByRole('textbox', { name: 'Layer name' });
  await nameField.fill('Card');
  await nameField.press('Enter');
  await tree.getByRole('row', { name: 'Ellipse' }).hover();
  await page.getByRole('button', { name: 'Hide Ellipse' }).click();
  await tree.getByRole('row', { name: 'Card' }).click();
  await page.keyboard.press('Control+Shift+BracketRight');
  const saved = await savedDocument(page);
  const names = saved.pages[0]?.childIds.map((id) => saved.nodes[id]?.name);
  expect(names).toEqual(['Ellipse', 'Card']);
  expect(Object.values(saved.nodes).find((layer) => layer?.name === 'Ellipse')).toMatchObject({
    visible: false,
  });
});

test('adds, renames, switches and deletes pages', async ({ page }) => {
  const center = await startDesign(page);
  await page.keyboard.press('r');
  await drag(page, [center.x - 50, center.y - 50], [center.x + 50, center.y + 50]);
  await page.getByRole('button', { name: 'Add page' }).click();
  await expect(page.getByText('This page has no layers yet.')).toBeVisible();
  await page.getByRole('button', { name: 'Actions for Page 2' }).click();
  await page.getByRole('menuitem', { name: 'Rename' }).click();
  await page.getByRole('textbox', { name: 'Page name' }).fill('Icons');
  await page.getByRole('button', { name: 'Rename' }).click();
  let saved = await savedDocument(page);
  expect(saved.pages.map((entry) => entry.name)).toEqual(['Page 1', 'Icons']);
  await page.getByRole('row', { name: /Page 1/ }).click();
  await expect(page.getByRole('treegrid', { name: 'Layers' })).toBeVisible();
  await page.getByRole('button', { name: 'Actions for Icons' }).click();
  await page.getByRole('menuitem', { name: 'Delete page' }).click();
  saved = await savedDocument(page);
  expect(saved.pages.map((entry) => entry.name)).toEqual(['Page 1']);
});

test('duplicates, copies and pastes, and undoes from the Edit menu', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  const center = await startDesign(page);
  await page.keyboard.press('r');
  await drag(page, [center.x - 50, center.y - 50], [center.x + 50, center.y + 50]);
  await page.keyboard.press('Control+d');
  await page.keyboard.press('Control+c');
  await page.keyboard.press('Control+v');
  await expect(page.getByRole('treegrid', { name: 'Layers' }).getByRole('row')).toHaveCount(3);
  let layers = await savedLayers(page);
  expect(layers.map((layer) => [layer.x, layer.y])).toEqual([
    [-50, -50],
    [-40, -40],
    [-40, -40],
  ]);
  await clickEmptyCanvas(page);
  await page.getByRole('button', { name: 'Edit' }).click();
  await page.getByRole('menuitem', { name: 'Undo paste' }).click();
  layers = await savedLayers(page);
  expect(layers).toHaveLength(2);
});

test('opens the keyboard shortcuts dialog', async ({ page }) => {
  await startDesign(page);
  await page.keyboard.press('Control+Slash');
  const dialog = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
  await expect(dialog.getByText('Group selection')).toBeVisible();
  await dialog.getByRole('button', { name: 'Close' }).click();
  await expect(dialog).toBeHidden();
});
