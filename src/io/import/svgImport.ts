// Imports SVG text as a frame of editable layers: shapes become vector layers with their
// fills and strokes, <text> becomes text layers and embedded images become image
// rectangles. The SVG is attached to the page out of sight for a moment, so the browser
// works out styles, units and transforms; CanvasKit turns every path command (arcs
// included) into the curves vector layers use. Parts with no DXH equivalent are left out
// and listed in the report.
import type { CanvasKit } from 'canvaskit-wasm';
import { createFrame } from '../../document/nodes/createNode';
import type { DxhNode, FrameNode } from '../../document/nodes/nodeTypes';
import { loadRenderResources } from '../../render/loadRenderResources';
import { IMPORT_ROOT, type ImportResult } from './importTypes';
import { SvgLayerBuilder } from './svgLayers';

const CONTAINERS = new Set(['svg', 'g', 'a', 'switch']);
const SKIPPED_QUIETLY = new Set([
  'defs',
  'title',
  'desc',
  'metadata',
  'style',
  'script',
  'linearGradient',
  'radialGradient',
  'clipPath',
  'mask',
  'symbol',
  'marker',
  'pattern',
  'filter',
]);
/** SVG's size when it gives neither width, height nor viewBox. */
const DEFAULT_SIZE = { width: 300, height: 150 };

function parseSvg(text: string): SVGSVGElement {
  const parsed = new DOMParser().parseFromString(text, 'image/svg+xml');
  const root = parsed.documentElement;
  if (parsed.querySelector('parsererror') || root.localName !== 'svg')
    throw new Error('The SVG could not be read');
  return document.importNode(root, true) as unknown as SVGSVGElement;
}

/** Gives the SVG an explicit size in pixels, so its transforms map to frame pixels. */
function sizeOf(svg: SVGSVGElement): { width: number; height: number } {
  const box = svg.viewBox.baseVal;
  const hasBox = svg.hasAttribute('viewBox') && box.width > 0 && box.height > 0;
  const attribute = (name: 'width' | 'height') =>
    svg.hasAttribute(name) ? svg[name].baseVal.value : 0;
  const width = attribute('width') || (hasBox ? box.width : DEFAULT_SIZE.width);
  const height = attribute('height') || (hasBox ? box.height : DEFAULT_SIZE.height);
  svg.setAttribute('width', String(width));
  svg.setAttribute('height', String(height));
  return { width, height };
}

function walk(builder: SvgLayerBuilder, element: Element, opacity: number): void {
  for (const child of element.children) {
    if (!(child instanceof SVGElement)) continue;
    const style = getComputedStyle(child);
    if (style.display === 'none' || SKIPPED_QUIETLY.has(child.localName)) continue;
    const own = opacity * Number.parseFloat(style.opacity || '1');
    builder.noteEffects(child, style);
    if (CONTAINERS.has(child.localName)) walk(builder, child, own);
    else if (style.visibility !== 'hidden') builder.add(child, style, own);
  }
}

function withHiddenHost<T>(svg: SVGSVGElement, run: () => T): T {
  const host = document.createElement('div');
  host.style.cssText = 'position:fixed;left:-100000px;top:0;opacity:0;pointer-events:none';
  host.append(svg);
  document.body.append(host);
  try {
    return run();
  } finally {
    host.remove();
  }
}

export function buildSvgImport(canvasKit: CanvasKit, text: string, name: string): ImportResult {
  const svg = parseSvg(text);
  const size = sizeOf(svg);
  const frame: FrameNode = {
    ...createFrame({ parentId: IMPORT_ROOT, x: 0, y: 0, ...size }, name),
    fills: [],
  };
  const builder = new SvgLayerBuilder(canvasKit, svg, frame.id);
  withHiddenHost(svg, () => {
    walk(builder, svg, 1);
  });
  const nodes: DxhNode[] = [frame, ...builder.nodes];
  return { name, nodes, assets: builder.assets, report: builder.report() };
}

export async function importSvg(text: string, name: string): Promise<ImportResult> {
  const { canvasKit } = await loadRenderResources();
  return buildSvgImport(canvasKit, text, name);
}
