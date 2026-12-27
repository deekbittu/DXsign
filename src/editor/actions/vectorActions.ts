// Boolean operations, flatten and masks for the selection. Boolean operations and flatten
// replace the selected layers with one vector layer, in the place of the top-most one.
import type { CanvasKit } from 'canvaskit-wasm';
import { createId } from '../../document/createId';
import type { DxhDocument } from '../../document/documentModel';
import { deleteLayers } from '../../document/commands/deleteNodes';
import { editCommand } from '../../document/commands/editCommand';
import { groupLayers, siblingsInOrder } from '../../document/commands/layerCommands';
import { updateNodesCommand } from '../../document/commands/updateNodes';
import { applyToPoint } from '../../document/geometry/matrix';
import { localMatrix } from '../../document/geometry/nodeTransform';
import { mapPaths, pathsBounds } from '../../document/geometry/vectorGeometry';
import { fitGroupsFrom } from '../../document/nodes/groupFit';
import { childIdsOf, withChildIds } from '../../document/nodes/nodeTree';
import type { DxhNode, NodeId, VectorNode, VectorPath } from '../../document/nodes/nodeTypes';
import { loadCanvasKit } from '../../render/loadCanvasKit';
import { messages } from '../../ui/messages';
import { useEditorStore } from '../editorStore';
import { currentDocument, runCommand } from '../tools/editorContext';
import {
  combineOutlines,
  outlineInParent,
  type BooleanOperation,
  type VectorShape,
} from '../vector/outlinePaths';

const names = messages.layers.defaultNames;

/** Outline of a layer in its parent; a group's outline is all of its children's. */
function layerOutline(canvasKit: CanvasKit, document: DxhDocument, node: DxhNode): VectorPath[] {
  if (node.type !== 'group') return outlineInParent(canvasKit, node);
  const matrix = localMatrix(node);
  const inside = node.childIds.flatMap((id) => {
    const child = document.nodes[id];
    return child ? layerOutline(canvasKit, document, child) : [];
  });
  return mapPaths(inside, (point) => applyToPoint(matrix, point));
}

function vectorFrom(
  base: DxhNode,
  { paths, fillRule }: VectorShape,
  name: string,
): VectorNode | null {
  const box = pathsBounds(paths);
  if (!box) return null;
  const shifted = mapPaths(paths, (point) => ({ x: point.x - box.x, y: point.y - box.y }));
  return {
    id: createId('node'),
    type: 'vector',
    name,
    parentId: base.parentId,
    ...box,
    rotation: 0,
    visible: true,
    locked: false,
    opacity: base.opacity,
    blendMode: base.blendMode,
    fills: base.type === 'group' ? [] : base.fills,
    strokes: base.strokes,
    effects: base.effects,
    paths: shifted,
    fillRule,
  };
}

/** Replaces sibling layers with one layer, where the top-most of them was. */
export function replaceLayers(document: DxhDocument, ids: readonly NodeId[], node: DxhNode) {
  const siblings = childIdsOf(document, node.parentId);
  const top = Math.max(...ids.map((id) => siblings.indexOf(id)));
  const below = siblings.slice(0, top).filter((id) => !ids.includes(id)).length;
  const removed = deleteLayers(document, ids);
  const withNode = { ...removed, nodes: { ...removed.nodes, [node.id]: node } };
  const order = [...childIdsOf(withNode, node.parentId)];
  order.splice(below, 0, node.id);
  return fitGroupsFrom(withChildIds(withNode, node.parentId, order), node.parentId);
}

async function replaceWithVector(
  ids: readonly NodeId[],
  combine: (canvasKit: CanvasKit, outlines: VectorPath[][]) => VectorShape | null,
  name: string,
  label: string,
): Promise<void> {
  const document = currentDocument();
  const ordered = siblingsInOrder(document, ids);
  const nodes = ordered.flatMap((id) => document.nodes[id] ?? []);
  const [base] = nodes;
  if (!base) return;
  const canvasKit = await loadCanvasKit();
  const outlines = nodes.map((node) => layerOutline(canvasKit, document, node));
  const shape = combine(canvasKit, outlines);
  const vector = shape ? vectorFrom(base, shape, name) : null;
  if (!vector) return;
  runCommand(editCommand(label, (current) => replaceLayers(current, ordered, vector)));
  useEditorStore.getState().select([vector.id]);
}

export async function booleanSelection(operation: BooleanOperation): Promise<void> {
  const ids = useEditorStore.getState().selectedIds;
  if (ids.length < 2) return;
  const name = names[operation];
  await replaceWithVector(
    ids,
    (canvasKit, outlines) => combineOutlines(canvasKit, outlines, operation),
    name,
    messages.commands.booleanLayers(name),
  );
}

/** Turns the selection into one vector layer whose points can be edited. */
export async function flattenSelection(): Promise<void> {
  const ids = useEditorStore.getState().selectedIds;
  const document = currentDocument();
  const name =
    ids.length === 1 ? (document.nodes[ids[0] ?? '']?.name ?? names.vector) : names.vector;
  await replaceWithVector(
    ids,
    (_canvasKit, outlines) => ({ paths: outlines.flat(), fillRule: 'nonzero' }),
    name,
    messages.commands.flatten,
  );
}

/**
 * Groups the selection with its bottom layer as a mask, so the other layers show only
 * inside it. With one mask layer selected, turns the mask off again.
 */
export function toggleMask(): void {
  const document = currentDocument();
  const ids = siblingsInOrder(document, useEditorStore.getState().selectedIds);
  const [bottom] = ids;
  const bottomNode = bottom ? document.nodes[bottom] : undefined;
  if (!bottom || !bottomNode) return;
  if (ids.length === 1 && bottomNode.isMask === true) {
    runCommand(updateNodesCommand(messages.commands.removeMask, { [bottom]: { isMask: false } }));
    return;
  }
  const groupId = createId('node');
  runCommand(
    editCommand(messages.commands.useAsMask, (current) => {
      const grouped = groupLayers(current, ids, groupId);
      const group = grouped.nodes[groupId];
      const mask = grouped.nodes[bottom];
      if (!group || !mask) return current;
      const nodes = {
        ...grouped.nodes,
        [groupId]: { ...group, name: names.maskGroup },
        [bottom]: { ...mask, isMask: true },
      };
      return { ...grouped, nodes };
    }),
  );
  useEditorStore.getState().select([groupId]);
}
