// One round of everyday use for the soak test: draw, type, move, undo, export and delete
// layers on the canvas, link two frames and play the link in the presentation, inspect,
// copy code, queue an export and compare versions (soakHandoff.ts), rename, save, use a
// whiteboard (soakBoard.ts), autosave, switch theme, open every settings tab, close the design and reopen it from
// recent files.
//
// Elements are found by attribute and text, not with getByRole and a name: to work out an
// accessible name, Playwright reads `ariaLabelledByElements`, and Chrome then caches the
// referenced elements in a way that keeps closed dialogs and menus alive. Over hundreds of
// rounds that looked like a leak in DXH Studio on some GitHub runs. Every locator also
// picks one element (first, last or a count): when a closing dialog and a new one overlap,
// a strict-mode retry makes Playwright build a selector for each match, which reads the
// same property.
import { expect, type Page } from '@playwright/test';
import { runBoardSteps } from './soakBoard';
import { runHandoffSteps } from './soakHandoff';

const SETTINGS_TABS = ['Appearance', 'Storage', 'Error log'] as const;
const SHAPE_SIZE = 80;
const TEXT_OFFSET = 120;
const NUDGES = 3;
const DRAG_STEPS = 6;
/** Export writes a file, so it runs every few rounds to keep rounds short. */
const EXPORT_EVERY = 5;

const button = (page: Page, text: string) =>
  page.locator(`button[aria-label="${text}"], button:has-text("${text}")`).first();

async function drawShape(page: Page, tool: string, from: { x: number; y: number }) {
  await page.keyboard.press(tool);
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + SHAPE_SIZE, from.y + SHAPE_SIZE, { steps: DRAG_STEPS });
  await page.mouse.up();
}

/** Draws a rectangle, an oval and a text, moves and undoes, exports, then deletes all. */
async function editCanvas(page: Page, round: number): Promise<void> {
  const box = await page.locator('[aria-label="Design canvas"]').first().boundingBox();
  if (!box) throw new Error('The canvas has no size');
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await drawShape(page, 'r', { x: center.x - SHAPE_SIZE * 2, y: center.y - SHAPE_SIZE });
  if (round % EXPORT_EVERY === 0) {
    await button(page, 'Export Rectangle').click();
    await expect(page.getByText('Exported 1 file.').first()).toBeVisible();
  }
  await drawShape(page, 'o', { x: center.x, y: center.y - SHAPE_SIZE });
  for (let nudge = 0; nudge < NUDGES; nudge += 1) await page.keyboard.press('Shift+ArrowRight');
  await page.keyboard.press('Control+z');
  await page.keyboard.press('Control+Shift+z');
  await page.keyboard.press('t');
  await page.mouse.click(center.x - SHAPE_SIZE * 2, center.y + TEXT_OFFSET);
  await page.keyboard.type(`Round ${String(round)}`);
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await expect(page.getByText('This page has no layers yet.').first()).toBeVisible();
}

async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: DRAG_STEPS });
  await page.mouse.up();
}

/** Links a rectangle to a second frame, plays the link in the presentation, then deletes. */
async function playPrototype(page: Page): Promise<void> {
  const box = await page.locator('[aria-label="Design canvas"]').first().boundingBox();
  if (!box) throw new Error('The canvas has no size');
  const at = (x: number, y: number): [number, number] => [
    box.x + box.width / 2 + x,
    box.y + box.height / 2 + y,
  ];
  await page.keyboard.press('f');
  await drag(page, at(-350, -150), at(-50, 150));
  await page.keyboard.press('f');
  await drag(page, at(50, -150), at(350, 150));
  await page.keyboard.press('r');
  await drag(page, at(-300, -100), at(-200, -50));
  await page.keyboard.press('Shift+E');
  await drag(page, at(-200, -75), at(200, 0));
  await expect(page.getByText('On click: Navigate to Frame').first()).toBeVisible();
  await page.keyboard.press('Shift+E');
  await page.mouse.click(...at(0, 250));
  await button(page, 'Present prototype').click();
  const canvas = page.locator('[data-testid="presentation-canvas"]').first();
  const shown = await canvas.boundingBox();
  if (!shown) throw new Error('The presentation has no size');
  const screen = await canvas.getAttribute('data-screen');
  await page.mouse.click(shown.x + shown.width / 2 - 50, shown.y + shown.height / 2 - 75);
  await expect(canvas).not.toHaveAttribute('data-screen', screen ?? '');
  await page.keyboard.press('Escape');
  await expect(page.locator('[data-testid="presentation-canvas"]')).toHaveCount(0);
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await expect(page.getByText('This page has no layers yet.').first()).toBeVisible();
}

async function renameAndSave(page: Page, round: number): Promise<void> {
  const nameField = page.locator('input[aria-label="Document name"]').first();
  await nameField.fill(`Soak design ${String(round)}`);
  await nameField.press('Enter');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.keyboard.press('Control+s');
  await expect(page.getByText('All changes saved').first()).toBeVisible();
}

async function visitSettings(page: Page): Promise<void> {
  await button(page, 'Open settings').click();
  const dialogs = page.locator('[role="dialog"]');
  const dialog = dialogs.last();
  for (const tab of SETTINGS_TABS)
    await dialog.locator(`[role="tab"]:has-text("${tab}")`).first().click();
  await page.keyboard.press('Escape');
  await expect(dialogs).toHaveCount(0);
}

async function toggleTheme(page: Page): Promise<void> {
  const toLight = button(page, 'Switch to light theme');
  const target = (await toLight.isVisible()) ? toLight : button(page, 'Switch to dark theme');
  await target.click();
}

async function closeAndReopen(page: Page): Promise<void> {
  await button(page, 'File').click();
  await page.locator('[role="menuitem"]:has-text("Close design")').first().click();
  await page.locator('button:has-text("Soak.dxh")').first().click();
  await expect(page.locator('input[aria-label="Document name"]').first()).toBeVisible();
}

export async function runSoakCycle(page: Page, round: number): Promise<void> {
  await editCanvas(page, round);
  await playPrototype(page);
  await runHandoffSteps(page, round);
  await renameAndSave(page, round);
  await runBoardSteps(page, round);
  await toggleTheme(page);
  await visitSettings(page);
  await closeAndReopen(page);
}
