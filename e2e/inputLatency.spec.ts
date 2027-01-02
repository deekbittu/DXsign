// Phase 1 input-latency check on a page of 10,000 layers: how long from a pointer move
// (dragging the selection) or an arrow key (nudging it) until the next frame is on screen. Each
// event's time stamp is compared with the start of the second animation frame after it,
// when the frame that shows the change has been drawn. Headless browsers draw without a
// GPU, so results are reported and only a real breakdown fails the test.
import { expect, test } from '@playwright/test';
import { recordLatencies, reportLatencies } from './fixtures/inputTiming';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { buildManyLayersDocument } from './fixtures/manyLayers';

const DRAG_STEPS = 40;
const NUDGES = 30;
const STEP_PAUSE_MS = 40;
/** Grabs the frame a little below its centre, between its rectangles. */
const GRAB_OFFSET_PX = 4;

test('nudges and drags frames among 10,000 layers with low input latency', async ({ page }) => {
  test.setTimeout(120_000);
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, 'Many layers.dxh', buildManyLayersDocument());
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on', { timeout: 30_000 });
  // Nudges all 100 frames while every layer is in view: the slowest redraw.
  await page.keyboard.press('ControlOrMeta+a');
  await recordLatencies(page, 'keydown');
  for (let nudge = 0; nudge < NUDGES; nudge += 1) {
    await page.keyboard.press('ArrowRight');
    await page.waitForTimeout(STEP_PAUSE_MS);
  }
  await reportLatencies(
    page,
    'nudge 100 frames holding 10000 layers with an arrow key',
    NUDGES / 2,
  );

  // Drags one frame of 100 layers, zoomed to it so the pointer lands on it.
  await page.getByRole('row', { name: 'Frame 99' }).click();
  // Canvas shortcuts don't fire while the layers panel has focus.
  await canvas.focus();
  await page.keyboard.press('Shift+Digit2');
  const xField = page.getByRole('textbox', { name: 'X', exact: true });
  const xBefore = await xField.inputValue();
  const box = await canvas.boundingBox();
  if (!box) throw new Error('The canvas has no size');
  const start = { x: box.x + box.width / 2, y: box.y + box.height / 2 + GRAB_OFFSET_PX };
  await recordLatencies(page, 'pointermove');
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  for (let step = 1; step <= DRAG_STEPS; step += 1) {
    await page.mouse.move(start.x + step * 3, start.y + step * 2);
    await page.waitForTimeout(STEP_PAUSE_MS);
  }
  await page.mouse.up();
  await expect(xField).not.toHaveValue(xBefore);
  await reportLatencies(page, 'drag a frame of 100 layers, 10000 in the design', NUDGES / 2);
});
