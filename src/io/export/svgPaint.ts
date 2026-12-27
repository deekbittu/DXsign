// Writes one layer's look as SVG elements in its own box: a path per visible fill, then
// strokes (centered as SVG draws them, inside by clipping to the outline, outside by
// masking the inside away), with the layer's shadows and blur as a filter.
import type { DxhAsset } from '../../document/documentModel';
import type { DxhNode, Paint, Stroke } from '../../document/nodes/nodeTypes';
import { num, type SvgDefs } from './svgDefs';

export interface ShapeMarkup {
  /** SVG path data of the outline in the layer's own box. */
  readonly pathData: string;
  readonly evenOdd: boolean;
}

const STROKE_DOUBLE = 2;

/** The SVG fill for a paint: a color, or a gradient or image pattern in the defs. */
export function fillValue(
  defs: SvgDefs,
  paint: Paint,
  node: DxhNode,
  assets: Readonly<Record<string, DxhAsset>>,
): string | null {
  if (paint.type === 'solid') return paint.color;
  if (paint.type === 'image') {
    const id = defs.pattern(paint, assets[paint.assetId], node.width, node.height);
    return id ? `url(#${id})` : null;
  }
  return `url(#${defs.gradient(paint, node.width, node.height)})`;
}

function fillPaths(
  defs: SvgDefs,
  node: DxhNode,
  shape: ShapeMarkup,
  assets: Readonly<Record<string, DxhAsset>>,
): string {
  if (node.type === 'line') return '';
  const rule = shape.evenOdd ? ' fill-rule="evenodd"' : '';
  return node.fills
    .filter((paint) => paint.visible)
    .map((paint) => {
      const fill = fillValue(defs, paint, node, assets);
      if (!fill) return '';
      const opacity = paint.opacity < 1 ? ` fill-opacity="${num(paint.opacity)}"` : '';
      return `<path d="${shape.pathData}" fill="${fill}"${opacity}${rule}/>`;
    })
    .join('');
}

function strokePath(defs: SvgDefs, node: DxhNode, shape: ShapeMarkup, stroke: Stroke): string {
  const open = node.type === 'line' || stroke.align === 'center';
  const width = open ? stroke.weight : stroke.weight * STROKE_DOUBLE;
  const opacity = stroke.opacity < 1 ? ` stroke-opacity="${num(stroke.opacity)}"` : '';
  const path = `<path d="${shape.pathData}" fill="none" stroke="${stroke.color}" stroke-width="${num(width)}"${opacity}/>`;
  if (open) return path;
  if (stroke.align === 'inside')
    return `<g clip-path="url(#${defs.clip(shape.pathData, '')})">${path}</g>`;
  return `<g mask="url(#${defs.outsideMask(shape.pathData, node, stroke.weight)})">${path}</g>`;
}

/** The layer's fills and strokes, with its effects, opacity and blend mode. */
export function layerMarkup(
  defs: SvgDefs,
  node: DxhNode,
  shape: ShapeMarkup,
  assets: Readonly<Record<string, DxhAsset>>,
): string {
  const strokes = node.strokes
    .filter((stroke) => stroke.visible && stroke.weight > 0)
    .map((stroke) => strokePath(defs, node, shape, stroke))
    .join('');
  return fillPaths(defs, node, shape, assets) + strokes;
}

/** Attributes for a layer's wrapping <g>: opacity, blend mode and effects filter. */
export function layerAttributes(defs: SvgDefs, node: DxhNode, opacity: number): string {
  const parts: string[] = [];
  if (opacity < 1) parts.push(`opacity="${num(opacity)}"`);
  if (node.blendMode !== 'normal') parts.push(`style="mix-blend-mode:${node.blendMode}"`);
  const filter = defs.filter(node.effects);
  if (filter) parts.push(`filter="url(#${filter})"`);
  return parts.length > 0 ? ` ${parts.join(' ')}` : '';
}
