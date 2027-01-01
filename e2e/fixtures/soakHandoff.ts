// The Inspect part of a soak round: draw a rectangle, open Inspect mode, copy its code, add
// it to the export queue (and export the queue every few rounds), save a version, open and
// close Compare, delete the version, clear the queue and leave Inspect mode. Locators
// follow the same rules as soakCycle.ts: attributes and text, one element each.
import { expect, type Page } from '@playwright/test';

const SHAPE_SIZE = 80;
const DRAG_STEPS = 6;
/** The queue zip writes a file, so it runs every few rounds to keep rounds short. */
const QUEUE_EXPORT_EVERY = 5;

const button = (page: Page, text: string) =>
  page.locator(`button[aria-label="${text}"], button:has-text("${text}")`).first();

async function drawRectangle(page: Page): Promise<{ x: number; y: number }> {
  const box = await page.locator('[aria-label="Design canvas"]').first().boundingBox();
  if (!box) throw new Error('The canvas has no size');
  const from = { x: box.x + box.width / 2 - SHAPE_SIZE, y: box.y + box.height / 2 - SHAPE_SIZE };
  await page.keyboard.press('r');
  await page.mouse.move(from.x, from.y);
  await page.mouse.down();
  await page.mouse.move(from.x + SHAPE_SIZE, from.y + SHAPE_SIZE, { steps: DRAG_STEPS });
  await page.mouse.up();
  return { x: from.x + SHAPE_SIZE / 2, y: from.y + SHAPE_SIZE / 2 };
}

async function queueAndCopy(page: Page, round: number): Promise<void> {
  await button(page, 'Copy code').click();
  await expect(page.getByText('Copied the code.').first()).toBeVisible();
  await button(page, 'Add to export queue').click();
  if (round % QUEUE_EXPORT_EVERY === 0) {
    await button(page, 'Export 1 file as zip').click();
    await expect(page.getByText('Exported 1 file in one zip.').first()).toBeVisible();
  }
}

async function compareAndDelete(page: Page): Promise<void> {
  await button(page, 'Save version').click();
  await expect(page.getByText('Saved version').first()).toBeVisible();
  await button(page, 'Compare versions').click();
  const dialogs = page.locator('[role="dialog"]');
  await expect(dialogs.last().locator('text=Changes').first()).toBeVisible();
  await button(page, 'Close compare').click();
  await expect(dialogs).toHaveCount(0);
  await page.locator('button[aria-label^="Delete version"]').first().click();
  await expect(page.getByText('No versions saved yet.').first()).toBeVisible();
}

export async function runHandoffSteps(page: Page, round: number): Promise<void> {
  const center = await drawRectangle(page);
  await page.keyboard.press('Shift+I');
  await page.mouse.click(center.x, center.y);
  await queueAndCopy(page, round);
  await compareAndDelete(page);
  await button(page, 'Clear queue').click();
  await page.keyboard.press('Shift+I');
  await page.keyboard.press('Control+a');
  await page.keyboard.press('Delete');
  await expect(page.getByText('This page has no layers yet.').first()).toBeVisible();
}
