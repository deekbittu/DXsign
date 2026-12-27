/// <reference types="node" />
// Checks the SVG and PDF writers with the real CanvasKit: shapes become paths, frames
// clip, gradients and hidden layers are handled, and the PDF is a valid one-page file.
import CanvasKitInit, { type CanvasKit } from 'canvaskit-wasm';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { PDFDocument } from 'pdf-lib';
import { createDocument } from '../../document/createDocument';
import type { DxhDocument } from '../../document/documentModel';
import { createEllipse, createFrame, createRectangle } from '../../document/nodes/createNode';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { buildPdf } from './pdfExport';
import { buildSvg } from './svgExport';

const require = createRequire(import.meta.url);
let canvasKit: CanvasKit;

beforeAll(async () => {
  const wasm = require.resolve('canvaskit-wasm/bin/canvaskit.wasm');
  const wasmBinary = readFileSync(wasm);
  canvasKit = await CanvasKitInit({ wasmBinary } as Parameters<typeof CanvasKitInit>[0]);
});

function design(): { document: DxhDocument; frameId: string } {
  const base = createDocument('Test');
  const pageId = base.pages[0]?.id ?? '';
  const frame = {
    ...createFrame({ parentId: pageId, x: 10, y: 20, width: 200, height: 100 }),
    cornerRadius: 8,
  };
  const rect = createRectangle({ parentId: frame.id, x: 150, y: 10, width: 100, height: 40 });
  const ellipse: DxhNode = {
    ...createEllipse({ parentId: frame.id, x: 10, y: 10, width: 50, height: 50 }),
    fills: [
      {
        type: 'linear',
        stops: [
          { position: 0, color: '#ff0000', opacity: 1 },
          { position: 1, color: '#0000ff', opacity: 1 },
        ],
        from: { x: 0, y: 0 },
        to: { x: 1, y: 0 },
        opacity: 1,
        visible: true,
      },
    ],
  };
  const hidden = {
    ...createRectangle({ parentId: frame.id, x: 0, y: 0, width: 5, height: 5 }),
    visible: false,
  };
  const nodes = {
    [frame.id]: { ...frame, childIds: [rect.id, ellipse.id, hidden.id] },
    [rect.id]: rect,
    [ellipse.id]: ellipse,
    [hidden.id]: hidden,
  };
  const pages = base.pages.map((page) => ({ ...page, childIds: [frame.id] }));
  return { document: { ...base, nodes, pages }, frameId: frame.id };
}

describe('SVG export', () => {
  it('writes the frame, its clipped children and a gradient', () => {
    const { document, frameId } = design();
    const svg = buildSvg(canvasKit, document, frameId, { outlineText: false }) ?? '';
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg" width="200" height="100"')).toBe(
      true,
    );
    expect(svg).toContain('<linearGradient');
    expect(svg).toContain('clip-path="url(#');
    expect(svg).toContain('A8 8 0 0 1');
    // Frame, rectangle and ellipse, plus the frame outline in the clip path; the hidden layer is left out.
    expect(svg.match(/<path d=/g)?.length).toBe(4);
  });

  it('returns null for a missing layer', () => {
    expect(
      buildSvg(canvasKit, design().document, 'node_missing', { outlineText: false }),
    ).toBeNull();
  });
});

describe('PDF export', () => {
  it('makes a one-page PDF the size of the layer', async () => {
    const { document, frameId } = design();
    const bytes = await buildPdf(canvasKit, document, frameId);
    expect(bytes).not.toBeNull();
    const pdf = await PDFDocument.load(bytes ?? new Uint8Array());
    expect(pdf.getPageCount()).toBe(1);
    expect(pdf.getPage(0).getSize()).toEqual({ width: 200, height: 100 });
  });
});
