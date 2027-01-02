// Runs after every edit: frames that were resized move their children by constraints, and
// Auto Layout frames touched by the edit (their own settings, their children, or a child's
// size) place their children again. Changes ripple up through hug frames and down into
// resized child frames until nothing moves.
import type { DxhDocument } from '../documentModel';
import type { DxhNode, FrameNode, NodeId } from '../nodes/nodeTypes';
import { layoutAutoFrame, type Box } from './autoLayout';
import { constrainChild } from './constraints';

/** Safety net: a layout never needs more passes than this. */
const MAX_PASSES = 1000;

type Nodes = Record<NodeId, DxhNode>;

function changedIds(before: DxhDocument, after: DxhDocument): NodeId[] {
  if (before.nodes === after.nodes) return [];
  return Object.keys(after.nodes).filter((id) => before.nodes[id] !== after.nodes[id]);
}

function withBox(node: DxhNode, box: Box): DxhNode {
  if (
    node.x === box.x &&
    node.y === box.y &&
    node.width === box.width &&
    node.height === box.height
  )
    return node;
  return { ...node, ...box };
}

function isAutoFrame(node: DxhNode | undefined): boolean {
  return node?.type === 'frame' && node.autoLayout !== undefined;
}

function resized(old: DxhNode | undefined, node: DxhNode): boolean {
  return old !== undefined && (old.width !== node.width || old.height !== node.height);
}

class LayoutPass {
  readonly queue = new Set<NodeId>();

  constructor(
    private readonly nodes: Nodes,
    /** Layers as they were before the edit: constraints start from there, so settling twice changes nothing. */
    private readonly before: Readonly<Nodes>,
  ) {}

  /** Puts `id` back into `nodes` as `next`, and queues the frames that depend on it. */
  update(id: NodeId, next: DxhNode): void {
    const old = this.nodes[id];
    if (old === next) return;
    this.nodes[id] = next;
    this.touched(id, old);
  }

  touched(id: NodeId, old: DxhNode | undefined): void {
    const node = this.nodes[id];
    if (!node) return;
    if (isAutoFrame(node)) this.queue.add(id);
    else if (node.type === 'frame' && old && resized(old, node)) this.constrain(node, old);
    if (isAutoFrame(this.nodes[node.parentId])) this.queue.add(node.parentId);
  }

  private constrain(frame: FrameNode, old: DxhNode): void {
    for (const childId of frame.childIds) {
      const child = this.before[childId] ?? this.nodes[childId];
      if (child) this.update(childId, constrainChild(child, old, frame));
    }
  }

  layout(id: NodeId): void {
    const frame = this.nodes[id];
    if (frame?.type !== 'frame' || !frame.autoLayout) return;
    const result = layoutAutoFrame(frame, frame.autoLayout, this.nodes);
    for (const [childId, box] of result.boxes) {
      const child = this.nodes[childId];
      if (child) this.update(childId, withBox(child, box));
    }
    this.queue.delete(id);
    const sized = withBox(frame, {
      x: frame.x,
      y: frame.y,
      width: result.width,
      height: result.height,
    });
    if (sized !== frame) {
      this.nodes[id] = sized;
      if (isAutoFrame(this.nodes[frame.parentId])) this.queue.add(frame.parentId);
    }
  }

  /** Lays out the deepest queued frame first, so hug frames know their content size. */
  next(): NodeId | undefined {
    let best: NodeId | undefined;
    let bestDepth = -1;
    for (const id of this.queue) {
      const depth = this.depth(id);
      if (depth > bestDepth) [best, bestDepth] = [id, depth];
    }
    return best;
  }

  private depth(id: NodeId): number {
    let depth = 0;
    for (let node = this.nodes[id]; node; node = this.nodes[node.parentId]) depth += 1;
    return depth;
  }
}

/** The edited document with constraints and Auto Layout brought up to date. */
export function settleLayout(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[] = changedIds(before, after),
): DxhDocument {
  if (ids.length === 0) return after;
  // Layers the pass changes are written onto this object; every other layer is read
  // through to `after.nodes`, so a big document is not copied for a small change.
  const nodes = Object.create(after.nodes) as Nodes;
  const pass = new LayoutPass(nodes, before.nodes);
  for (const id of ids) pass.touched(id, before.nodes[id]);
  for (const id of ids) {
    const old = before.nodes[id];
    if (old?.type !== 'frame') continue;
    if (old.childIds.some((childId) => !(childId in after.nodes))) pass.queue.add(id);
  }
  for (let passes = 0; passes < MAX_PASSES; passes += 1) {
    const id = pass.next();
    if (id === undefined) break;
    pass.layout(id);
  }
  const written = Object.keys(nodes).filter((id) => nodes[id] !== after.nodes[id]);
  if (written.length === 0) return after;
  const merged = { ...after.nodes };
  for (const id of written) {
    const node = nodes[id];
    if (node) merged[id] = node;
  }
  return { ...after, nodes: merged };
}
