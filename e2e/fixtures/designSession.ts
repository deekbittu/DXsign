// Shared steps for canvas tests: start a new design named "Canvas", drag on the canvas,
// and read back the saved .dxh file, which holds exactly what the canvas shows.
import { expect, type Page } from '@playwright/test';
import { installTestFilePickers, readTestFile } from './filePickers';

export interface SavedLayer {
  readonly type: string;
  readonly parentId: string;
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
  readonly [field: string]: unknown;
}

/**
 * Toasts appear with a page view transition, and the browser ignores clicks until it ends
 * (a frame or two, slower in headless test browsers). Waits until the canvas gets clicks.
 */
export async function waitUntilClickable(page: Page, point: { x: number; y: number }) {
  await expect
    .poll(() => page.evaluate(({ x, y }) => document.elementFromPoint(x, y)?.tagName, point))
    .toBe('CANVAS');
}

/** Opens a new design and returns the canvas center in page pixels. */
export async function startDesign(page: Page) {
  await installTestFilePickers(page);
  await page.goto('/');
  await page.getByRole('button', { name: 'Create new design' }).click();
  const nameField = page.getByRole('textbox', { name: 'Document name' });
  await nameField.fill('Canvas');
  await nameField.press('Enter');
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('The canvas has no size');
  const center = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await waitUntilClickable(page, center);
  await clickEmptyCanvas(page);
  return center;
}

/** Clicking empty canvas moves keyboard focus out of any field, so shortcuts work. */
export async function clickEmptyCanvas(page: Page) {
  const box = await page.getByRole('img', { name: 'Design canvas' }).boundingBox();
  if (box) await page.mouse.click(box.x + box.width - 20, box.y + box.height - 20);
}

export async function drag(page: Page, from: [number, number], to: [number, number]) {
  await page.mouse.move(...from);
  await page.mouse.down();
  await page.mouse.move(...to, { steps: 8 });
  await page.mouse.up();
}

export interface SavedDocument {
  readonly pages: readonly {
    readonly id: string;
    readonly name: string;
    readonly childIds: string[];
  }[];
  readonly nodes: Readonly<Record<string, SavedLayer | undefined>>;
}

/** Saves with Ctrl+S and returns the whole saved file. */
export async function savedDocument(page: Page): Promise<SavedDocument> {
  await page.keyboard.press('Control+s');
  await expect(page.getByText('All changes saved')).toBeVisible();
  const box = await page.getByRole('img', { name: 'Design canvas' }).boundingBox();
  if (box) await waitUntilClickable(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  return JSON.parse(await readTestFile(page, 'Canvas.dxh')) as SavedDocument;
}

export async function savedLayers(page: Page): Promise<SavedLayer[]> {
  await page.keyboard.press('Control+s');
  await expect(page.getByText('All changes saved')).toBeVisible();
  const box = await page.getByRole('img', { name: 'Design canvas' }).boundingBox();
  if (box) await waitUntilClickable(page, { x: box.x + box.width / 2, y: box.y + box.height / 2 });
  const saved = JSON.parse(await readTestFile(page, 'Canvas.dxh')) as {
    nodes: Record<string, SavedLayer>;
  };
  return Object.values(saved.nodes);
}
