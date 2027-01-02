// The whiteboard part of a soak round: close the design, open the soak board (made in the
// first round), add a sticky note, a shape and a connector between them, vote on the note,
// start and reset the timer, insert a template every few rounds, delete everything, save,
// then reopen the design. Locators follow the same rules as soakCycle.ts: attributes and
// text, one element each.
import { expect, type Page } from '@playwright/test';

const BOARD_FILE = 'Soak board.dxh';
const DESIGN_FILE = 'Soak.dxh';
const GAP = 150;
const SHAPE_SIZE = 100;
const DRAG_STEPS = 6;
/** A template adds dozens of layers, so it runs every few rounds to keep rounds short. */
const TEMPLATE_EVERY = 5;

const button = (page: Page, text: string) =>
  page.locator(`button[aria-label="${text}"], button:has-text("${text}")`).first();

async function closeDocument(page: Page): Promise<void> {
  await button(page, 'File').click();
  await page.locator('[role="menuitem"]:has-text("Close design")').first().click();
}

async function openBoard(page: Page): Promise<void> {
  const recent = page.locator(`button:has-text("${BOARD_FILE}")`).first();
  if (await recent.isVisible()) await recent.click();
  else {
    await page.evaluate((name) => {
      window.nextPickedFileName = name;
    }, BOARD_FILE);
    await button(page, 'Create new board').click();
  }
  const canvas = page.locator('[aria-label="Design canvas"]').first();
  await expect(canvas).toHaveAttribute('data-input', 'on');
}

async function canvasCenter(page: Page): Promise<{ x: number; y: number }> {
  const box = await page.locator('[aria-label="Design canvas"]').first().boundingBox();
  if (!box) throw new Error('The canvas has no size');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Adds a note and a shape, joins them with a connector and votes on the note. */
async function addElements(page: Page, round: number): Promise<void> {
  const center = await canvasCenter(page);
  const note = { x: center.x - GAP, y: center.y };
  const shape = { x: center.x + GAP, y: center.y };
  await page.keyboard.press('s');
  await page.mouse.click(note.x, note.y);
  await page.keyboard.type(`Idea ${String(round)}`);
  await page.keyboard.press('Escape');
  await page.keyboard.press('r');
  await page.mouse.move(shape.x, shape.y);
  await page.mouse.down();
  await page.mouse.move(shape.x + SHAPE_SIZE, shape.y + SHAPE_SIZE, { steps: DRAG_STEPS });
  await page.mouse.up();
  await page.keyboard.press('Escape');
  await page.keyboard.press('c');
  await page.mouse.move(note.x, note.y);
  await page.mouse.down();
  await page.mouse.move(shape.x + SHAPE_SIZE / 2, shape.y + SHAPE_SIZE / 2, { steps: DRAG_STEPS });
  await page.mouse.up();
  await page.keyboard.press('Escape');
  await button(page, 'Open voting').click();
  await button(page, 'Start voting').click();
  await page.keyboard.press('Escape');
  await page.mouse.click(note.x, note.y);
  await button(page, 'Open voting').click();
  await button(page, 'End voting').click();
  await page.keyboard.press('Escape');
}

async function runTimer(page: Page): Promise<void> {
  await button(page, 'Open timer').click();
  await button(page, 'Start timer').click();
  await button(page, 'Reset timer').click();
  await page.keyboard.press('Escape');
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
}

async function insertTemplate(page: Page): Promise<void> {
  await button(page, 'File').click();
  await page.locator('[role="menuitem"]:has-text("Insert template")').first().click();
  await button(page, 'Insert Flowchart').click();
  await expect(page.locator('[role="dialog"]')).toHaveCount(0);
}

export async function runBoardSteps(page: Page, round: number): Promise<void> {
  await closeDocument(page);
  await openBoard(page);
  await addElements(page, round);
  await runTimer(page);
  if (round % TEMPLATE_EVERY === 0) await insertTemplate(page);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await expect(page.getByText('Your board is empty.').first()).toBeVisible();
  await page.keyboard.press('Control+s');
  await expect(page.getByText('All changes saved').first()).toBeVisible();
  await closeDocument(page);
  await page.locator(`button:has-text("${DESIGN_FILE}")`).first().click();
  await expect(page.locator('input[aria-label="Document name"]').first()).toBeVisible();
}
