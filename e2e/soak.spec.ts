// Soak test: repeats everyday actions for DXH_SOAK_MINUTES and checks that memory and page
// size stay flat and nothing logs an error. Skipped unless DXH_SOAK_MINUTES is set
// (npm run soak for 20 minutes, npm run soak:local for 8 hours).
import { writeFile, mkdir } from 'node:fs/promises';
import { expect, test, type CDPSession, type Page } from '@playwright/test';
import { installTestFilePickers } from './fixtures/filePickers';
import { runSoakCycle } from './fixtures/soakCycle';

const MINUTES = Number(process.env.DXH_SOAK_MINUTES ?? 0);
const MS_PER_MINUTE = 60_000;
const SAMPLE_EVERY_MS = MS_PER_MINUTE;
const WARM_UP_ROUNDS = 10;
const BYTES_PER_MB = 1024 * 1024;
/** Allowed growth after warm-up: a leak of a few KB per round would pass a short run. */
const MAX_HEAP_GROWTH_MB = 15;
/** Page elements that are gone from the page but still held by the app (a real leak). */
const MAX_DETACHED_NODES = 300;
const MAX_LIVE_NODE_GROWTH = 100;
const REPORT_DIR = 'soak-results';
/** Lets toasts time out before measuring, so they don't count as growth. */
const SETTLE_MS = 7000;
/** A step that waits longer than this fails the soak with a clear message instead of hanging. */
const ACTION_TIMEOUT_MS = 30_000;
const MB_DECIMALS = 2;
const MAX_ERRORS_SHOWN = 10;
const GC_PASSES = 3;
const GC_PAUSE_MS = 250;

interface Sample {
  readonly minute: number;
  readonly rounds: number;
  readonly heapMb: number;
  /** Elements on the page now. */
  readonly liveNodes: number;
  /** Removed elements still held by JavaScript, as Chrome's DevTools reports them. */
  readonly detachedNodes: number;
  /** Chrome's raw node counter, which also counts elements not yet swept (for reference). */
  readonly engineNodes: number;
}

type Measurement = Omit<Sample, 'minute' | 'rounds'>;

interface DetachedTree {
  readonly nodeName: string;
  readonly nodeValue: string;
  readonly attributes?: readonly string[];
  readonly children?: readonly DetachedTree[];
}

const SUMMARY_TEXT_LENGTH = 160;
const MAX_TREES_SHOWN = 15;

/** A short label for a held element: its tag, attributes and first text, to find its owner. */
function describeTree(tree: DetachedTree): string {
  const text: string[] = [];
  const collect = (node: DetachedTree) => {
    if (node.nodeValue.trim()) text.push(node.nodeValue.trim());
    node.children?.forEach(collect);
  };
  collect(tree);
  const attributes = (tree.attributes ?? []).join(' ');
  return `${tree.nodeName} [${attributes}] "${text.join(' | ')}"`.slice(0, SUMMARY_TEXT_LENGTH);
}

function countTree(tree: DetachedTree): number {
  return 1 + (tree.children ?? []).reduce((sum, child) => sum + countTree(child), 0);
}

/**
 * Asks DevTools for removed elements that are still held. Each query uses its own DevTools
 * session, closed right after: DevTools keeps every element it has reported alive while
 * its session is open, so one long-lived session made the count grow by itself (more on
 * slower machines, which is why GitHub runs failed and local runs did not).
 */
async function detachedTrees(page: Page): Promise<readonly DetachedTree[]> {
  const session = await page.context().newCDPSession(page);
  try {
    const result = (await session.send('DOM.getDetachedDomNodes')) as {
      detachedNodes: readonly { treeNode: DetachedTree }[];
    };
    return result.detachedNodes.map((node) => node.treeNode);
  } finally {
    await session.detach();
  }
}

async function countDetached(page: Page): Promise<number> {
  return (await detachedTrees(page)).reduce((sum, tree) => sum + countTree(tree), 0);
}

/** Prints which kinds of held elements there are, most common first. */
async function logDetachedSummary(page: Page): Promise<void> {
  const counts = new Map<string, number>();
  for (const tree of await detachedTrees(page)) {
    const label = describeTree(tree);
    counts.set(label, (counts.get(label) ?? 0) + 1);
  }
  const sorted = [...counts].sort((first, second) => second[1] - first[1]);
  for (const [label, count] of sorted.slice(0, MAX_TREES_SHOWN)) {
    process.stdout.write(`[soak] held ${String(count)}x ${label}\n`);
  }
}

