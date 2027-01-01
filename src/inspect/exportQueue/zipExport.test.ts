// Checks the export queue's zip: unique file names, every export setting, and skipped
// layers that were deleted. Rendering is replaced with fixed bytes.
import { unzipSync } from 'fflate';
import { vi } from 'vitest';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { sampleDesign } from '../../testing/sampleDesign';
import { buildQueueZip, queuedFiles } from './zipExport';

vi.mock('../../io/export/renderExport', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../io/export/renderExport')>()),
  renderExportFile: (_document: unknown, node: DxhNode) =>
    Promise.resolve(new TextEncoder().encode(node.name)),
}));

function design() {
  const { document, frame, inner, loose } = sampleDesign();
  const named = {
    ...document,
    nodes: {
      ...document.nodes,
      [frame.id]: {
        ...frame,
        name: 'Card',
        exportSettings: [
          { format: 'png' as const, scale: 2, suffix: '@2x' },
          { format: 'svg' as const, scale: 1, suffix: '' },
        ],
      },
      [inner.id]: { ...inner, name: 'Card' },
      [loose.id]: { ...loose, name: 'Card' },
    },
  };
  return { document: named, ids: [frame.id, inner.id, loose.id] };
}

describe('export queue zip', () => {
  it('names every file once and skips deleted layers', () => {
    const { document, ids } = design();
    const names = queuedFiles(document, [...ids, 'gone']).map((file) => file.name);
    expect(names).toEqual(['Card@2x.png', 'Card.svg', 'Card.png', 'Card (2).png']);
  });

  it('packs the rendered files into one zip', async () => {
    const { document, ids } = design();
    const zip = await buildQueueZip(document, queuedFiles(document, ids), { outlineText: false });
    const files = unzipSync(zip);
    expect(Object.keys(files)).toHaveLength(4);
    expect(new TextDecoder().decode(files['Card.svg'])).toBe('Card');
  });
});
