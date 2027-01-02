// Shared speed measures: time frames while panning, zooming or hovering the canvas (one
// wheel or pointer event per frame), and report the results. Headless test browsers draw
// without a GPU, so results are reported and only a real breakdown fails a test.
import { expect, test, type Page } from '@playwright/test';

const MEASURE_MS = 2000;
const PERCENTILE_95 = 0.95;
const MS_PER_SECOND = 1000;
/** Fails only on a real breakdown, since test browsers have no GPU. */
const MIN_FPS_WITHOUT_GPU = 10;

interface FrameStats {
  readonly frames: number;
  readonly averageMs: number;
  readonly p95Ms: number;
}

export type Gesture = 'pan' | 'zoom' | 'hover';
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

export async function measurePanAndZoom(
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
