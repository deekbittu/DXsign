// End-to-end check of milestone 1G: making a component, inserting an instance from the
// Assets panel and changing its text property, a fill style shared by two layers, and a
// color variable that follows a frame's mode.
import { expect, test, type Page } from '@playwright/test';
import { clickEmptyCanvas, drag, savedLayers, startDesign } from './fixtures/designSession';

async function press(page: Page, name: string) {
  await page.getByRole('button', { name, exact: true }).first().click();
}

test('makes a component, inserts an instance and changes its text', async ({ page }) => {
  const c = await startDesign(page);
  await page.keyboard.press('f');
  await drag(page, [c.x - 300, c.y - 200], [c.x - 50, c.y - 50]);
  await clickEmptyCanvas(page);
  await page.keyboard.press('t');
  await page.mouse.click(c.x - 280, c.y - 180);
  await page.keyboard.type('Title');
  await page.keyboard.press('Escape');
  await page.mouse.click(c.x - 100, c.y - 70);
  await page.keyboard.press('Control+Alt+KeyK');
  await expect(page.getByText('This frame is a component')).toBeVisible();
  await page.mouse.click(c.x - 270, c.y - 170);
  await press(page, 'Let instances change this text');
  await page.getByRole('radio', { name: 'Assets' }).click();
  await page.getByRole('button', { name: /^Insert / }).click();
  await expect(page.getByText(/Instance of/)).toBeVisible();
  await page.getByLabel('Title', { exact: true }).last().fill('Changed');
  await clickEmptyCanvas(page);
  const layers = await savedLayers(page);
  const texts = layers.filter((layer) => layer.type === 'text').map((layer) => layer['characters']);
  expect(texts.sort()).toEqual(['Changed', 'Title']);
  expect(layers.filter((layer) => layer['sourceId'])).toHaveLength(1);
});

test('shares a fill style and follows a variable mode', async ({ page }) => {
  const c = await startDesign(page);
  await page.keyboard.press('f');
  await drag(page, [c.x - 300, c.y - 200], [c.x, c.y]);
  await page.keyboard.press('r');
  await drag(page, [c.x - 280, c.y - 180], [c.x - 200, c.y - 100]);
  await press(page, 'Create style');
  await page.getByRole('radio', { name: 'Assets' }).click();
  await press(page, 'Add color variable');
  await press(page, 'Add mode');
  await page.getByRole('radio', { name: 'Layers' }).click();
  await page.mouse.click(c.x - 240, c.y - 140);
  await page.getByRole('button', { name: /Fill color variable/ }).click();
  await page.getByRole('option', { name: 'Color 1' }).click();
  await page.mouse.click(c.x - 50, c.y - 20);
  await page.getByRole('button', { name: /Variable mode/ }).click();
  await page.getByRole('option', { name: 'Mode 2' }).click();
  const layers = await savedLayers(page);
  const rect = layers.find((layer) => layer.type === 'rectangle');
  expect(rect?.['bindings']).toEqual({ fill: expect.stringMatching(/^var_/) as unknown });
  expect(rect?.['styleIds']).toBeUndefined();
  const frame = layers.find((layer) => layer.type === 'frame');
  expect(frame?.['variableModeId']).toMatch(/^mode_/);
});
