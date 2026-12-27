// Exports one layer and its children as a clean SVG: real paths for shapes, gradients,
// embedded images, shadows and blurs as filters, frame clipping and masks as clip paths,
// and text either editable (<text>) or outlined (paths, exact in any viewer). The
// document is not changed. Inner shadows and background blur have no simple SVG form
// and are left out.
import type { CanvasKit } from 'canvaskit-wasm';
import type { DxhDocument } from '../../document/documentModel';
import type { Matrix } from '../../document/geometry/matrix';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { ShapePaths } from '../../render/draw/shapePath';
import { buildExportScene, layerTree, type ExportScene } from '../../render/exportScene';
import { loadRenderResources } from '../../render/loadRenderResources';
import { prepareOutlines, textOutlinePath } from '../../render/text/textOutline';
import { num, SvgDefs } from './svgDefs';
import { compactPath, simpleShapePath } from './svgShapes';
import { layerAttributes, layerMarkup, type ShapeMarkup } from './svgPaint';
import { editableText } from './svgText';

export interface SvgExportOptions {
  /** True turns text into paths; false keeps it as editable text. */
  readonly outlineText: boolean;
}

const matrixAttribute = (matrix: Matrix): string => `matrix(${matrix.map(num).join(' ')})`;

class SvgWriter {
  readonly defs = new SvgDefs();

  constructor(
    private readonly paths: ShapePaths,
    private readonly prepared: ExportScene,
    private readonly options: SvgExportOptions,
  ) {}

  private matrix(id: NodeId): Matrix | null {
    return this.prepared.scene.get(id)?.matrix ?? null;
  }

  private shape(node: DxhNode): ShapeMarkup {
    const evenOdd = node.type === 'vector' && node.fillRule === 'evenodd';
    return {
      pathData: simpleShapePath(node) ?? compactPath(this.paths.get(node).toSVGString()),
      evenOdd,
    };
  }

  private ownLook(node: DxhNode): string {
    const { assets } = this.prepared.document;
    if (node.type !== 'text') return layerMarkup(this.defs, node, this.shape(node), assets);
    if (!this.options.outlineText) return editableText(this.defs, node, assets) ?? '';
    const pathData = textOutlinePath(node);
    return pathData ? layerMarkup(this.defs, node, { pathData, evenOdd: false }, assets) : '';
  }

  /** Children back to front; a mask clips the siblings above it. */
  private children(ids: readonly NodeId[]): string {
    let markup = '';
    let maskClip: string | null = null;
    let masked = '';
    for (const id of ids) {
      const child = this.prepared.document.nodes[id];
      if (!child?.visible) continue;
      if (child.isMask === true) {
        if (maskClip) markup += `<g clip-path="url(#${maskClip})">${masked}</g>`;
        maskClip = this.clipFor(child);
        masked = '';
        continue;
      }
      if (maskClip) masked += this.layer(child);
      else markup += this.layer(child);
    }
    return maskClip ? `${markup}<g clip-path="url(#${maskClip})">${masked}</g>` : markup;
  }

  private clipFor(node: DxhNode): string {
    const matrix = this.matrix(node.id);
    return this.defs.clip(this.shape(node).pathData, matrix ? matrixAttribute(matrix) : '');
  }

  layer(node: DxhNode): string {
    const matrix = this.matrix(node.id);
    if (!matrix) return '';
    if (node.type === 'group') {
      return `<g${layerAttributes(this.defs, { ...node, blendMode: 'normal', effects: [] }, node.opacity)}>${this.children(node.childIds)}</g>`;
    }
    const own = `<g transform="${matrixAttribute(matrix)}"${layerAttributes(this.defs, node, node.type === 'frame' ? 1 : node.opacity)}>${this.ownLook(node)}</g>`;
    if (node.type !== 'frame') return own;
    const inside = this.children(node.childIds);
    const clipped =
      node.clipContent && inside
        ? `<g clip-path="url(#${this.clipFor(node)})">${inside}</g>`
        : inside;
    const opacity = node.opacity < 1 ? ` opacity="${num(node.opacity)}"` : '';
    return `<g${opacity}>${own}${clipped}</g>`;
  }
}

function svgDocument(prepared: ExportScene, writer: SvgWriter, body: string): string {
  const { area } = prepared;
  const width = num(Math.ceil(area.width));
  const height = num(Math.ceil(area.height));
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" fill="none">`,
    writer.defs.toString(),
    `<g transform="translate(${num(-area.x)} ${num(-area.y)})">${body}</g>`,
    '</svg>',
  ].join('');
}

/** Builds the SVG text with CanvasKit already loaded (also used by tests). */
export function buildSvg(
  canvasKit: CanvasKit,
  source: DxhDocument,
  nodeId: NodeId,
  options: SvgExportOptions,
): string | null {
  const prepared = buildExportScene(source, nodeId);
  const node = prepared?.document.nodes[nodeId];
  if (!prepared || !node) return null;
  const paths = new ShapePaths(canvasKit);
  try {
    const writer = new SvgWriter(paths, prepared, options);
    return svgDocument(prepared, writer, writer.layer(node));
  } finally {
    paths.dispose();
  }
}

export async function exportSvg(
  source: DxhDocument,
  nodeId: NodeId,
  options: SvgExportOptions,
): Promise<string | null> {
  const { canvasKit } = await loadRenderResources();
  if (options.outlineText) await prepareOutlines(layerTree(source, nodeId));
  return buildSvg(canvasKit, source, nodeId, options);
}
