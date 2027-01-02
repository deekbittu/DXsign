// The layers a connector is drawn with, worked out from its line: the line itself, an
// arrowhead at each end that has one, and the label on a small white chip in the middle.
// Their IDs come from the connector's ID, so rebuilding them gives the same layers.
import type { Point } from '../../document/geometry/matrix';
import { unionRects, type Rect } from '../../document/geometry/rect';
import { flattenPath, mapPaths, pathsBounds } from '../../document/geometry/vectorGeometry';
import {
  createRectangle,
  createText,
  defaultBaseFields,
  solidPaint,
  solidStroke,
} from '../../document/nodes/createNode';
import type {
  DxhNode,
  GroupNode,
  TextNode,
  VectorNode,
  VectorPath,
} from '../../document/nodes/nodeTypes';
import { measureText } from '../../document/nodes/textFit';
import { messages } from '../../ui/messages';
import type { ConnectorInfo } from '../model/boardTypes';

// Mid gray reads on both the dark and the light canvas.
export const CONNECTOR_COLOR = '#8a8a8a';
const LABEL_TEXT_COLOR = '#1f1f1f';
const LINE_WEIGHT = 2;
const ARROW_LENGTH = 12;
const ARROW_HALF_WIDTH = 6;
const LABEL_SIZE = 14;
const LABEL_PADDING = 4;
const LABEL_RADIUS = 4;
/** Letter width as a share of the size, used before fonts are ready. */
const LABEL_LETTER_SHARE = 0.6;
const HALF = 0.5;
const text = messages.whiteboard;

export type PartRole = 'line' | 'start' | 'end' | 'chip' | 'label';

export function partId(groupId: string, role: PartRole): string {
  return `${groupId}_${role}`;
}

function vectorPart(
  id: string,
  groupId: string,
  name: string,
  path: VectorPath,
  box: Rect,
): VectorNode {
  const local = mapPaths([path], (point) => ({ x: point.x - box.x, y: point.y - box.y }));
  return {
    id,
    name,
    parentId: groupId,
    ...box,
    ...defaultBaseFields(null),
    type: 'vector',
    paths: local,
    fillRule: 'nonzero',
  };
}

function boxOf(path: VectorPath): Rect {
  const box = pathsBounds([path]) ?? { x: 0, y: 0, width: 0, height: 0 };
  return { ...box, width: Math.max(box.width, 1), height: Math.max(box.height, 1) };
}

/** A filled triangle with its tip on `tip`, pointing away from `from`. */
function arrowPath(tip: Point, from: Point): VectorPath {
  const length = Math.hypot(tip.x - from.x, tip.y - from.y) || 1;
  const ux = (tip.x - from.x) / length;
  const uy = (tip.y - from.y) / length;
  const baseX = tip.x - ux * ARROW_LENGTH;
  const baseY = tip.y - uy * ARROW_LENGTH;
  return {
    closed: true,
    points: [
      { x: tip.x, y: tip.y },
      { x: baseX - uy * ARROW_HALF_WIDTH, y: baseY + ux * ARROW_HALF_WIDTH },
      { x: baseX + uy * ARROW_HALF_WIDTH, y: baseY - ux * ARROW_HALF_WIDTH },
    ],
  };
}

/** The point the line comes from as it reaches its `which` end (a handle or a point). */
function approach(path: VectorPath, which: 'start' | 'end'): { tip: Point; from: Point } {
  const points = path.points;
  const first = points[0] ?? { x: 0, y: 0 };
  const last = points[points.length - 1] ?? first;
  if (which === 'start') {
    return { tip: first, from: first.handleOut ?? points[1] ?? last };
  }
  return { tip: last, from: last.handleIn ?? points[points.length - 2] ?? first };
}

/** The point halfway along the line. */
function midpoint(path: VectorPath): Point {
  const outline = flattenPath(path);
  const lengths = outline.slice(1).map((point, index) => {
    const previous = outline[index] ?? point;
    return Math.hypot(point.x - previous.x, point.y - previous.y);
  });
  let remaining = lengths.reduce((sum, length) => sum + length, 0) * HALF;
  for (let index = 0; index < lengths.length; index += 1) {
    const length = lengths[index] ?? 0;
    const a = outline[index];
    const b = outline[index + 1];
    if (a && b && remaining <= length) {
      const share = length === 0 ? 0 : remaining / length;
      return { x: a.x + (b.x - a.x) * share, y: a.y + (b.y - a.y) * share };
    }
    remaining -= length;
  }
  return outline[0] ?? { x: 0, y: 0 };
}

function labelParts(groupId: string, label: string, center: Point): DxhNode[] {
  const base = createText({ parentId: groupId, x: 0, y: 0, width: 1, height: 1 }, 'auto-width');
  const sized: TextNode = {
    ...base,
    fontSize: LABEL_SIZE,
    characters: label,
    fills: [solidPaint(LABEL_TEXT_COLOR)],
  };
  const measured = measureText(sized, null) ?? {
    width: label.length * LABEL_SIZE * LABEL_LETTER_SHARE,
    height: LABEL_SIZE / LABEL_LETTER_SHARE,
  };
  const textBox = {
    x: center.x - measured.width * HALF,
    y: center.y - measured.height * HALF,
    width: measured.width,
    height: measured.height,
  };
  const chipBox = {
    x: textBox.x - LABEL_PADDING,
    y: textBox.y - LABEL_PADDING,
    width: textBox.width + LABEL_PADDING * 2,
    height: textBox.height + LABEL_PADDING * 2,
  };
  const chip = {
    ...createRectangle({ parentId: groupId, ...chipBox }, text.connectorLabelName),
    id: partId(groupId, 'chip'),
    cornerRadius: LABEL_RADIUS,
    fills: [solidPaint('#ffffff')],
  };
  return [
    chip,
    { ...sized, ...textBox, id: partId(groupId, 'label'), name: text.connectorLabelName },
  ];
}

/** The connector's layers in page coordinates, before they are moved into the group. */
function pageParts(group: GroupNode, info: ConnectorInfo, path: VectorPath): DxhNode[] {
  const line = {
    ...vectorPart(partId(group.id, 'line'), group.id, text.connectorLineName, path, boxOf(path)),
    strokes: [{ ...solidStroke(CONNECTOR_COLOR, LINE_WEIGHT), align: 'center' as const }],
  };
  const parts: DxhNode[] = [line];
  for (const which of ['start', 'end'] as const) {
    if (which === 'start' ? !info.startArrow : !info.endArrow) continue;
    const { tip, from } = approach(path, which);
    const arrow = arrowPath(tip, from);
    parts.push({
      ...vectorPart(partId(group.id, which), group.id, text.arrowheadName, arrow, boxOf(arrow)),
      fills: [solidPaint(CONNECTOR_COLOR)],
    });
  }
  if (info.label.trim() !== '') parts.push(...labelParts(group.id, info.label, midpoint(path)));
  return parts;
}

/** The connector group placed around its layers, and the layers in the group's box. */
export function connectorParts(
  group: GroupNode,
  info: ConnectorInfo,
  path: VectorPath,
): { group: GroupNode; parts: DxhNode[] } {
  const parts = pageParts(group, info, path);
  const box = unionRects(parts) ?? boxOf(path);
  const placed = parts.map((part) => ({ ...part, x: part.x - box.x, y: part.y - box.y }));
  return {
    group: {
      ...group,
      ...box,
      rotation: 0,
      connector: info,
      childIds: placed.map((part) => part.id),
    },
    parts: placed,
  };
}
