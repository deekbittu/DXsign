// Counts detached page elements that DXH Studio itself keeps alive, from a DevTools heap
// snapshot taken at the end of the soak test.
//
// Chrome keeps a per-document cache of `ariaLabelledByElements` results. When Playwright
// works out an accessible name (getByRole, strict-mode retries, error messages) the cache
// fills, and because an entry points back at its own key, closed dialogs then stay in
// memory. That cache is not app code, so paths through it are treated as weak here.
import type { CDPSession } from '@playwright/test';

interface HeapSnapshot {
  snapshot: { meta: { node_fields: string[]; edge_fields: string[]; edge_types: [string[]] } };
  nodes: number[];
  edges: number[];
  strings: string[];
}

const DETACHED = 2;
const CHROME_ARIA_CACHE = 'FrozenArray';
const NAME_FIELD = 1;
const EDGE_COUNT_FIELD = 4;
const EDGE_TYPE_FIELD = 0;
const EDGE_TARGET_FIELD = 2;

export async function takeHeapSnapshot(client: CDPSession): Promise<HeapSnapshot> {
  const chunks: string[] = [];
  const collect = (event: { chunk: string }) => chunks.push(event.chunk);
  client.on('HeapProfiler.addHeapSnapshotChunk', collect);
  await client.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false });
  client.off('HeapProfiler.addHeapSnapshotChunk', collect);
  return JSON.parse(chunks.join('')) as HeapSnapshot;
}

/** First edge index of every node, so edges can be walked from any node. */
function firstEdges(heap: HeapSnapshot, nodeWidth: number, edgeWidth: number): Int32Array {
  const count = heap.nodes.length / nodeWidth;
  const first = new Int32Array(count + 1);
  for (let node = 0; node < count; node += 1) {
    first[node + 1] = first[node] + heap.nodes[node * nodeWidth + EDGE_COUNT_FIELD] * edgeWidth;
  }
  return first;
}

/** Marks every node reachable from the root without weak edges or the Chrome ARIA cache. */
function reachable(heap: HeapSnapshot): Uint8Array {
  const meta = heap.snapshot.meta;
  const nodeWidth = meta.node_fields.length;
  const edgeWidth = meta.edge_fields.length;
  const weak = meta.edge_types[0].indexOf('weak');
  const first = firstEdges(heap, nodeWidth, edgeWidth);
  const seen = new Uint8Array(first.length - 1);
  const stack = [0];
  seen[0] = 1;
  while (stack.length > 0) {
    const node = stack.pop() ?? 0;
    const name = heap.strings[heap.nodes[node * nodeWidth + NAME_FIELD]];
    if (name.includes(CHROME_ARIA_CACHE)) continue;
    for (let edge = first[node]; edge < first[node + 1]; edge += edgeWidth) {
      if (heap.edges[edge + EDGE_TYPE_FIELD] === weak) continue;
      const target = heap.edges[edge + EDGE_TARGET_FIELD] / nodeWidth;
      if (seen[target] === 0) {
        seen[target] = 1;
        stack.push(target);
      }
    }
  }
  return seen;
}

/** Detached elements still reachable once the Chrome ARIA cache is ignored. */
export function countAppHeldElements(heap: HeapSnapshot): number {
  const fields = heap.snapshot.meta.node_fields;
  const width = fields.length;
  const detachedness = fields.indexOf('detachedness');
  const seen = reachable(heap);
  let count = 0;
  for (let node = 0; node < seen.length; node += 1) {
    const isElement = heap.strings[heap.nodes[node * width + NAME_FIELD]].startsWith('<');
    if (seen[node] === 1 && isElement && heap.nodes[node * width + detachedness] === DETACHED) {
      count += 1;
    }
  }
  return count;
}
