// Phase 0 performance targets: the app is ready in under 2 seconds (first visit and
// after it is cached) and a 50 MB .dxh file opens in under 3 seconds.
import { expect, test, type Page } from '@playwright/test';
import { installTestFilePickers, writeTestFile } from './fixtures/filePickers';
import { buildLargeDocument } from './fixtures/largeDocument';

const LOAD_TARGET_MS = 2000;
const OPEN_TARGET_MS = 3000;
const LARGE_FILE_BYTES = 50 * 1024 * 1024;
const MS_DECIMALS = 0;

/** Milliseconds from the start of navigation until the start screen can be used. */
async function measureLoad(page: Page): Promise<number> {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Create new design' })).toBeEnabled();
  return page.evaluate(() => performance.now());
}

function record(name: string, milliseconds: number, target: number): void {
  test.info().annotations.push({
    type: 'performance',
    description: `${name}: ${milliseconds.toFixed(MS_DECIMALS)} ms (target under ${String(target)} ms)`,
  });
  process.stdout.write(`[performance] ${name}: ${milliseconds.toFixed(MS_DECIMALS)} ms\n`);
}

test('the app is ready in under 2 seconds, first visit and cached', async ({ page }) => {
  const firstVisit = await measureLoad(page);
  record('Load, first visit', firstVisit, LOAD_TARGET_MS);
  await page.evaluate(async () => navigator.serviceWorker.ready);
  const cached = await measureLoad(page);
  record('Load, cached', cached, LOAD_TARGET_MS);
  expect(firstVisit).toBeLessThan(LOAD_TARGET_MS);
  expect(cached).toBeLessThan(LOAD_TARGET_MS);
});

test('a 50 MB design opens in under 3 seconds', async ({ page }) => {
  test.setTimeout(120_000);
  await installTestFilePickers(page);
  await page.goto('/');
  await writeTestFile(page, 'Large design.dxh', buildLargeDocument(LARGE_FILE_BYTES));

  const started = await page.evaluate(() => performance.now());
  await page.getByRole('button', { name: 'Open .dxh file' }).click();
  await expect(page.getByRole('textbox', { name: 'Document name' })).toHaveValue('Large design', {
    timeout: 60_000,
  });
  const opened = (await page.evaluate(() => performance.now())) - started;
  record('Open 50 MB file', opened, OPEN_TARGET_MS);
  expect(opened).toBeLessThan(OPEN_TARGET_MS);
});
