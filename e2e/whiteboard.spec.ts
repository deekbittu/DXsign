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

interface SavedNode {
  readonly id: string;
  readonly type: string;
  readonly x: number;
  readonly y: number;
  readonly childIds?: string[];
  readonly boardShape?: { shape: string };
  readonly connector?: { start: unknown; end: unknown; route: string; label: string };
}

test('draws shapes with text and connects them; the connector follows a moved shape', async ({
  page,
}) => {
  const { box, center } = await startBoard(page);
  await page.mouse.click(box.x + 40, box.y + box.height - 40);
  await page.keyboard.press('r');
  await drag(page, [center.x - 300, center.y - 60], [center.x - 180, center.y + 60]);
  await page.keyboard.type('Start');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: /Outline/ }).click();
  await page.getByRole('option', { name: 'Diamond' }).click();
  // The outline picked last is used for the next shape too.
  await page.mouse.click(box.x + 40, box.y + box.height - 40);
  await page.keyboard.press('r');
  await page.mouse.click(center.x + 200, center.y);
  await page.keyboard.type('Finish');
  await page.keyboard.press('Escape');

  await page.mouse.click(box.x + 40, box.y + box.height - 40);
  await page.keyboard.press('c');
  await drag(page, [center.x - 240, center.y], [center.x + 200, center.y + 10]);
  await page.getByRole('textbox', { name: 'Label' }).fill('next');
  await page.keyboard.press('Enter');

  const saved = await savedDocument(page);
  const nodes = Object.values(saved.nodes) as unknown as SavedNode[];
  const shapes = nodes.filter((node) => node.boardShape !== undefined);
  expect(shapes.map((shape) => shape.boardShape?.shape).sort()).toEqual(['diamond', 'diamond']);
  const connector = nodes.find((node) => node.connector !== undefined);
  if (!connector) throw new Error('No connector was saved');
  expect(connector.connector).toMatchObject({ route: 'elbow', label: 'next' });
  expect(connector.connector?.start).toHaveProperty('nodeId');
  expect(connector.connector?.end).toHaveProperty('nodeId');
  const finish = shapes.find((shape) => shape.x > 0);
  const before = connector.y;

  await page.mouse.click(box.x + 40, box.y + box.height - 40);
  await drag(page, [center.x + 200, center.y], [center.x + 200, center.y + 200]);
  const after = await savedDocument(page);
  const movedConnector = after.nodes[connector.id] as unknown as SavedNode;
  expect(finish).toBeDefined();
  expect(movedConnector.y + (after.nodes[connector.id]?.height ?? 0)).toBeGreaterThan(before + 150);
});