async function measure(page: Page, client: CDPSession): Promise<Measurement> {
  await page.waitForTimeout(SETTLE_MS);
  // Several collections, because detached page elements can need more than one pass.
  for (let pass = 0; pass < GC_PASSES; pass += 1) {
    await client.send('HeapProfiler.collectGarbage');
    await page.waitForTimeout(GC_PAUSE_MS);
  }
  const { metrics } = await client.send('Performance.getMetrics');
  const value = (name: string) => metrics.find((metric) => metric.name === name)?.value ?? 0;
  return {
    heapMb: value('JSHeapUsedSize') / BYTES_PER_MB,
    liveNodes: await page.evaluate(() => document.querySelectorAll('*').length),
    detachedNodes: await countDetached(page),
    engineNodes: value('Nodes'),
  };
}

/** Prints what is on the page, to explain any growth in DOM size. */
async function logPageSummary(page: Page): Promise<void> {
  const visibleText = await page.evaluate(() => document.body.innerText.slice(0, 2000));
  process.stdout.write(`[soak] page text at the end:\n${visibleText}\n`);
}

/**
 * Playwright reads `ariaLabelledByElements` to work out button and dialog names. Chrome then
 * caches the referenced elements per document and keeps closed dialogs alive, which the
 * soak would count as a leak of DXH Studio (seen on GitHub runs). Hiding the property makes
 * Playwright read the same names from the `aria-labelledby` attribute instead.
 */
async function avoidAriaElementCache(page: Page): Promise<void> {
  await page.addInitScript(() => {
    for (const property of ['ariaLabelledByElements', 'ariaDescribedByElements']) {
      Object.defineProperty(Element.prototype, property, { configurable: true, get: () => null });
    }
  });
}

async function startDesign(page: Page): Promise<void> {
  await avoidAriaElementCache(page);
  await installTestFilePickers(page);
  await page.goto('/');
  await page.evaluate(() => {
    window.nextPickedFileName = 'Soak.dxh';
  });
  await page.getByRole('button', { name: 'Create new design' }).click();
}

async function writeReport(samples: Sample[], errors: string[]): Promise<void> {
  await mkdir(REPORT_DIR, { recursive: true });
  const report = { minutes: MINUTES, finishedAt: new Date().toISOString(), errors, samples };
  await writeFile(`${REPORT_DIR}/soak-report.json`, JSON.stringify(report, null, 2));
}

test.skip(MINUTES <= 0, 'Set DXH_SOAK_MINUTES to run the soak test');
// A failed soak is reported, never retried: a retry would hide the problem and double the run.
test.describe.configure({ retries: 0 });
test.use({ actionTimeout: ACTION_TIMEOUT_MS });

function logSample(sample: Sample, errorCount: number): void {
  const heap = sample.heapMb.toFixed(MB_DECIMALS);
  process.stdout.write(
    `[soak] minute ${String(sample.minute)}: ${String(sample.rounds)} rounds, heap ${heap} MB, ` +
      `${String(sample.liveNodes)} live and ${String(sample.detachedNodes)} detached elements ` +
      `(engine count ${String(sample.engineNodes)}), ${String(errorCount)} errors\n`,
  );
}

test('DXH Studio stays stable through repeated everyday use', async ({ page }) => {
  test.setTimeout(MINUTES * MS_PER_MINUTE * 2);
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));
  const client = await page.context().newCDPSession(page);
  await client.send('Performance.enable');
  await startDesign(page);

  let round = 0;
  while (round < WARM_UP_ROUNDS) await runSoakCycle(page, (round += 1));
  const baseline = await measure(page, client);
  const first: Sample = { minute: 0, rounds: round, ...baseline };
  const samples: Sample[] = [first];
  logSample(first, errors.length);
  const started = Date.now();
  let nextSample = started + SAMPLE_EVERY_MS;
  while (Date.now() - started < MINUTES * MS_PER_MINUTE) {
    await runSoakCycle(page, (round += 1));
    if (Date.now() < nextSample) continue;
    nextSample += SAMPLE_EVERY_MS;
    const minute = Math.round((Date.now() - started) / MS_PER_MINUTE);
    const sample = { minute, rounds: round, ...(await measure(page, client)) };
    samples.push(sample);
    logSample(sample, errors.length);
  }
  const final = await measure(page, client);
  samples.push({ minute: MINUTES, rounds: round, ...final });
  await writeReport(samples, errors);
  await logPageSummary(page);
  await logDetachedSummary(page);
  for (const error of errors.slice(0, MAX_ERRORS_SHOWN))
    process.stdout.write(`[soak] error: ${error}\n`);

  expect(errors).toEqual([]);
  expect(final.heapMb - baseline.heapMb).toBeLessThan(MAX_HEAP_GROWTH_MB);
  expect(final.liveNodes - baseline.liveNodes).toBeLessThan(MAX_LIVE_NODE_GROWTH);
  expect(final.detachedNodes).toBeLessThan(MAX_DETACHED_NODES);
});
