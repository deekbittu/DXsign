// End-to-end check of milestone 4E: the empty board's Use a template button adds the Retro
// template, and a note copied from the board pastes into a design as a plain frame with
// its text.
import { expect, test } from '@playwright/test';
import { clickEmptyCanvas, savedDocument } from './fixtures/designSession';
import { startBoard } from './fixtures/boardSession';

interface SavedNode {
  readonly name: string;
  readonly type: string;
  readonly characters?: string;
  readonly sticky?: unknown;
  readonly section?: unknown;
}

test.use({ permissions: ['clipboard-read', 'clipboard-write'] });

test('adds a template and pastes a board note into a design', async ({ page }) => {
  const { box, center } = await startBoard(page);
  await page.getByRole('button', { name: 'Use a template' }).click();
  await page.getByRole('button', { name: 'Insert Retro' }).click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  let saved = await savedDocument(page);
  let nodes = Object.values(saved.nodes) as unknown as SavedNode[];
  expect(nodes.filter((node) => node.section).map((node) => node.name)).toEqual([
    'Went well',
    'To improve',
    'Action items',
  ]);

  // The middle section's starter note sits near the top left of that section.
  await page.mouse.click(box.x + 40, box.y + box.height - 40);
  await page.mouse.click(center.x - 140, center.y - 200);
  await page.keyboard.press('Control+c');
  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'New design' }).click();
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill('Canvas');
  await nameField.press('Enter');
  await clickEmptyCanvas(page);
  await page.keyboard.press('Control+v');
  // Pasting reads the clipboard first, so wait for the layer before saving.
  await expect(page.getByRole('row', { name: 'What slowed us down?' })).toBeVisible();
  saved = await savedDocument(page);
  nodes = Object.values(saved.nodes) as unknown as SavedNode[];
  expect((saved as unknown as { type: string }).type).toBe('design');
  expect(nodes.some((node) => node.sticky !== undefined)).toBe(false);
  expect(nodes.find((node) => node.type === 'text')?.characters).toBe('What slowed us down?');
});
