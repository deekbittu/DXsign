// Phase 2 speed target: a smart animate transition between two frames of 500 layers each
// draws at 60 frames per second on a real GPU, and a click starts it within 2 frames.
// Headless test browsers draw without a GPU, so the numbers are reported here.
import { expect, test } from '@playwright/test';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import {
  buildSmartAnimateDocument,
  SMART_DURATION_MS,
  SMART_LAYER_COUNT,
} from './fixtures/smartAnimateLayers';

const MS_PER_SECOND = 1000;
/** Fails only on a real breakdown, since test browsers have no GPU. */
const MIN_FPS_WITHOUT_GPU = 10;

test('smart animates 500 layers smoothly', async ({ page }) => {
  test.setTimeout(120_000);
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, 'Smart animate.dxh', buildSmartAnimateDocument());
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  await expect(page.getByRole('img', { name: 'Design canvas' })).toHaveAttribute(
    'data-input',
    'on',
    { timeout: 30_000 },
  );
  await page.getByRole('button', { name: 'Present prototype' }).click();
  const canvas = page.getByTestId('presentation-canvas');
  await expect(canvas).toHaveAttribute('data-screen', 'node_screen0');
  await page.waitForTimeout(MS_PER_SECOND);

  const stats = await canvas.evaluate(
    (element, duration) =>
      new Promise<{ frames: number; startFrames: number }>((resolve) => {
        const box = element.getBoundingClientRect();
        let frames = 0;
        let startFrames = -1;
        const started = performance.now();
        const tick = () => {
          frames += 1;
          if (startFrames < 0 && element.getAttribute('data-animating') === 'true') {
            startFrames = frames;
          }
          if (performance.now() - started < duration) requestAnimationFrame(tick);
          else resolve({ frames, startFrames });
        };
        const at = { clientX: box.left + box.width / 2, clientY: box.top + box.height / 2 };
        element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, ...at }));
        element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, ...at }));
        requestAnimationFrame(tick);
      }),
    SMART_DURATION_MS,
  );
  const fps = (stats.frames * MS_PER_SECOND) / SMART_DURATION_MS;
  const summary = `smart animate, ${String(SMART_LAYER_COUNT)} layers per frame: ${fps.toFixed(1)} fps, started after ${String(stats.startFrames)} frame(s)`;
  test.info().annotations.push({ type: 'performance', description: summary });
  process.stdout.write(`[performance] ${summary}\n`);
  expect(fps).toBeGreaterThan(MIN_FPS_WITHOUT_GPU);
  expect(stats.startFrames).toBeGreaterThan(0);
  expect(stats.startFrames).toBeLessThanOrEqual(2);
  await expect(canvas).toHaveAttribute('data-screen', 'node_screen1');
});
