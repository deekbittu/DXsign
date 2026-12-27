// Exports one layer and its children as a one-page vector PDF with pdf-lib (MIT): shapes
// and outlined text become PDF paths, frame clipping and masks become clip paths. Looks
// PDF has no simple vector form for (gradients, images, shadows, blurs, blend modes) are
// drawn as a 2x picture of that layer alone, in place. 1 pixel is 1 PDF point.
import type { CanvasKit } from 'canvaskit-wasm';
import {
  concatTransformationMatrix,
  drawObject,
  popGraphicsState,
  PDFDocument,
  pushGraphicsState,
  type PDFOperator,
  type PDFPage,
} from 'pdf-lib';
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, NodeId } from '../../document/nodes/nodeTypes';
import { toSkMatrix } from '../../render/draw/paintColor';
import { ExportResources } from '../../render/exportResources';
import { buildExportScene, layerTree, type ExportScene } from '../../render/exportScene';
import { loadRenderResources } from '../../render/loadRenderResources';
import { prepareOutlines, textOutlinePath } from '../../render/text/textOutline';
import { clipTo, hasVectorLook, vectorLook, type PagePath } from './pdfLook';

/** Scale of the pictures drawn for looks PDF can't draw as vectors. */
const RASTER_SCALE = 2;

class PdfWriter {
  readonly operators: PDFOperator[] = [];
  private readonly states = new Map<string, ReturnType<PDFPage['node']['newExtGState']>>();

  constructor(
    private readonly pdf: PDFDocument,
    private readonly page: PDFPage,
    private readonly resources: ExportResources,
    private readonly prepared: ExportScene,
  ) {}

  private readonly alpha = (fillAlpha: number, strokeAlpha: number) => {
    const key = `${String(fillAlpha)}/${String(strokeAlpha)}`;
    const cached = this.states.get(key);
    if (cached) return cached;
    const dict = this.pdf.context.obj({ Type: 'ExtGState', ca: fillAlpha, CA: strokeAlpha });
    const name = this.page.node.newExtGState('GS', dict);
    this.states.set(key, name);
    return name;
  };

  /** The layer's outline (or its letters) in page coordinates. */
  private pagePath(node: DxhNode): PagePath | null {
    const item = this.prepared.scene.get(node.id);
    if (!item) return null;
    const { canvasKit } = this.resources;
    const textData = node.type === 'text' ? textOutlinePath(node) : null;
    if (node.type === 'text' && textData === null) return null;
    const own =
      textData !== null
        ? canvasKit.Path.MakeFromSVGString(textData)
        : this.resources.paths.get(node);
    if (!own) return null;
    const builder = new canvasKit.PathBuilder();
    builder.addPath(own, toSkMatrix(item.matrix));
    const placed = builder.detachAndDelete();
    const pathData = placed.toSVGString();
    placed.delete();
    if (textData !== null) own.delete();
    return { pathData, evenOdd: node.type === 'vector' && node.fillRule === 'evenodd' };
  }

  private async ownLook(node: DxhNode, opacity: number): Promise<void> {
    const path = hasVectorLook(node) ? this.pagePath(node) : null;
    if (path) {
      this.operators.push(...vectorLook(node, path, opacity, this.alpha, this.prepared.area));
      return;
    }
    const item = this.prepared.scene.get(node.id);
    const area = item?.paintBounds;
    const bytes =
      item && area ? this.resources.rasterItem(item, opacity, area, RASTER_SCALE) : null;
    if (!bytes || !area) return;
    const image = await this.pdf.embedPng(bytes);
    const name = this.page.node.newXObject('Image', image.ref);
    this.operators.push(
      pushGraphicsState(),
      concatTransformationMatrix(area.width, 0, 0, -area.height, area.x, area.y + area.height),
      drawObject(name),
      popGraphicsState(),
    );
  }

  private async children(ids: readonly NodeId[], opacity: number): Promise<void> {
    let masked = false;
    for (const id of ids) {
      const child = this.prepared.document.nodes[id];
      if (!child?.visible) continue;
      if (child.isMask !== true) {
        await this.layer(child, opacity);
        continue;
      }
      const path = this.pagePath(child);
      if (masked) this.operators.push(popGraphicsState());
      this.operators.push(pushGraphicsState(), ...(path ? clipTo(path) : []));
      masked = true;
    }
    if (masked) this.operators.push(popGraphicsState());
  }

  async layer(node: DxhNode, inherited: number): Promise<void> {
    const opacity = inherited * node.opacity;
    if (node.type === 'group') {
      await this.children(node.childIds, opacity);
      return;
    }
    await this.ownLook(node, opacity);
    if (node.type !== 'frame') return;
    const path = node.clipContent ? this.pagePath(node) : null;
    if (path) this.operators.push(pushGraphicsState(), ...clipTo(path));
    await this.children(node.childIds, opacity);
    if (path) this.operators.push(popGraphicsState());
  }
}

/** Builds the PDF bytes with CanvasKit already loaded (also used by tests). */
export async function buildPdf(
  canvasKit: CanvasKit,
  source: DxhDocument,
  nodeId: NodeId,
): Promise<Uint8Array | null> {
  const prepared = buildExportScene(source, nodeId);
  const node = prepared?.document.nodes[nodeId];
  if (!prepared || !node) return null;
  const { area } = prepared;
  const pdf = await PDFDocument.create();
  pdf.setCreator('DXH Studio');
  pdf.setTitle(node.name);
  const page = pdf.addPage([Math.max(1, area.width), Math.max(1, area.height)]);
  const resources = new ExportResources(canvasKit, prepared.document.assets);
  try {
    const writer = new PdfWriter(pdf, page, resources, prepared);
    writer.operators.push(concatTransformationMatrix(1, 0, 0, -1, -area.x, area.y + area.height));
    await writer.layer(node, 1);
    page.pushOperators(pushGraphicsState(), ...writer.operators, popGraphicsState());
  } finally {
    resources.dispose();
  }
  return pdf.save();
}

export async function exportPdf(source: DxhDocument, nodeId: NodeId): Promise<Uint8Array | null> {
  const { canvasKit } = await loadRenderResources();
  await prepareOutlines(layerTree(source, nodeId));
  return buildPdf(canvasKit, source, nodeId);
}
