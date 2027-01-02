// Adding sticky notes: at a point (the sticky tool, or the middle of the view from the
// empty board), or next to a selected note (its + buttons). Each add is one undoable
// step; the new note is selected and its text opens for typing straight away.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import type { Point } from '../../document/geometry/matrix';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { screenToPage, viewportCenter } from '../../editor/camera/camera';
import { useEditorStore } from '../../editor/editorStore';
import { startTextEditing } from '../../editor/text/textEditing';
import { currentDocument, currentPageId, runCommand } from '../../editor/tools/editorContext';
import { messages } from '../../ui/messages';
import { useBoardStore } from '../editing/boardStore';
import type { StickyColor } from '../model/boardTypes';
import { createStickyNodes, STICKY_SIZE } from './createSticky';
import { isSticky, stickyBodyOf } from './stickyFit';

/** Space between a note and the one added next to it. */
export const NEXT_STICKY_GAP = 24;

export type StickySide = 'left' | 'right' | 'above' | 'below';

/** Selects the note and opens its text for typing. */
export function editSticky(stickyId: string): void {
  const document = currentDocument();
  const sticky = document.nodes[stickyId];
  if (!isSticky(sticky)) return;
  const body = stickyBodyOf(document, sticky);
  if (!body) return;
  startTextEditing(body, false);
  useEditorStore.getState().select([sticky.id]);
}

function addSticky(
  box: { x: number; y: number; width: number; height: number },
  color: StickyColor,
) {
  const nodes = createStickyNodes(
    { parentId: currentPageId(), ...box },
    color,
    useBoardStore.getState().authorName,
  );
  const [frame] = nodes;
  if (!frame) return;
  runCommand(insertNodesCommand(messages.commands.addSticky, nodes));
  useEditorStore.getState().setTool('move');
  editSticky(frame.id);
}

/** Adds a note centered on `center` (page coordinates), in the last color picked. */
export function addStickyAt(center: Point): void {
  const half = STICKY_SIZE / 2;
  const box = {
    x: Math.round(center.x - half),
    y: Math.round(center.y - half),
    width: STICKY_SIZE,
    height: STICKY_SIZE,
  };
  addSticky(box, useBoardStore.getState().stickyColor);
}

/** Adds a note in the middle of what the canvas shows. */
export function addStickyInView(): void {
  const { camera, viewport } = useEditorStore.getState();
  addStickyAt(screenToPage(camera, viewportCenter(viewport)));
}

/** Adds a note of the same size and color beside `sticky`, on `side`. */
export function addStickyNextTo(sticky: FrameNode, side: StickySide): void {
  if (!sticky.sticky) return;
  const stepX = sticky.width + NEXT_STICKY_GAP;
  const stepY = sticky.height + NEXT_STICKY_GAP;
  const offset = {
    left: { x: -stepX, y: 0 },
    right: { x: stepX, y: 0 },
    above: { x: 0, y: -stepY },
    below: { x: 0, y: stepY },
  }[side];
  const box = {
    x: sticky.x + offset.x,
    y: sticky.y + offset.y,
    width: sticky.width,
    height: sticky.height,
  };
  addSticky(box, sticky.sticky.color);
}
