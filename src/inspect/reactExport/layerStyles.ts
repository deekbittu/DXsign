// CSS for one layer of an exported screen: the same declarations as the Code section,
// plus where the layer sits. Children of Auto Layout frames flow as flex items (fill and
// hug sizing become flex rules); other children are placed absolutely inside their frame.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, FrameNode } from '../../document/nodes/nodeTypes';
import { isContainer } from '../../document/nodes/nodeTypes';
import { codeNumber } from '../code/codeShared';
import { cssDeclarations, type Declaration } from '../code/cssCode';

export interface CssRule {
  readonly className: string;
  readonly declarations: readonly Declaration[];
}

const PLACEHOLDER_IMAGE = 'url("image.png")';

/** Where an image asset is served in the exported project. */
export function assetPath(document: DxhDocument, assetId: string): string {
  const mime = document.assets[assetId]?.mimeType ?? 'image/png';
  const ending = mime.split('/')[1]?.replace('jpeg', 'jpg').replace('svg+xml', 'svg') ?? 'png';
  return `/assets/${assetId}.${ending}`;
}

function withImages(document: DxhDocument, node: DxhNode, declarations: Declaration[]) {
  const image = node.fills.find((paint) => paint.type === 'image' && paint.visible);
  if (image?.type !== 'image') return declarations;
  const url = `url("${assetPath(document, image.assetId)}")`;
  const fit = image.scaleMode === 'fit' ? 'contain' : image.scaleMode === 'tile' ? 'auto' : 'cover';
  return [
    ...declarations.map(([property, value]): Declaration => [
      property,
      value.replace(PLACEHOLDER_IMAGE, url),
    ]),
    ['background-size', fit],
    ['background-position', 'center'],
  ] satisfies Declaration[];
}

function px(value: number): string {
  return `${codeNumber(value)}px`;
}

/** Flex item rules for a child of an Auto Layout frame. */
function flowDeclarations(
  node: DxhNode,
  parent: FrameNode,
): { drop: Set<string>; add: Declaration[] } {
  const drop = new Set<string>();
  const add: Declaration[] = [
    ['position', 'relative'],
    ['flex-shrink', '0'],
  ];
  const sizing = node.layoutSizing;
  const row = parent.autoLayout?.direction === 'horizontal';
  for (const axis of ['horizontal', 'vertical'] as const) {
    const mode = sizing?.[axis];
    const property = axis === 'horizontal' ? 'width' : 'height';
    if (mode === 'hug') drop.add(property);
    if (mode !== 'fill') continue;
    drop.add(property);
    const alongMainAxis = (axis === 'horizontal') === row;
    add.push(alongMainAxis ? ['flex', '1 1 0'] : ['align-self', 'stretch']);
  }
  return { drop, add };
}

function placedDeclarations(node: DxhNode, parent: DxhNode): Declaration[] {
  // Layers in a group use the frame's coordinates, like the group itself.
  const originX = parent.type === 'group' ? parent.x : 0;
  const originY = parent.type === 'group' ? parent.y : 0;
  return [
    ['position', 'absolute'],
    ['left', px(node.x - originX)],
    ['top', px(node.y - originY)],
  ];
}

function textDeclarations(node: DxhNode): { drop: Set<string>; add: Declaration[] } {
  if (node.type !== 'text') return { drop: new Set(), add: [] };
  const add: Declaration[] = [
    ['margin', '0'],
    ['white-space', 'pre-wrap'],
  ];
  if (node.sizing === 'auto-width')
    return { drop: new Set(['width', 'height']), add: [...add, ['white-space', 'pre']] };
  if (node.sizing === 'auto-height') return { drop: new Set(['height']), add };
  return { drop: new Set(), add };
}

/** The layer's declarations in the exported page; `parent` is null for the screen itself. */
export function layerDeclarations(
  document: DxhDocument,
  node: DxhNode,
  parent: DxhNode | null,
): Declaration[] {
  const base = withImages(document, node, cssDeclarations(document, node, 'px'));
  const text = textDeclarations(node);
  let drop = text.drop;
  let place: Declaration[];
  if (parent?.type === 'frame' && parent.autoLayout) {
    const flow = flowDeclarations(node, parent);
    drop = new Set([...drop, ...flow.drop]);
    place = flow.add;
  } else if (parent) {
    place = placedDeclarations(node, parent);
  } else {
    place = [
      ['position', 'relative'],
      ['margin', '0 auto'],
    ];
  }
  const anchors =
    isContainer(node) && place.length === 0 ? [['position', 'relative'] as Declaration] : [];
  const clips =
    node.type === 'frame' && node.clipContent ? [['overflow', 'hidden'] as Declaration] : [];
  const kept = base.filter(([property]) => !drop.has(property));
  const lastWins = new Map<string, string>();
  for (const [property, value] of [...place, ...anchors, ...kept, ...text.add, ...clips]) {
    lastWins.set(property, value);
  }
  return [...lastWins.entries()];
}

export function cssText(rules: readonly CssRule[]): string {
  return rules
    .map((rule) => {
      const body = rule.declarations.map(([property, value]) => `  ${property}: ${value};`);
      return `.${rule.className} {\n${body.join('\n')}\n}`;
    })
    .join('\n\n');
}
