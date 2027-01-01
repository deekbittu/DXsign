// Dragging the dot on the selected layer to a frame makes a prototype link: a click that
// navigates there, which people then change in the Prototype panel. Releasing anywhere
// else, or pressing Escape, makes no link.
import type { NodeId } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';
import {
  currentDocument,
  currentPageId,
  runCommand,
  syncedScene,
} from '../../editor/tools/editorContext';
import type { PointerInfo, ToolSession } from '../../editor/tools/toolTypes';
import { addReactionCommand } from '../model/reactionCommands';
import { newNavigateReaction } from '../model/reactionDefaults';
import { LINK_HANDLE_RADIUS_PX } from '../overlays/drawLinks';
import { linkHandlePoint, linkTargetAt } from './linkGeometry';
import { isPrototypeMode, usePrototypeModeStore } from './prototypeMode';
import { pageToScreen } from '../../editor/camera/camera';

/** Extra screen pixels around the dot that still grab it. */
const GRAB_TOLERANCE_PX = 3;

/** The selected layer whose link dot is under the pointer, in Prototype mode. */
export function linkHandleAt(info: PointerInfo): NodeId | null {
  if (!isPrototypeMode()) return null;
  const { selectedIds, camera } = useEditorStore.getState();
  const [only] = selectedIds;
  if (selectedIds.length !== 1 || !only) return null;
  const point = linkHandlePoint(syncedScene(), only);
  if (!point) return null;
  const screen = pageToScreen(camera, point);
  const distance = Math.hypot(screen.x - info.screen.x, screen.y - info.screen.y);
  return distance <= LINK_HANDLE_RADIUS_PX + GRAB_TOLERANCE_PX ? only : null;
}

function update(fromId: NodeId, info: PointerInfo) {
  const targetId = linkTargetAt(
    currentDocument(),
    currentPageId(),
    syncedScene(),
    info.page,
    fromId,
  );
  usePrototypeModeStore.getState().setLinkDrag({ fromId, pointer: info.page, targetId });
  return targetId;
}

export function startLinkDragSession(fromId: NodeId, info: PointerInfo): ToolSession {
  const store = usePrototypeModeStore.getState();
  update(fromId, info);
  return {
    move: (next) => {
      update(fromId, next);
    },
    end: (next) => {
      const targetId = update(fromId, next);
      store.setLinkDrag(null);
      if (targetId) runCommand(addReactionCommand(fromId, newNavigateReaction(targetId)));
    },
    cancel: () => {
      store.setLinkDrag(null);
    },
  };
}
