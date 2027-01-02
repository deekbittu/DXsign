// Phase 4 speed targets on boards: panning and zooming 5,000 sticky notes with 1,000
// connectors, dragging a shape that 50 connectors are joined to, typing in a note, adding
// a template, and opening a 50 MB board. Headless test browsers draw without a GPU, so
// frame and latency results are reported; template and open times are checked.
import { expect, test, type Page } from '@playwright/test';
import { buildBigBoard, type BigBoardOptions } from './fixtures/bigBoard';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { measurePanAndZoom } from './fixtures/frameTiming';
import { recordLatencies, reportLatencies } from './fixtures/inputTiming';

const STICKIES = 5000;
const CONNECTORS = 1000;
const HUB_SPOKES = 50;
const DRAG_STEPS = 40;
const STEP_PAUSE_MS = 40;
const TYPED = 'Speed check on a busy board';
const TEMPLATE_TARGET_MS = 500;
const OPEN_TARGET_MS = 3000;
const LARGE_BOARD_BYTES = 50 * 1024 * 1024;

async function openBoard(page: Page, options: BigBoardOptions) {
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, 'Big board.dxh', buildBigBoard(options));
  const started = await page.evaluate(() => performance.now());
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  await expect(page.getByRole('textbox', { name: 'Document name' })).toHaveValue('Big board', {
    timeout: 60_000,
  });
  const opened = (await page.evaluate(() => performance.now())) - started;
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on', { timeout: 30_000 });
  return { canvas, opened };
}

function record(summary: string) {
  test.info().annotations.push({ type: 'performance', description: summary });
  process.stdout.write(`[performance] ${summary}\n`);
}

test('pans and zooms 5,000 sticky notes with 1,000 connectors', async ({ page }) => {
  test.setTimeout(180_000);
  await openBoard(page, { stickies: STICKIES, connectors: CONNECTORS });
  await page.keyboard.press('Shift+Digit1');
  await measurePanAndZoom(page, `${String(STICKIES)} notes, ${String(CONNECTORS)} connectors`);
});

test('drags a shape joined by 50 connectors and types in a note quickly', async ({ page }) => {
  test.setTimeout(180_000);
  const { canvas } = await openBoard(page, {
    stickies: STICKIES,
    connectors: CONNECTORS,
    hubSpokes: HUB_SPOKES,
  });
  await page.getByRole('row', { name: 'Hub' }).click();
  await canvas.focus();
  await page.keyboard.press('Shift+Digit2');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('The canvas has no size');
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  await recordLatencies(page, 'pointermove');
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let step = 1; step <= DRAG_STEPS; step += 1) {
    await page.mouse.move(start.x + step * 3, start.y + step * 2);
    await page.waitForTimeout(STEP_PAUSE_MS);
  }
  await page.mouse.up();
  await reportLatencies(
    page,
    `drag a shape joined by ${String(HUB_SPOKES)} connectors`,
    DRAG_STEPS / 2,
  );

  await page.getByRole('row', { name: 'Typing note' }).click();
  await canvas.focus();
  await page.keyboard.press('Shift+Digit2');
  await page.keyboard.press('Enter');
  await page.keyboard.press('ControlOrMeta+a');
  await recordLatencies(page, 'keydown');
  await page.keyboard.type(TYPED, { delay: STEP_PAUSE_MS });
  await reportLatencies(page, 'type in a sticky note on a board of 5000 notes', TYPED.length / 2);
});

test('adds a template in under 500 ms and opens a 50 MB board in under 3 seconds', async ({
  page,
}) => {
  test.setTimeout(180_000);
  const { opened } = await openBoard(page, {
    stickies: STICKIES,
    connectors: CONNECTORS,
    targetBytes: LARGE_BOARD_BYTES,
  });
  record(`open 50 MB board: ${opened.toFixed(0)} ms (target under ${String(OPEN_TARGET_MS)} ms)`);
  expect(opened).toBeLessThan(OPEN_TARGET_MS);

  await page.getByRole('button', { name: 'File' }).click();
  await page.getByRole('menuitem', { name: 'Insert template…' }).click();
  const insert = page.getByRole('button', { name: 'Insert Flowchart' });
  await expect(insert).toBeVisible();
  const took = await page.evaluate(async () => {
    const button = [...document.querySelectorAll('button')].find(
      (each) => each.textContent === 'Insert Flowchart',
    );
    const started = performance.now();
    button?.click();
    // Resolves once the added layers have been drawn.
    await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return performance.now() - started;
  });
  record(
    `insert Flowchart template on a board of 5000 notes: ${took.toFixed(0)} ms (target under ${String(TEMPLATE_TARGET_MS)} ms)`,
  );
  await expect(page.getByRole('row', { name: 'Diamond' })).toBeVisible();
  expect(took).toBeLessThan(TEMPLATE_TARGET_MS);
});
