// Lists what changed in one frame between two documents: layers added, removed, moved,
// resized, restyled or with new text. Layers are matched by ID (versions of one file), then
// by their name path inside the frame (two different files), so both kinds of compare work.
import type { DxhDocument } from '../../document/documentModel';
import { isContainer, type DxhNode, type NodeId } from '../../document/nodes/nodeTypes';

export type ChangeKind = 'added' | 'removed' | 'moved' | 'resized' | 'restyled' | 'text';

export interface LayerChange {
  /** The layer's ID in the newer document (the older one for removed layers). */
  readonly id: NodeId;
  readonly name: string;
  readonly kinds: readonly ChangeKind[];
}

/** Differences smaller than this are rounding, not changes. */
const EPSILON = 0.01;
const STYLE_FIELDS = [
  'fills',
  'strokes',
  'effects',
  'opacity',
  'blendMode',
  'cornerRadius',
  'visible',
  'fontFamily',
  'fontWeight',
  'italic',
  'fontSize',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'styleIds',
  'bindings',
] as const;

/** The frame and every layer inside it, each with its name path from the frame. */
function layersByPath(document: DxhDocument, frameId: NodeId): Map<NodeId, string> {
  const paths = new Map<NodeId, string>();
  const visit = (node: DxhNode | undefined, path: string) => {
    if (!node) return;
    paths.set(node.id, path);
    if (!isContainer(node)) return;
    for (const childId of node.childIds) {
      const child = document.nodes[childId];
      if (child) visit(child, `${path}/${child.name}`);
    }
  };
  visit(document.nodes[frameId], '');
  return paths;
}

function differs(a: number, b: number): boolean {
  return Math.abs(a - b) > EPSILON;
}

function field(node: DxhNode, key: string): string {
  const value: unknown = (node as unknown as Record<string, unknown>)[key];
  return value === undefined ? '' : JSON.stringify(value);
}

function changeKinds(before: DxhNode, after: DxhNode): ChangeKind[] {
  const kinds: ChangeKind[] = [];
  if (differs(before.x, after.x) || differs(before.y, after.y)) kinds.push('moved');
  if (differs(before.width, after.width) || differs(before.height, after.height)) {
    kinds.push('resized');
  }
  if (STYLE_FIELDS.some((key) => field(before, key) !== field(after, key))) kinds.push('restyled');
  if (field(before, 'characters') !== field(after, 'characters')) kinds.push('text');
  return kinds;
}

/** Pairs each newer layer with its older self: same ID first, then same name path. */
function pairLayers(
  beforePaths: Map<NodeId, string>,
  afterPaths: Map<NodeId, string>,
): Map<NodeId, NodeId> {
  const pairs = new Map<NodeId, NodeId>();
  const unpairedBefore = new Map<string, NodeId>();
  for (const [id, path] of beforePaths) {
    if (afterPaths.has(id)) pairs.set(id, id);
    else if (!unpairedBefore.has(path)) unpairedBefore.set(path, id);
  }
  for (const [id, path] of afterPaths) {
    const match = pairs.has(id) ? undefined : unpairedBefore.get(path);
    if (match !== undefined) {
      pairs.set(id, match);
      unpairedBefore.delete(path);
    }
  }
  return pairs;
}

/** Changes from `before` to `after` inside the frame, in the newer document's layer order. */
export function changeList(
  before: DxhDocument,
  beforeFrameId: NodeId,
  after: DxhDocument,
  afterFrameId: NodeId,
): LayerChange[] {
  const beforePaths = layersByPath(before, beforeFrameId);
  const afterPaths = layersByPath(after, afterFrameId);
  const pairs = pairLayers(beforePaths, afterPaths);
  pairs.set(afterFrameId, beforeFrameId);
  const changes: LayerChange[] = [];
  for (const id of afterPaths.keys()) {
    const node = after.nodes[id];
    const older = before.nodes[pairs.get(id) ?? ''];
    if (!node) continue;
    const kinds: ChangeKind[] = older ? changeKinds(older, node) : ['added'];
    if (kinds.length > 0) changes.push({ id, name: node.name, kinds });
  }
  const paired = new Set(pairs.values());
  for (const id of beforePaths.keys()) {
    const node = before.nodes[id];
    if (node && !paired.has(id)) changes.push({ id, name: node.name, kinds: ['removed'] });
  }
  return changes;
}

/** The frame in `document` that matches the other document's frame: same ID, else same name. */
export function matchingFrameId(
  document: DxhDocument,
  other: DxhDocument,
  otherFrameId: NodeId,
): NodeId | null {
  if (document.nodes[otherFrameId]?.type === 'frame') return otherFrameId;
  const name = other.nodes[otherFrameId]?.name;
  const frame = Object.values(document.nodes).find(
    (node) => node.type === 'frame' && node.name === name,
  );
  return frame?.id ?? null;
}
