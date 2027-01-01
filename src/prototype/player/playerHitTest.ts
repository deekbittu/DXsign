// Finds what a presentation click, hover or key press runs: the top-most layer under the
// pointer on the top-most frame, then the nearest layer from there up to the frame that
// has a link for that trigger, as people expect a link on a group to cover its contents.
import type { DxhDocument } from '../../document/documentModel';
import type { Point } from '../../document/geometry/matrix';
import { rectContainsPoint } from '../../document/geometry/rect';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { subtreeIds } from '../../document/nodes/nodeTree';
import type { SceneIndex } from '../../render/scene/sceneIndex';
import type { Reaction, TriggerType } from '../model/reactionTypes';
import { placedRect, toPagePoint, type PlayerLayout } from './playerLayout';

export interface FoundReaction {
  readonly nodeId: NodeId;
  readonly reaction: Reaction;
}

export interface PlayerHit {
  /** The placed frame under the pointer (the screen or an overlay). */
  readonly frameId: NodeId;
  /** The top-most layer under the pointer in that frame, or the frame itself. */
  readonly layerId: NodeId;
}

/** True when the layer is the frame or sits anywhere inside it. */
export function isInsideFrame(document: DxhDocument, id: NodeId, frameId: NodeId): boolean {
  for (let node = document.nodes[id]; node; node = document.nodes[node.parentId]) {
    if (node.id === frameId) return true;
  }
  return false;
}

export function hitTestPlayer(
  document: DxhDocument,
  scene: SceneIndex,
  layout: PlayerLayout,
  point: Point,
): PlayerHit | null {
  for (let index = layout.placements.length - 1; index >= 0; index -= 1) {
    const placement = layout.placements[index];
    if (!placement || !rectContainsPoint(placedRect(layout, placement), point)) continue;
    const page = toPagePoint(layout, placement, point);
    const items = scene.query({ x: page.x, y: page.y, width: 0, height: 0 });
    for (let item = items.length - 1; item >= 0; item -= 1) {
      const found = items[item];
      if (!found || !rectContainsPoint(found.bounds, page)) continue;
      if (isInsideFrame(document, found.node.id, placement.frameId)) {
        return { frameId: placement.frameId, layerId: found.node.id };
      }
    }
    return { frameId: placement.frameId, layerId: placement.frameId };
  }
  return null;
}

/** The nearest link for `trigger` from the layer up to (and including) its frame. */
export function reactionFor(
  document: DxhDocument,
  hit: PlayerHit,
  trigger: TriggerType,
): FoundReaction | null {
  for (let node = document.nodes[hit.layerId]; node; node = document.nodes[node.parentId]) {
    const reaction = node.reactions?.find((candidate) => candidate.trigger.type === trigger);
    if (reaction) return { nodeId: node.id, reaction };
    if (node.id === hit.frameId) break;
  }
  return null;
}

/** Every link with this trigger inside the frames, top frame first (for keys and delays). */
export function reactionsIn(
  document: DxhDocument,
  frameIds: readonly NodeId[],
  trigger: TriggerType,
): FoundReaction[] {
  const found: FoundReaction[] = [];
  for (const frameId of [...frameIds].reverse()) {
    for (const id of subtreeIds(document, frameId)) {
      for (const reaction of document.nodes[id]?.reactions ?? []) {
        if (reaction.trigger.type === trigger) found.push({ nodeId: id, reaction });
      }
    }
  }
  return found;
}

/** Layers with a click link in the frames, for the "what can I click" flash. */
export function clickableLayers(document: DxhDocument, frameIds: readonly NodeId[]): NodeId[] {
  return reactionsIn(document, frameIds, 'click').map((found) => found.nodeId);
}
