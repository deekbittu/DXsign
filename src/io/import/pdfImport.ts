// Imports a PDF with pdf.js (Apache-2.0): each page becomes a frame holding its paths as
// vector layers, its pictures as image rectangles and its text as text layers (in IBM
// Plex Sans, since PDF fonts are often partial). Color blends (shadings) and pictures
// that can't be read are left out and counted in the report. pdf.js and
// its worker are bundled, so this works offline, and load only when a PDF is imported.
import * as pdfjs from 'pdfjs-dist';
import type { PDFPageProxy } from 'pdfjs-dist/types/src/display/api';
import workerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import type { Matrix } from '../../document/geometry/matrix';
import { multiply } from '../../document/geometry/matrix';
import { createFrame, createText } from '../../document/nodes/createNode';
import type { DxhAsset } from '../../document/documentModel';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { FALLBACK_FAMILY } from '../../render/text/fontLibrary';
import { messages } from '../../ui/messages';
import { IMPORT_ROOT, type ImportResult } from './importTypes';
import {
  initialState,
  pathLayer,
  PDF_OPS,
  PICTURE_OPS,
  transformed,
  type GraphicsState,
} from './pdfPaths';
import { pdfImageLayer } from './pdfImages';

pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;

/** Pages imported at most from one file. */
const MAX_PAGES = 30;
const PAGE_GAP = 80;
const DEFAULT_ASCENT = 0.8;
const LINE_HEIGHT = 1.2;
const report = messages.exchange.reportItems;

type Args = readonly unknown[];

function applyState(state: GraphicsState, fn: number, args: Args): GraphicsState {
  const [first] = args;
  if (fn === PDF_OPS.transform) return transformed(state, args as unknown as Matrix);
  if (fn === PDF_OPS.setLineWidth) return { ...state, lineWidth: Number(first) };
  if (fn === PDF_OPS.setFillRGBColor && typeof first === 'string') return { ...state, fill: first };
  if (fn === PDF_OPS.setStrokeRGBColor && typeof first === 'string')
    return { ...state, stroke: first };
  if (fn !== PDF_OPS.setGState || !Array.isArray(first)) return state;
  let next = state;
  for (const entry of first as [string, unknown][]) {
    const [key, value] = entry;
    if (key === 'ca') next = { ...next, fillAlpha: Number(value) };
    if (key === 'CA') next = { ...next, strokeAlpha: Number(value) };
    if (key === 'LW') next = { ...next, lineWidth: Number(value) };
  }
  return next;
}

interface PendingImage {
  readonly imageId: string;
  readonly matrix: Matrix;
}

type PageItem = DxhNode | PendingImage;

const IMAGE_OPS: ReadonlySet<number> = new Set([PDF_OPS.paintImageXObject]);

function pageItems(list: { fnArray: number[]; argsArray: Args[] }, base: Matrix, frameId: string) {
  const items: PageItem[] = [];
  const stack: GraphicsState[] = [];
  let state = initialState(base);
  let skipped = 0;
  list.fnArray.forEach((fn, index) => {
    const args = list.argsArray[index] ?? [];
    if (fn === PDF_OPS.save || fn === PDF_OPS.paintFormXObjectBegin) stack.push(state);
    if (fn === PDF_OPS.restore || fn === PDF_OPS.paintFormXObjectEnd) state = stack.pop() ?? state;
    if (fn === PDF_OPS.paintFormXObjectBegin && Array.isArray(args[0]))
      state = transformed(state, args[0] as unknown as Matrix);
    if (IMAGE_OPS.has(fn) && typeof args[0] === 'string')
      items.push({ imageId: args[0], matrix: state.matrix });
    else if (PICTURE_OPS.has(fn)) skipped += 1;
    if (fn === PDF_OPS.constructPath) {
      const [paintOp, data] = args as [number, ArrayLike<number>[] | undefined];
      const node = data?.[0] ? pathLayer(paintOp, data[0], state, frameId) : null;
      if (node) items.push(node);
    }
    state = applyState(state, fn, args);
  });
  return { items, skipped };
}

async function resolveItems(page: PDFPageProxy, items: readonly PageItem[], frameId: string) {
  const nodes: DxhNode[] = [];
  const assets: DxhAsset[] = [];
  let skipped = 0;
  const sources = { objects: page.objs, common: page.commonObjs };
  for (const item of items) {
    if ('id' in item) {
      nodes.push(item);
      continue;
    }
    const image = await pdfImageLayer(sources, item.imageId, item.matrix, frameId);
    if (image) {
      nodes.push(image.node);
      assets.push(image.asset);
    } else skipped += 1;
  }
  return { nodes, assets, skipped };
}

async function textNodes(page: PDFPageProxy, base: Matrix, frameId: string): Promise<DxhNode[]> {
  const content = await page.getTextContent();
  return content.items.flatMap((item) => {
    if (!('str' in item) || !item.str.trim()) return [];
    const [, , c, d, x, baseline] = multiply(base, item.transform as unknown as Matrix);
    const fontSize = Math.hypot(c, d);
    const ascent = content.styles[item.fontName]?.ascent ?? DEFAULT_ASCENT;
    const placement = {
      parentId: frameId,
      x,
      y: baseline - fontSize * ascent,
      width: Math.max(1, item.width),
      height: fontSize * LINE_HEIGHT,
    };
    return [
      {
        ...createText(placement, 'auto-width'),
        name: item.str.trim(),
        characters: item.str,
        fontSize,
        fontFamily: FALLBACK_FAMILY,
      },
    ];
  });
}

async function pageNodes(page: PDFPageProxy, offsetX: number) {
  const viewport = page.getViewport({ scale: 1 });
  const base = viewport.transform as unknown as Matrix;
  const placement = {
    parentId: IMPORT_ROOT,
    x: offsetX,
    y: 0,
    width: viewport.width,
    height: viewport.height,
  };
  const frame = createFrame(placement, messages.exchange.pdfPageName(page.pageNumber));
  const drawn = pageItems(await page.getOperatorList(), base, frame.id);
  const resolved = await resolveItems(page, drawn.items, frame.id);
  const texts = await textNodes(page, base, frame.id);
  const nodes = [frame, ...resolved.nodes, ...texts];
  const skipped = drawn.skipped + resolved.skipped;
  return { nodes, assets: resolved.assets, skipped, width: viewport.width };
}

export async function importPdf(bytes: Uint8Array, name: string): Promise<ImportResult> {
  const task = pdfjs.getDocument({ data: bytes.slice() });
  try {
    const pdf = await task.promise;
    const count = Math.min(pdf.numPages, MAX_PAGES);
    const nodes: DxhNode[] = [];
    const assets: DxhAsset[] = [];
    let skipped = 0;
    let offsetX = 0;
    for (let number = 1; number <= count; number += 1) {
      const page = await pdf.getPage(number);
      const result = await pageNodes(page, offsetX);
      nodes.push(...result.nodes);
      assets.push(...result.assets);
      skipped += result.skipped;
      offsetX += result.width + PAGE_GAP;
    }
    const notes: string[] = [];
    if (pdf.numPages > count) notes.push(report.pdfPagesLimited(count, pdf.numPages));
    if (skipped > 0) notes.push(report.pdfImagesSkipped(skipped));
    return { name, nodes, assets, report: notes };
  } finally {
    await task.destroy();
  }
}
