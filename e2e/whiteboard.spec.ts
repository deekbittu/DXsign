// End-to-end check of milestone 4A: a new board opens with its empty state and board
// tools, sticky notes are added (empty-state button, S tool, + buttons), typed in, signed
// with the name from Settings, recolored, duplicated with Alt+drag, saved as a board and
// undone.
import { expect, test, type Page } from '@playwright/test';
import { installTestFilePickers } from './fixtures/filePickers';
import { drag, savedDocument, waitUntilClickable } from './fixtures/designSession';

async function setAuthorName(page: Page, name: string) {
  await page.getByRole('button', { name: 'Open settings' }).click();
  await page.getByRole('tab', { name: 'Whiteboard' }).click();
  await page.getByRole('textbox', { name: 'Your name' }).fill(name);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

async function startBoard(page: Page) {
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

interface SavedSticky {
  readonly id: string;
  readonly x: number;
  readonly childIds: string[];
  readonly sticky?: { color: string; author?: string };
}

async function savedStickies(page: Page) {
  const saved = await savedDocument(page);
  const nodes = Object.values(saved.nodes) as unknown as SavedSticky[];
  const stickies = nodes.filter((node) => node.sticky !== undefined);
  const textOf = (sticky: SavedSticky) => saved.nodes[sticky.childIds[0] ?? '']?.characters;
  return { saved, stickies, textOf };
}

test('adds, types in, recolors and duplicates sticky notes on a new board', async ({ page }) => {
  const { box, center } = await startBoard(page);
  await expect(page.getByText('Your board is empty.')).toBeVisible();
  await expect(page.getByRole('radio', { name: 'Frame (F)' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Present' })).toHaveCount(0);

  await page.getByRole('button', { name: 'Add sticky note' }).click();
  await page.keyboard.type('First idea');
  await page.keyboard.press('Escape');
  await expect(page.getByText('Your board is empty.')).toHaveCount(0);
  await expect(page.getByText('Written by Pisa')).toBeVisible();

  await page.getByRole('option', { name: 'Green' }).click();
  await page.getByRole('button', { name: 'Add sticky note to the right' }).click();
  await page.keyboard.type('Second idea');
  await page.keyboard.press('Escape');

  const first = await savedStickies(page);
  const { saved } = first;
  let { stickies, textOf } = first;
  expect((saved as unknown as { type: string }).type).toBe('board');
  expect(stickies).toHaveLength(2);
  expect(stickies.map(textOf).sort()).toEqual(['First idea', 'Second idea']);
  expect(stickies.every((sticky) => sticky.sticky?.color === 'green')).toBe(true);
  expect(stickies[0]?.sticky?.author).toBe('Pisa');
  const names = stickies.map((sticky) => (sticky as unknown as { name: string }).name).sort();
  expect(names).toEqual(['First idea', 'Second idea']);

  await page.mouse.click(box.x + 40, box.y + box.height - 40);
  await page.keyboard.press('s');
  await page.mouse.click(center.x, center.y + 250);
  await page.keyboard.type('Third');
  await page.keyboard.press('Escape');
  await waitUntilClickable(page, { x: center.x, y: center.y + 250 });
  await page.keyboard.down('Alt');
  await drag(page, [center.x, center.y + 250], [center.x + 300, center.y + 250]);
  await page.keyboard.up('Alt');
  ({ stickies, textOf } = await savedStickies(page));
  expect(stickies.map(textOf).filter((text) => text === 'Third')).toHaveLength(2);

  await page.keyboard.press('Control+z');
  ({ stickies } = await savedStickies(page));
  expect(stickies).toHaveLength(3);
});

test('double-clicking a note edits its text, and emptying it keeps the note', async ({ page }) => {
  const { center } = await startBoard(page);
  await page.getByRole('button', { name: 'Add sticky note' }).click();
  await page.keyboard.type('Draft');
  await page.keyboard.press('Escape');
  await page.mouse.dblclick(center.x, center.y);
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Backspace');
  await page.keyboard.press('Escape');
  const { stickies, textOf } = await savedStickies(page);
  expect(stickies).toHaveLength(1);
  expect(stickies.map(textOf)).toEqual(['']);
});
