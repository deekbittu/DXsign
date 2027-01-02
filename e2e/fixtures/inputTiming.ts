// Shared input-latency measure: for each event, the time until the frame that shows its
// change is drawn (the start of the second animation frame after the event).
import { expect, test, type Page } from '@playwright/test';

const PERCENTILE_95 = 0.95;
/** Fails only on a real breakdown, since test browsers have no GPU. */
const MAX_P95_WITHOUT_GPU_MS = 1000;

declare global {
  interface Window {
    latencies?: number[];
  }
}

/** Records, for each event of `type`, the time until its change is drawn. */
export async function recordLatencies(page: Page, type: 'pointermove' | 'keydown') {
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

export async function reportLatencies(page: Page, label: string, minEvents: number) {
  const values = await page.evaluate(() => [...(window.latencies ?? [])].sort((a, b) => a - b));
  const median = values[Math.floor(values.length / 2)] ?? 0;
  const p95 = values[Math.floor(values.length * PERCENTILE_95)] ?? 0;
  const summary = `${label}: median ${median.toFixed(1)} ms, slowest 5% over ${p95.toFixed(1)} ms (${String(values.length)} events)`;
  test.info().annotations.push({ type: 'performance', description: summary });
  process.stdout.write(`[performance] ${summary}\n`);
  expect(values.length).toBeGreaterThan(minEvents);
  expect(p95).toBeLessThan(MAX_P95_WITHOUT_GPU_MS);
}
