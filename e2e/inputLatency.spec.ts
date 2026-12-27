// Phase 1 input-latency check on a page of 10,000 layers: how long from a pointer move
// (dragging the selection) or an arrow key (nudging it) until the next frame is on screen. Each
// event's time stamp is compared with the start of the second animation frame after it,
// when the frame that shows the change has been drawn. Headless browsers draw without a
// GPU, so results are reported and only a real breakdown fails the test.
import { expect, test, type Page } from '@playwright/test';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { buildManyLayersDocument } from './fixtures/manyLayers';

const DRAG_STEPS = 40;
const NUDGES = 30;
const STEP_PAUSE_MS = 40;
/** Grabs the frame a little below its centre, between its rectangles. */
const GRAB_OFFSET_PX = 4;
const PERCENTILE_95 = 0.95;
/** Fails only on a real breakdown, since test browsers have no GPU. */
const MAX_P95_WITHOUT_GPU_MS = 1000;

declare global {
  interface Window {
    latencies?: number[];
  }
}

/** Records, for each event of `type`, the time until its change is drawn. */
async function recordLatencies(page: Page, type: 'pointermove' | 'keydown') {
  await page.evaluate((eventType) => {
    window.latencies = [];
    window.addEventListener(
      eventType,
      (event) => {
        const stamp = event.timeStamp;
        requestAnimationFrame(() => {
          requestAnimationFrame((drawn) => window.latencies?.push(drawn - stamp));
        });
      },
      { capture: true },
    );
  }, type);
}

async function report(page: Page, label: string) {
  const values = await page.evaluate(() => [...(window.latencies ?? [])].sort((a, b) => a - b));
  const median = values[Math.floor(values.length / 2)] ?? 0;
  const p95 = values[Math.floor(values.length * PERCENTILE_95)] ?? 0;
  const summary = `${label}: median ${median.toFixed(1)} ms, slowest 5% over ${p95.toFixed(1)} ms (${String(values.length)} events)`;
  test.info().annotations.push({ type: 'performance', description: summary });
  process.stdout.write(`[performance] ${summary}\n`);
  expect(values.length).toBeGreaterThan(NUDGES / 2);
  expect(p95).toBeLessThan(MAX_P95_WITHOUT_GPU_MS);
}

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
  await report(page, 'nudge 100 frames holding 10000 layers with an arrow key');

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
  await report(page, 'drag a frame of 100 layers, 10000 in the design');
});
