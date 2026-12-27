// Builds DXH layers from SVG elements that are attached to the page (so computed styles
// and transforms are known): vectors from shapes, text layers from <text>, image
// rectangles from embedded <image>. Keeps track of what had to change for the report.
import type { CanvasKit } from 'canvaskit-wasm';
import { createId } from '../../document/createId';
import type { DxhAsset } from '../../document/documentModel';
import { applyToPoint, type Matrix } from '../../document/geometry/matrix';
import { rectFromPoints, type Rect } from '../../document/geometry/rect';
import { mapPaths, parseSvgPath, pathsBounds } from '../../document/geometry/vectorGeometry';
import { createRectangle, createText, defaultBaseFields } from '../../document/nodes/createNode';
import type { DxhNode, Paint, Stroke, TextNode, VectorNode } from '../../document/nodes/nodeTypes';
import { FALLBACK_FAMILY, hasFamily } from '../../render/text/fontLibrary';
import { messages } from '../../ui/messages';
import { readPaint } from './svgPaint';
import { SHAPE_ELEMENTS, shapePathData } from './svgShapes';

const DATA_IMAGE = /^data:(image\/(?:png|jpeg|webp));base64,(.+)$/s;
const XLINK = 'http://www.w3.org/1999/xlink';
const DEFAULT_WEIGHT = 400;
const LAYER_NAME_LENGTH = 40;
const report = messages.exchange.reportItems;
const partNames: Readonly<Record<string, string>> = messages.exchange.svgPartNames;

const ctmOf = (element: Element): Matrix => {
  const m = (element as SVGGraphicsElement).getCTM();
  return m ? [m.a, m.b, m.c, m.d, m.e, m.f] : [1, 0, 0, 1, 0, 0];
};
const scaleOf = ([a, b, c, d]: Matrix) => Math.sqrt(Math.abs(a * d - b * c));
const boxOnFrame = (matrix: Matrix, box: Rect): Rect =>
  rectFromPoints(
    [
      { x: box.x, y: box.y },
      { x: box.x + box.width, y: box.y },
      { x: box.x, y: box.y + box.height },
      { x: box.x + box.width, y: box.y + box.height },
    ].map((point) => applyToPoint(matrix, point)),
  );

export class SvgLayerBuilder {
  readonly nodes: DxhNode[] = [];
  readonly assets: DxhAsset[] = [];
  private simplifiedGradients = 0;
  private readonly unsupported = new Set<string>();
  private readonly substitutedFonts = new Set<string>();

  constructor(
    private readonly canvasKit: CanvasKit,
    private readonly root: Element,
    private readonly parentId: string,
  ) {}

  private paint(value: string, opacity: number): Paint | null {
    const result = readPaint(this.root, value, opacity);
    if (result.simplified) this.simplifiedGradients += 1;
    return result.paint;
  }

  /** Notes effects that the import can't keep: filters, clip paths and masks. */
  noteEffects(element: Element, style: CSSStyleDeclaration): void {
    if (style.filter && style.filter !== 'none') this.unsupported.add('filter');
    if (style.clipPath && style.clipPath !== 'none') this.unsupported.add('clip-path');
    if (style.mask && style.mask !== 'none' && element.localName !== 'mask')
      this.unsupported.add('mask');
  }

  add(element: SVGElement, style: CSSStyleDeclaration, opacity: number): void {
    if (SHAPE_ELEMENTS.has(element.localName)) this.addVector(element, style, opacity);
    else if (element.localName === 'text') this.addText(element, style, opacity);
    else if (element.localName === 'image') this.addImage(element, opacity);
    else this.unsupported.add(element.localName);
  }

  private stroke(style: CSSStyleDeclaration, scale: number): Stroke[] {
    const paint = this.paint(style.stroke, Number.parseFloat(style.strokeOpacity || '1'));
    const weight = Number.parseFloat(style.strokeWidth || '1') * scale;
    if (!paint || weight <= 0) return [];
    const color =
      paint.type === 'solid' ? paint.color : paint.type === 'image' ? null : paint.stops[0]?.color;
    if (!color) return [];
    if (paint.type !== 'solid') this.simplifiedGradients += 1;
    return [{ color, opacity: paint.opacity, visible: true, weight, align: 'center' }];
  }

