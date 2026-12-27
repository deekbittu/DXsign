// Commands that turn Auto Layout on and off: on an existing frame, or by wrapping the
// selected layers in a new Auto Layout frame. The direction and gap are guessed from how
// the layers are already arranged, so turning it on moves them as little as possible.
import { messages } from '../../ui/messages';
import type { Command } from '../commands/command';
import { editCommand } from '../commands/editCommand';
import { groupLayers, siblingsInOrder } from '../commands/layerCommands';
import type { DxhDocument } from '../documentModel';
import { createFrame } from '../nodes/createNode';
import type { AutoLayout, DxhNode, FrameNode, LayoutSizing, NodeId } from '../nodes/nodeTypes';

export const DEFAULT_GAP = 10;
const NO_PADDING = { top: 0, right: 0, bottom: 0, left: 0 } as const;
const HUG: LayoutSizing = { horizontal: 'hug', vertical: 'hug' };

export function defaultAutoLayout(
  direction: AutoLayout['direction'],
  gap = DEFAULT_GAP,
): AutoLayout {
  return {
    direction,
    gap,
    padding: NO_PADDING,
    wrap: false,
    primaryAlign: 'start',
    counterAlign: 'start',
  };
}

/** Wider spread than tall means a row. The gap is the average space between neighbors. */
export function guessAutoLayout(nodes: readonly DxhNode[]): AutoLayout {
  if (nodes.length < 2) return defaultAutoLayout('vertical');
  const left = Math.min(...nodes.map((node) => node.x));
  const right = Math.max(...nodes.map((node) => node.x + node.width));
  const top = Math.min(...nodes.map((node) => node.y));
  const bottom = Math.max(...nodes.map((node) => node.y + node.height));
  const horizontal = right - left >= bottom - top;
  const used = nodes.reduce((sum, node) => sum + (horizontal ? node.width : node.height), 0);
  const span = horizontal ? right - left : bottom - top;
  const gap = Math.max(0, Math.round((span - used) / (nodes.length - 1)));
  return defaultAutoLayout(horizontal ? 'horizontal' : 'vertical', gap);
}

/** Child order follows position, so the layout keeps the order people see. */
function sortedChildIds(
  document: DxhDocument,
  ids: readonly NodeId[],
  layout: AutoLayout,
): NodeId[] {
  const key = (id: NodeId) => {
    const node = document.nodes[id];
    if (!node) return 0;
    return layout.direction === 'horizontal' ? node.x : node.y;
  };
  return [...ids].sort((a, b) => key(a) - key(b));
}

function withLayout(
  document: DxhDocument,
  frame: FrameNode,
  layout: AutoLayout,
  sizing?: LayoutSizing,
): DxhDocument {
  const next: FrameNode = {
    ...frame,
    autoLayout: layout,
    childIds: sortedChildIds(document, frame.childIds, layout),
    ...(sizing ? { layoutSizing: sizing } : {}),
  };
  return { ...document, nodes: { ...document.nodes, [frame.id]: next } };
}

export function addAutoLayoutCommand(frameId: NodeId): Command {
  return editCommand(messages.commands.addAutoLayout, (document) => {
    const frame = document.nodes[frameId];
    if (frame?.type !== 'frame' || frame.autoLayout) return document;
    const children = frame.childIds.flatMap((id) => document.nodes[id] ?? []);
    return withLayout(document, frame, guessAutoLayout(children));
  });
}

/** Wraps sibling layers in a new frame without a fill, fitted around them. */
export function wrapInFrame(
  document: DxhDocument,
  ids: readonly NodeId[],
  frameId: NodeId,
): DxhDocument {
  const grouped = groupLayers(document, siblingsInOrder(document, ids), frameId);
  const group = grouped.nodes[frameId];
  if (group?.type !== 'group') return document;
  const { parentId, x, y, width, height } = group;
  const frame: FrameNode = {
    ...createFrame({ parentId, x, y, width, height }),
    id: frameId,
    fills: [],
    clipContent: false,
    childIds: group.childIds,
  };
  return { ...grouped, nodes: { ...grouped.nodes, [frameId]: frame } };
}

/** Wraps sibling layers in a new hugging Auto Layout frame without a fill. */
export function wrapInAutoLayoutCommand(ids: readonly NodeId[], frameId: NodeId): Command {
  return editCommand(messages.commands.addAutoLayout, (document) => {
    const members = siblingsInOrder(document, ids);
    const layout = guessAutoLayout(members.flatMap((id) => document.nodes[id] ?? []));
    const wrapped = wrapInFrame(document, members, frameId);
    const frame = wrapped.nodes[frameId];
    if (frame?.type !== 'frame') return document;
    return withLayout(wrapped, frame, layout, HUG);
  });
}

function fixedSizing(node: DxhNode): DxhNode {
  const sizing = node.layoutSizing;
  if (!sizing || (sizing.horizontal === 'fixed' && sizing.vertical === 'fixed')) return node;
  const fixed = (mode: string) => (mode === 'fill' ? 'fixed' : mode);
  return {
    ...node,
    layoutSizing: {
      horizontal: fixed(sizing.horizontal),
      vertical: fixed(sizing.vertical),
    } as LayoutSizing,
  };
}

/** Children stay where they are; hug becomes fixed, and children stop filling. */
export function removeAutoLayoutCommand(frameId: NodeId): Command {
  return editCommand(messages.commands.removeAutoLayout, (document) => {
    const frame = document.nodes[frameId];
    if (frame?.type !== 'frame' || !frame.autoLayout) return document;
    const nodes = { ...document.nodes };
    const plain = { ...frame };
    Reflect.deleteProperty(plain, 'autoLayout');
    Reflect.deleteProperty(plain, 'layoutSizing');
    nodes[frameId] = plain;
    for (const id of frame.childIds) {
      const child = nodes[id];
      if (child) nodes[id] = fixedSizing(child);
    }
    return { ...document, nodes };
  });
}
