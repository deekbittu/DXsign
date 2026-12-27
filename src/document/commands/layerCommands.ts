// Commands that change the layer tree: group, ungroup, and move layers to another place
// in the order or into another frame or group. Layers keep their place on the page when
// they move between parents. Groups around the old and new places are refitted.
import { messages } from '../../ui/messages';
import type { DxhDocument } from '../documentModel';
import { invert, multiply } from '../geometry/matrix';
import { localMatrix, pageMatrix } from '../geometry/nodeTransform';
import { defaultBaseFields } from '../nodes/createNode';
import { childrenBox, fitGroupsFrom, placementFromMatrix } from '../nodes/groupFit';
import { childIdsOf, isAncestor, withChildIds } from '../nodes/nodeTree';
import type { DxhNode, GroupNode, NodeId } from '../nodes/nodeTypes';
import type { Command } from './command';
import { editCommand } from './editCommand';

/** The IDs in back-to-front order within their shared parent; others are dropped. */
export function siblingsInOrder(document: DxhDocument, ids: readonly NodeId[]): NodeId[] {
  const parentId = document.nodes[ids[0] ?? '']?.parentId;
  if (parentId === undefined) return [];
  const wanted = new Set(ids);
  return childIdsOf(document, parentId).filter((id) => wanted.has(id));
}

function matrixOfParent(document: DxhDocument, parentId: string) {
  const parent = document.nodes[parentId];
  return parent ? pageMatrix(document, parent) : null;
}

/**
 * Moves layers into `parentId` at `index` (in its back-to-front list, counted without the
 * moved layers). Layers that would end up inside themselves are skipped.
 */
export function moveLayers(
  document: DxhDocument,
  ids: readonly NodeId[],
  parentId: string,
  index: number,
): DxhDocument {
  const target = document.nodes[parentId];
  const requested = new Set(ids);
  const moving = ids.filter((id) => {
    const node = document.nodes[id];
    if (!node || id === parentId || (target && isAncestor(document, id, target))) return false;
    return ![...requested].some((other) => other !== id && isAncestor(document, other, node));
  });
  if (moving.length === 0) return document;
  const targetMatrix = matrixOfParent(document, parentId);
  const nodes = { ...document.nodes };
  let next: DxhDocument = document;
  const oldParents = new Set<string>();
  for (const id of moving) {
    const node = document.nodes[id];
    if (!node) continue;
    oldParents.add(node.parentId);
    next = withChildIds(
      next,
      node.parentId,
      childIdsOf(next, node.parentId).filter((c) => c !== id),
    );
    if (node.parentId === parentId) continue;
    const onPage = pageMatrix(document, node);
    const inTarget = targetMatrix ? multiply(invert(targetMatrix), onPage) : onPage;
    nodes[id] = { ...node, parentId, ...placementFromMatrix(inTarget, node) };
  }
  next = { ...next, nodes: { ...next.nodes, ...pickNodes(nodes, moving) } };
  const remaining = [...childIdsOf(next, parentId)];
  remaining.splice(Math.min(Math.max(index, 0), remaining.length), 0, ...moving);
  next = withChildIds(next, parentId, remaining);
  for (const oldParent of oldParents) next = fitGroupsFrom(next, oldParent);
  return fitGroupsFrom(next, parentId);
}

function pickNodes(nodes: Record<NodeId, DxhNode>, ids: readonly NodeId[]) {
  const picked: Record<NodeId, DxhNode> = {};
  for (const id of ids) {
    const node = nodes[id];
    if (node) picked[id] = node;
  }
  return picked;
}

export function moveLayersCommand(
  ids: readonly NodeId[],
  parentId: string,
  index: number,
): Command {
  return editCommand(messages.commands.reorderLayers, (document) =>
    moveLayers(document, ids, parentId, index),
  );
}

/** Wraps sibling layers in a new group with this ID, placed where the top-most one was. */
export function groupLayers(document: DxhDocument, ids: readonly NodeId[], groupId: NodeId) {
  const members = siblingsInOrder(document, ids);
  const first = document.nodes[members[0] ?? ''];
  const box = childrenBox(document, members);
  if (!first || !box) return document;
  const siblings = childIdsOf(document, first.parentId);
  const topIndex = Math.max(...members.map((id) => siblings.indexOf(id)));
  const group: GroupNode = {
    id: groupId,
    type: 'group',
    name: messages.layers.defaultNames.group,
    parentId: first.parentId,
    ...box,
    ...defaultBaseFields(null),
    childIds: members,
  };
  const nodes: Record<NodeId, DxhNode> = { ...document.nodes, [groupId]: group };
  for (const id of members) {
    const node = nodes[id];
    if (node) nodes[id] = { ...node, parentId: groupId, x: node.x - box.x, y: node.y - box.y };
  }
  const kept = siblings.filter((id, position) => !members.includes(id) || position === topIndex);
  const withGroup = kept.map((id) => (members.includes(id) ? groupId : id));
  return fitGroupsFrom(
    withChildIds({ ...document, nodes }, first.parentId, withGroup),
    first.parentId,
  );
}

export function groupLayersCommand(ids: readonly NodeId[], groupId: NodeId): Command {
  return editCommand(messages.commands.groupLayers, (document) =>
    groupLayers(document, ids, groupId),
  );
}

/** Replaces each group with its children, in the same place on the page. */
export function ungroupLayers(document: DxhDocument, ids: readonly NodeId[]): DxhDocument {
  let next = document;
  for (const id of ids) {
    const group = next.nodes[id];
    if (group?.type !== 'group') continue;
    const groupMatrix = localMatrix(group);
    const nodes = { ...next.nodes };
    for (const childId of group.childIds) {
      const child = nodes[childId];
      if (!child) continue;
      const placement = placementFromMatrix(multiply(groupMatrix, localMatrix(child)), child);
      const opacity = child.opacity * group.opacity;
      nodes[childId] = { ...child, parentId: group.parentId, ...placement, opacity };
    }
    Reflect.deleteProperty(nodes, id);
    const siblings = childIdsOf(next, group.parentId).flatMap((sibling) =>
      sibling === id ? group.childIds : [sibling],
    );
    next = fitGroupsFrom(
      withChildIds({ ...next, nodes }, group.parentId, siblings),
      group.parentId,
    );
  }
  return next;
}

export function ungroupLayersCommand(ids: readonly NodeId[]): Command {
  return editCommand(messages.commands.ungroupLayers, (document) => ungroupLayers(document, ids));
}
