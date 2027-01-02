// Shared steps for board tests: set the author name in Settings, then start a new board
// and wait until its canvas takes input.
import { expect, type Page } from '@playwright/test';
import { installTestFilePickers } from './filePickers';

async function setAuthorName(page: Page, name: string) {
  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByRole('tab', { name: 'Whiteboard' }).click();
  await page.getByRole('textbox', { name: 'Your name' }).fill(name);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

export async function startBoard(page: Page) {
  await installTestFilePickers(page);
  await page.goto('/');
  await setAuthorName(page, 'Pisa');
  await page.getByRole('button', { name: 'Create new board' }).click();
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill('Canvas');
  await nameField.press('Enter');
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('The canvas has no size');
  return { box, center: { x: box.x + box.width / 2, y: box.y + box.height / 2 } };
}
