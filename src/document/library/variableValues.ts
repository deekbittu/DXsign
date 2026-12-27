// Reading variables: which mode applies to a layer (the nearest frame that picks one, or
// the default), a variable's value in that mode, and copying a value into the layer field
// it drives.
import type { DxhDocument } from '../documentModel';
import type { DxhNode } from '../nodes/nodeTypes';
import { solidPaint } from '../nodes/createNode';
import type { BindableField, DxhVariable, ModeId } from './libraryTypes';

/** The mode for this layer: the nearest frame (itself included) with one, else the default. */
export function modeFor(document: DxhDocument, node: DxhNode): ModeId | undefined {
  for (
    let current: DxhNode | undefined = node;
    current;
    current = document.nodes[current.parentId]
  ) {
    if (current.type === 'frame' && current.variableModeId) return current.variableModeId;
  }
  return document.variables.modes[0]?.id;
}

/** The value in this mode, or in the first mode that has one. */
export function variableValue(
  variable: DxhVariable,
  modeId: ModeId | undefined,
): string | number | undefined {
  if (modeId !== undefined && modeId in variable.values) return variable.values[modeId];
  return Object.values(variable.values)[0];
}

/** The field's current value on the layer, in the form a variable holds. */
export function fieldValue(node: DxhNode, field: BindableField): string | number | undefined {
  switch (field) {
    case 'fill': {
      const first = node.fills[0];
      return first?.type === 'solid' ? first.color : undefined;
    }
    case 'stroke':
      return node.strokes[0]?.color;
    case 'opacity':
      return node.opacity;
    case 'cornerRadius':
      return 'cornerRadius' in node ? node.cornerRadius : undefined;
    case 'width':
      return node.width;
    case 'height':
      return node.height;
    case 'gap':
      return node.type === 'frame' ? node.autoLayout?.gap : undefined;
    default:
      return node.type === 'frame' ? node.autoLayout?.padding.top : undefined;
  }
}

function withColor(node: DxhNode, field: 'fill' | 'stroke', color: string): DxhNode {
  if (field === 'fill') {
    const [first, ...rest] = node.fills;
    const fill = first?.type === 'solid' ? { ...first, color } : solidPaint(color);
    return { ...node, fills: [fill, ...rest] };
  }
  const [first, ...rest] = node.strokes;
  return first ? { ...node, strokes: [{ ...first, color }, ...rest] } : node;
}

function withNumber(node: DxhNode, field: BindableField, value: number): DxhNode {
  if (field === 'opacity') return { ...node, opacity: value };
  if (field === 'width') return { ...node, width: value };
  if (field === 'height') return { ...node, height: value };
  if (field === 'cornerRadius')
    return 'cornerRadius' in node ? { ...node, cornerRadius: value } : node;
  if (node.type !== 'frame' || !node.autoLayout) return node;
  if (field === 'gap') return { ...node, autoLayout: { ...node.autoLayout, gap: value } };
  const padding = { top: value, right: value, bottom: value, left: value };
  return { ...node, autoLayout: { ...node.autoLayout, padding } };
}

/** The layer with `value` copied into `field`. Values of the wrong kind are ignored. */
export function withFieldValue(
  node: DxhNode,
  field: BindableField,
  value: string | number,
): DxhNode {
  if (field === 'fill' || field === 'stroke') {
    return typeof value === 'string' ? withColor(node, field, value) : node;
  }
  return typeof value === 'number' ? withNumber(node, field, value) : node;
}