  private framePaths(element: SVGElement, matrix: Matrix) {
    const path = this.canvasKit.Path.MakeFromSVGString(shapePathData(element));
    if (!path) return [];
    const builder = new this.canvasKit.PathBuilder();
    const [a, b, c, d, e, f] = matrix;
    builder.addPath(path, [a, c, e, b, d, f, 0, 0, 1]);
    path.delete();
    const placed = builder.detachAndDelete();
    const data = placed.toSVGString();
    placed.delete();
    return parseSvgPath(data);
  }

  private addVector(element: SVGElement, style: CSSStyleDeclaration, opacity: number): void {
    const matrix = ctmOf(element);
    const paths = this.framePaths(element, matrix);
    const box = pathsBounds(paths);
    if (!box) return;
    const fill =
      element.localName === 'line'
        ? null
        : this.paint(style.fill, Number.parseFloat(style.fillOpacity || '1'));
    const node: VectorNode = {
      id: createId('node'),
      type: 'vector',
      name: element.id || messages.layers.defaultNames.vector,
      parentId: this.parentId,
      ...box,
      width: Math.max(box.width, 1),
      height: Math.max(box.height, 1),
      ...defaultBaseFields(null),
      opacity,
      fills: fill ? [fill] : [],
      strokes: this.stroke(style, scaleOf(matrix)),
      paths: mapPaths(paths, (point) => ({ x: point.x - box.x, y: point.y - box.y })),
      fillRule: style.fillRule === 'evenodd' ? 'evenodd' : 'nonzero',
    };
    this.nodes.push(node);
  }

  private fontFamily(style: CSSStyleDeclaration): string {
    const family = (style.fontFamily.split(',')[0] ?? '').trim().replace(/^["']|["']$/g, '');
    if (family && hasFamily(family)) return family;
    if (family) this.substitutedFonts.add(family);
    return FALLBACK_FAMILY;
  }

  private addText(element: SVGElement, style: CSSStyleDeclaration, opacity: number): void {
    const characters = element.textContent.replace(/\s+/g, ' ').trim();
    if (!characters) return;
    const matrix = ctmOf(element);
    const box = boxOnFrame(matrix, (element as SVGGraphicsElement).getBBox());
    const fill = this.paint(style.fill, Number.parseFloat(style.fillOpacity || '1'));
    const node: TextNode = {
      ...createText({ parentId: this.parentId, ...box }, 'auto-width'),
      name: characters.slice(0, LAYER_NAME_LENGTH),
      characters,
      fontFamily: this.fontFamily(style),
      fontSize: Number.parseFloat(style.fontSize) * scaleOf(matrix),
      fontWeight: Number.parseInt(style.fontWeight, 10) || DEFAULT_WEIGHT,
      italic: style.fontStyle === 'italic',
      opacity,
      fills: fill ? [fill] : [],
    };
    this.nodes.push(node);
  }

  private addImage(element: SVGElement, opacity: number): void {
    const href = element.getAttribute('href') ?? element.getAttributeNS(XLINK, 'href') ?? '';
    const match = DATA_IMAGE.exec(href.trim());
    const [, mimeType, data] = match ?? [];
    if (!mimeType || !data) {
      this.unsupported.add('linked image');
      return;
    }
    const box = boxOnFrame(ctmOf(element), (element as SVGGraphicsElement).getBBox());
    const asset = {
      id: createId('asset'),
      name: element.id || 'Image',
      mimeType,
      data: data.replace(/\s+/g, ''),
    };
    this.assets.push(asset);
    const rectangle = createRectangle({ parentId: this.parentId, ...box }, asset.name);
    const fill = {
      type: 'image',
      assetId: asset.id,
      scaleMode: 'fit',
      opacity: 1,
      visible: true,
    } as const;
    this.nodes.push({ ...rectangle, opacity, fills: [fill] });
  }

  report(): string[] {
    const notes: string[] = [];
    if (this.simplifiedGradients > 0) notes.push(report.gradientAsColor(this.simplifiedGradients));
    if (this.unsupported.size > 0) {
      const names = [...this.unsupported].map((part) => partNames[part] ?? `<${part}>`);
      notes.push(report.unsupportedElement([...new Set(names)].join(', ')));
    }
    if (this.substitutedFonts.size > 0)
      notes.push(report.fontSubstituted([...this.substitutedFonts].join(', ')));
    return notes;
  }
}
