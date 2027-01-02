// The drawable layers of one page with their page matrices, boxes and drawing order, kept
// in an rbush spatial index. Used to draw only what is visible, to find the layer under
// the pointer, and to work out which areas changed between two versions of the document.
import RBush from 'rbush';
import type { DxhDocument } from '../../document/documentModel';
import { multiply, IDENTITY_MATRIX, type Matrix } from '../../document/geometry/matrix';
import { boundsWithMatrix, localMatrix } from '../../document/geometry/nodeTransform';
import { expandRect, type Rect } from '../../document/geometry/rect';
import { paintOutset } from './paintOutset';
import { childIdsOf } from '../../document/nodes/nodeTree';
import { isContainer, type DxhNode, type NodeId } from '../../document/nodes/nodeTypes';

export interface SceneItem {
  readonly node: DxhNode;
  readonly matrix: Matrix;
  /** The layer's box on the page. */
  readonly bounds: Rect;
  /** Everything the layer draws, including strokes, shadows and blurs. */
  readonly paintBounds: Rect;
  /** Position in drawing order: higher draws later (on top). */
  readonly order: number;
  /** Clipping frames this layer sits in, outermost first. */
  readonly clipIds: readonly NodeId[];
}

interface IndexEntry {
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
  readonly id: NodeId;
}

function toEntry(item: SceneItem): IndexEntry {
  const { x, y, width, height } = item.paintBounds;
  return { minX: x, minY: y, maxX: x + width, maxY: y + height, id: item.node.id };
}

interface ParentContext {
  readonly matrix: Matrix;
  readonly clipIds: readonly NodeId[];
  /** Whether the parent's matrix is the same as in the previous build. */
  readonly unchanged: boolean;
}

function sameIds(first: readonly NodeId[], second: readonly NodeId[]): boolean {
  return first.length === second.length && first.every((id, index) => id === second[index]);
}

function newItem(node: DxhNode, parent: ParentContext, order: number, clipIds: readonly NodeId[]) {
  const matrix = multiply(parent.matrix, localMatrix(node));
  const bounds = boundsWithMatrix(matrix, node);
  const outset = paintOutset(node);
  const paintBounds = outset > 0 ? expandRect(bounds, outset) : bounds;
  return { node, matrix, bounds, paintBounds, order, clipIds };
}

/**
 * Every visible layer of the page, back to front, with its page matrix. Items of
 * `previous` whose layer and parent are unchanged are reused, so a small change to a big
 * page skips the matrix and bounds work for everything else.
 */
export function buildSceneItems(
  document: DxhDocument,
  pageId: string,
  previous?: ReadonlyMap<NodeId, SceneItem>,
): Map<NodeId, SceneItem> {
  const items = new Map<NodeId, SceneItem>();
  const visit = (ids: readonly NodeId[], parent: ParentContext) => {
    let siblingClips = parent.clipIds;
    for (const id of ids) {
      const node = document.nodes[id];
      if (!node?.visible) continue;
      const old = parent.unchanged ? previous?.get(id) : undefined;
      const reusable = old?.node === node && sameIds(old.clipIds, siblingClips);
      const order = items.size;
      const item: SceneItem =
        old && reusable
          ? old.order === order
            ? old
            : { ...old, order }
          : newItem(node, parent, order, siblingClips);
      items.set(id, item);
      if (node.isMask === true) siblingClips = [...siblingClips, id];
      if (isContainer(node)) {
        const clips =
          node.type === 'frame' && node.clipContent ? [...item.clipIds, id] : item.clipIds;
        visit(node.childIds, { matrix: item.matrix, clipIds: clips, unchanged: reusable });
      }
    }
  };
  const root = { matrix: IDENTITY_MATRIX, clipIds: [], unchanged: previous !== undefined };
  visit(childIdsOf(document, pageId), root);
  return items;
}

function itemChanged(before: SceneItem, after: SceneItem): boolean {
  if (before === after) return false;
  return (
    before.node !== after.node ||
    before.order !== after.order ||
    before.matrix.some((value, index) => value !== after.matrix[index])
  );
}

export class SceneIndex {
  private tree = new RBush<IndexEntry>();
  private items = new Map<NodeId, SceneItem>();
  private entries = new Map<NodeId, IndexEntry>();
  private document: DxhDocument | null = null;
  private pageId: string | null = null;
  private changedAreas: Rect[] = [];
  private needsFullRedraw = true;

  /** Brings the index up to date with this version of the document. Cheap when unchanged. */
  sync(document: DxhDocument, pageId: string): void {
    if (document === this.document && pageId === this.pageId) return;
    const isFresh = pageId !== this.pageId || this.document === null;
    const next = buildSceneItems(document, pageId, isFresh ? undefined : this.items);
    if (isFresh) {
      this.rebuild(next);
      this.needsFullRedraw = true;
      this.changedAreas = [];
    } else {
      this.changedAreas.push(...this.diff(next));
    }
    this.document = document;
    this.pageId = pageId;
  }

  /**
   * The page areas that changed since the renderer last asked. `full` means another page
   * or document is showing, so everything must be redrawn.
   */
  takeChanges(): { full: boolean; areas: Rect[] } {
    const changes = { full: this.needsFullRedraw, areas: this.changedAreas };
    this.needsFullRedraw = false;
    this.changedAreas = [];
    return changes;
  }

  /** Items whose boxes overlap `rect`, back to front. */
  query(rect: Rect): SceneItem[] {
    const found = this.tree.search({
      minX: rect.x,
      minY: rect.y,
      maxX: rect.x + rect.width,
      maxY: rect.y + rect.height,
    });
    return found
      .flatMap((entry) => this.items.get(entry.id) ?? [])
      .sort((first, second) => first.order - second.order);
  }

  get(id: NodeId): SceneItem | undefined {
    return this.items.get(id);
  }

  get size(): number {
    return this.items.size;
  }

  clear(): void {
    this.tree.clear();
    this.items.clear();
    this.entries.clear();
    this.document = null;
    this.pageId = null;
    this.changedAreas = [];
    this.needsFullRedraw = true;
  }

  private rebuild(next: Map<NodeId, SceneItem>): void {
    this.tree.clear();
    this.entries.clear();
    this.items = next;
    const entries = [...next.values()].map(toEntry);
    for (const entry of entries) this.entries.set(entry.id, entry);
    this.tree.load(entries);
  }

  private diff(next: Map<NodeId, SceneItem>): Rect[] {
    const dirty: Rect[] = [];
    for (const [id, before] of this.items) {
      const after = next.get(id);
      if (after && !itemChanged(before, after)) continue;
      dirty.push(before.paintBounds);
      const entry = this.entries.get(id);
      if (entry) this.tree.remove(entry);
      this.entries.delete(id);
    }
    for (const [id, after] of next) {
      const before = this.items.get(id);
      if (before && !itemChanged(before, after)) continue;
      dirty.push(after.paintBounds);
      const entry = toEntry(after);
      this.entries.set(id, entry);
      this.tree.insert(entry);
    }
    this.items = next;
    return dirty;
  }
}
