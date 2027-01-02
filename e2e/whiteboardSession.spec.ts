// End-to-end check of milestone 4D: a table is added and typed in, gets another row, and
// opens a cell by double-click; voting adds votes to notes and shows the results; the
// timer starts, shows the time left and resets.
import { expect, test } from '@playwright/test';
import { savedDocument } from './fixtures/designSession';
import { startBoard } from './fixtures/boardSession';

interface SavedNode {
  readonly id: string;
  readonly name: string;
  readonly characters?: string;
  readonly childIds?: string[];
  readonly boardTable?: { rows: number; columns: number };
  readonly votes?: string[];
}

test('adds a table, votes on notes and runs the timer', async ({ page }) => {
  const { box, center } = await startBoard(page);
  const empty = { x: box.x + 40, y: box.y + box.height - 40 };
  await page.mouse.click(empty.x, empty.y);
  await page.getByRole('radio', { name: 'Table' }).click();
  await page.mouse.click(center.x - 300, center.y - 200);
  await page.keyboard.type('Owner');
  await page.keyboard.press('Escape');
  const rows = page.getByRole('textbox', { name: 'Rows' });
  await rows.fill('4');
  await rows.press('Enter');
  // Double-clicking the middle cell opens it for typing.
  await page.mouse.dblclick(center.x - 300 + 240, center.y - 200 + 72);
  await page.keyboard.type('Pisa');
  await page.keyboard.press('Escape');

  let saved = await savedDocument(page);
  const nodes = () => Object.values(saved.nodes) as unknown as SavedNode[];
  const table = nodes().find((node) => node.boardTable !== undefined);
  if (!table) throw new Error('No table was saved');
  expect(table.boardTable).toEqual({ rows: 4, columns: 3 });
  const typed = nodes()
    .map((node) => node.characters)
    .filter((characters) => characters);
  expect(typed.sort()).toEqual(['Owner', 'Pisa']);

  await page.mouse.click(empty.x, empty.y);
  await page.keyboard.press('s');
  await page.mouse.click(center.x + 250, center.y + 100);
  await page.keyboard.type('Ship it');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Open voting' }).click();
  await page.getByRole('button', { name: 'Start voting' }).click();
  await page.keyboard.press('Escape');
  await page.mouse.click(center.x + 250, center.y + 100);
  await page.mouse.click(center.x + 250, center.y + 100);
  await page.keyboard.down('Shift');
  await page.mouse.click(center.x + 250, center.y + 100);
  await page.keyboard.up('Shift');
  await page.getByRole('button', { name: 'Open voting' }).click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByText('Ship it')).toBeVisible();
  await expect(dialog.getByText('1 vote', { exact: true })).toBeVisible();
  await dialog.getByRole('button', { name: 'End voting' }).click();
  await page.keyboard.press('Escape');
  saved = await savedDocument(page);
  expect(nodes().find((node) => node.name === 'Ship it')?.votes).toEqual(['Pisa']);

  await page.getByRole('button', { name: 'Open timer' }).click();
  await page.getByRole('button', { name: 'Start timer' }).click();
  await expect(page.getByText(/^Time left: [45]:\d\d$/)).toBeVisible();
  await page.getByRole('button', { name: 'Reset timer' }).click();
  await expect(page.getByText('Time left: 5:00')).toBeVisible();
});
