// Temporary diagnostic: measures detached DOM growth per action on CI.
import { test } from '@playwright/test';
import { installTestFilePickers } from './fixtures/filePickers';
import { renameAndSave, visitSettings, toggleTheme, closeAndReopen } from './fixtures/soakCycle';
test.skip(Number(process.env.DXH_SOAK_MINUTES ?? 0) <= 0, 'off');
test.describe.configure({ retries: 0 });
test('debug', async ({ page }) => {
  test.setTimeout(1800000);
  await installTestFilePickers(page);
  await page.goto('/');
  await page.evaluate(() => { window.nextPickedFileName = 'Soak.dxh'; });
  await page.getByRole('button', { name: 'Create new design' }).click();
  const client = await page.context().newCDPSession(page);
  await client.send('Performance.enable');
  const snap = async (label: string) => {
    await page.waitForTimeout(7000);
    for (let i = 0; i < 3; i++) { await client.send('HeapProfiler.collectGarbage'); await page.waitForTimeout(250); }
    const { metrics } = await client.send('Performance.getMetrics');
    const v = (n: string) => metrics.find((m) => m.name === n)?.value;
    process.stdout.write('[diag] ' + label + ' ' + JSON.stringify({ nodes: v('Nodes'), listeners: v('JSEventListeners') }) + '\n');
  };
  await renameAndSave(page, 0);
  const acts: Record<string, (r: number) => Promise<void>> = { rename: (r) => renameAndSave(page, r) };
  void visitSettings; void toggleTheme; void closeAndReopen;
  for (const [name, act] of Object.entries(acts)) {
    await snap(name + '-start');
    for (let r = 1; r <= 80; r++) await act(r);
    await snap(name + '-end');
  }
  const detached = await client.send('DOM.getDetachedDomNodes').catch((e: unknown) => String(e));
  type T = { nodeName: string; nodeValue: string; attributes?: string[]; children?: T[] };
  const describe = (t: T): string => t.nodeName + (t.attributes ? '[' + t.attributes.join(' ').slice(0, 80) + ']' : '') + (t.nodeValue ? '"' + t.nodeValue.slice(0, 60) + '"' : '') + (t.children?.length ? '{' + t.children.map(describe).join(',') + '}' : '');
  const list = typeof detached === 'string' ? [] : (detached as unknown as { detachedNodes: { treeNode: T }[] }).detachedNodes;
  const counts: Record<string, number> = {};
  for (const d of list) { const k = describe(d.treeNode).slice(0, 300); counts[k] = (counts[k] ?? 0) + 1; }
  process.stdout.write('[diag] detached groups ' + String(list.length) + '\n');
  for (const [k, c] of Object.entries(counts)) process.stdout.write('[diag] ' + String(c) + 'x ' + k + '\n');
});
