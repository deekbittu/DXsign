// End-to-end check of milestone 4C: a section drawn around a note takes it in and is
// renamed; a note dragged into the section joins it; stamps are put down and switched;
// marker and highlighter ink is drawn, with highlighter ink kept behind the notes.
import { expect, test } from '@playwright/test';
import { drag, savedDocument } from './fixtures/designSession';
import { startBoard } from './fixtures/boardSession';

interface SavedNode {
  readonly id: string;
  readonly name: string;
  readonly parentId: string;
  readonly childIds?: string[];
  readonly sticky?: unknown;
  readonly section?: { color: string };
  readonly stamp?: { kind: string; author?: string };
  readonly ink?: { brush: string };
}

async function savedNodes(page: Parameters<typeof savedDocument>[0]) {
  const saved = await savedDocument(page);
  return { saved, nodes: Object.values(saved.nodes) as unknown as SavedNode[] };
}

test('draws a section around notes, stamps them and marks them up with ink', async ({ page }) => {
  const { box, center } = await startBoard(page);
  const empty = { x: box.x + 40, y: box.y + box.height - 40 };
  await page.mouse.click(empty.x, empty.y);
  await page.keyboard.press('s');
  await page.mouse.click(center.x - 150, center.y);
  await page.keyboard.press('Escape');
  await page.mouse.click(empty.x, empty.y);
  await page.keyboard.press('s');
  await page.mouse.click(center.x + 300, center.y);
  await page.keyboard.press('Escape');

  await page.mouse.click(empty.x, empty.y);
  await page.keyboard.press('Shift+S');
  await drag(page, [center.x - 300, center.y - 200], [center.x + 100, center.y + 200]);
  const title = page.getByRole('textbox', { name: 'Title' });
  await title.fill('Went well');
  await title.press('Enter');

  let { nodes } = await savedNodes(page);
  const section = nodes.find((node) => node.section !== undefined);
  if (!section) throw new Error('No section was saved');
  expect(section.name).toBe('Went well');
  const notes = nodes.filter((node) => node.sticky !== undefined);
  expect(notes.filter((note) => note.parentId === section.id)).toHaveLength(1);

  // Dragging the second note into the section puts it in the section.
  await page.mouse.click(empty.x, empty.y);
  await drag(page, [center.x + 300, center.y + 60], [center.x - 50, center.y + 60]);
  ({ nodes } = await savedNodes(page));
  expect(nodes.filter((node) => node.sticky && node.parentId === section.id)).toHaveLength(2);

  await page.mouse.click(empty.x, empty.y);
  await page.keyboard.press('e');
  await page.getByRole('button', { name: /Stamp/ }).first().click();
  await page.getByRole('option', { name: 'Heart' }).click();
  await page.mouse.click(center.x + 250, center.y - 150);
  await page.mouse.click(center.x + 300, center.y - 150);
  await page.keyboard.press('m');
  await drag(page, [center.x + 200, center.y + 150], [center.x + 350, center.y + 180]);
  await page.keyboard.press('Shift+M');
  await drag(page, [center.x - 250, center.y + 100], [center.x + 50, center.y + 100]);

  ({ nodes } = await savedNodes(page));
  const stamps = nodes.filter((node) => node.stamp !== undefined);
  expect(stamps.map((stamp) => stamp.stamp)).toEqual([
    { kind: 'heart', author: 'Pisa' },
    { kind: 'heart', author: 'Pisa' },
  ]);
  const inks = nodes.filter((node) => node.ink !== undefined);
  expect(inks.map((ink) => ink.ink?.brush).sort()).toEqual(['highlighter', 'marker']);
  const highlight = inks.find((ink) => ink.ink?.brush === 'highlighter');
  const { saved } = await savedNodes(page);
  const parentId = highlight?.parentId ?? '';
  const page0 = saved.pages.find((each) => each.id === parentId);
  const inSection = nodes.find((node) => node.id === parentId);
  const siblings = page0 ? page0.childIds : (inSection?.childIds ?? []);
  expect(siblings[0]).toBe(highlight?.id);
});
