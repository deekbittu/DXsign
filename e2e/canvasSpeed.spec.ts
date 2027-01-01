// Phase 1 speed target: panning and zooming a page of 10,000 layers stays at 60 frames per
// second. The test pans, then zooms, with the wheel for two seconds each, one event per
// frame, and records how long frames took. Headless test browsers draw without a GPU, so
// the result is reported here; the 60 fps target is checked on a real machine (see
// ARCHITECTURE.md). Phase 2 adds the same check in Prototype mode with 200 link arrows;
// Phase 3 times moving the pointer over layers in Inspect mode, which measures each frame.
import { expect, test, type Page } from '@playwright/test';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { buildManyLayersDocument, MANY_LAYERS_COUNT } from './fixtures/manyLayers';

const MEASURE_MS = 2000;
/** Phase 2 target: pan and zoom stay at the Phase 1 numbers with this many arrows shown. */
const LINK_COUNT = 200;
const PERCENTILE_95 = 0.95;
const MS_PER_SECOND = 1000;
/** Fails only on a real breakdown, since test browsers have no GPU. */
const MIN_FPS_WITHOUT_GPU = 10;

interface FrameStats {
  readonly frames: number;
  readonly averageMs: number;
  readonly p95Ms: number;
}

type Gesture = 'pan' | 'zoom' | 'hover';
/** Pointer travel per frame while hovering, in CSS pixels, across about 300 pixels. */
const HOVER_STEP_PX = 5;
const HOVER_SPAN_STEPS = 60;

interface GestureOptions {
  readonly gesture: Gesture;
  readonly duration: number;
  readonly percentile: number;
  readonly hoverStep: number;
  readonly hoverSpan: number;
}

/** Sends one wheel (or pointer move) event per frame for `duration` ms and times the frames. */
function measureGesture(element: HTMLElement, options: GestureOptions): Promise<FrameStats> {
  const { gesture, duration, percentile, hoverStep, hoverSpan } = options;
  return new Promise((resolve) => {
    const box = element.getBoundingClientRect();
    const times: number[] = [];
    const started = performance.now();
    let last = started;
    const step = (now: number) => {
      times.push(now - last);
      last = now;
      if (gesture === 'hover') {
        const offset = (times.length % hoverSpan) * hoverStep;
        element.dispatchEvent(
          new PointerEvent('pointermove', {
            bubbles: true,
            clientX: box.left + box.width / 4 + offset,
            clientY: box.top + box.height / 2,
          }),
        );
        if (now - started < duration) {
          requestAnimationFrame(step);
          return;
        }
      }
      const isZoom = gesture === 'zoom';
      // Zooms out first, so every layer stays in view: the slowest case.
      const zoomingIn = times.length % 60 >= 30;
      element.dispatchEvent(
        new WheelEvent('wheel', {
          bubbles: true,
          cancelable: true,
          clientX: box.left + box.width / 2,
          clientY: box.top + box.height / 2,
          deltaX: isZoom ? 0 : 12,
          deltaY: isZoom ? (zoomingIn ? -8 : 8) : 6,
          ctrlKey: isZoom,
        }),
      );
      if (now - started < duration) {
        requestAnimationFrame(step);
        return;
      }
      const sorted = times.slice(1).sort((first, second) => first - second);
      const total = sorted.reduce((sum, time) => sum + time, 0);
      resolve({
        frames: sorted.length,
        averageMs: total / sorted.length,
        p95Ms: sorted[Math.floor(sorted.length * percentile)] ?? 0,
      });
    };
    requestAnimationFrame(step);
  });
}

async function measurePanAndZoom(
  page: Page,
  label: string,
  gestures: readonly Gesture[] = ['pan', 'zoom'],
) {
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  for (const gesture of gestures) {
    const stats = await canvas.evaluate(measureGesture, {
      gesture,
      duration: MEASURE_MS,
      percentile: PERCENTILE_95,
      hoverStep: HOVER_STEP_PX,
      hoverSpan: HOVER_SPAN_STEPS,
    });
    const fps = MS_PER_SECOND / stats.averageMs;
    const summary = `${gesture}, ${label}: ${fps.toFixed(1)} fps average, slowest 5% of frames over ${stats.p95Ms.toFixed(1)} ms`;
    test.info().annotations.push({ type: 'performance', description: summary });
    process.stdout.write(`[performance] ${summary}\n`);
    expect(fps).toBeGreaterThan(MIN_FPS_WITHOUT_GPU);
  }
}

async function openManyLayers(page: Page, linkCount: number) {
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, 'Many layers.dxh', buildManyLayersDocument(linkCount));
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  const canvas = page.getByRole('img', { name: 'Design canvas' });
  await expect(canvas).toHaveAttribute('data-input', 'on', { timeout: 30_000 });
}

test('pans and zooms 10,000 layers smoothly', async ({ page }) => {
  test.setTimeout(120_000);
  await openManyLayers(page, 0);
  await measurePanAndZoom(page, `${String(MANY_LAYERS_COUNT)} layers`);
});

test('pans and zooms with 200 link arrows in Prototype mode', async ({ page }) => {
  test.setTimeout(120_000);
  await openManyLayers(page, LINK_COUNT);
  await page.keyboard.press('Shift+E');
  await expect(page.getByRole('radio', { name: 'Prototype' })).toBeChecked();
  await measurePanAndZoom(page, `${String(MANY_LAYERS_COUNT)} layers, ${String(LINK_COUNT)} links`);
});

test('measures while the pointer moves over 10,000 layers in Inspect mode', async ({ page }) => {
  test.setTimeout(120_000);
  await openManyLayers(page, 0);
  await page.keyboard.press('Shift+I');
  await expect(page.getByRole('radio', { name: 'Inspect' })).toBeChecked();
  const box = await page.getByRole('img', { name: 'Design canvas' }).boundingBox();
  await page.mouse.click(
    (box?.x ?? 0) + (box?.width ?? 0) / 2,
    (box?.y ?? 0) + (box?.height ?? 0) / 2,
  );
  await measurePanAndZoom(page, `${String(MANY_LAYERS_COUNT)} layers, Inspect`, ['hover', 'pan']);
});
