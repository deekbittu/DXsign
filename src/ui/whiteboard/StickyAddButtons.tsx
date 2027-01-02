// The + buttons around one selected sticky note. Each adds a note of the same size and
// color on that side and opens it for typing, so a row of ideas is quick to write. They
// hide while a note is being dragged or typed in.
import { ActionButton, Tooltip, TooltipTrigger } from '@adobe/react-spectrum';
import Add from '@spectrum-icons/workflow/Add';
import { useDocumentStore } from '../../document/documentStore';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { pageBounds } from '../../document/geometry/nodeTransform';
import type { Point } from '../../document/geometry/matrix';
import { pageToScreen } from '../../editor/camera/camera';
import { useEditorStore } from '../../editor/editorStore';
import { useTextEditStore } from '../../editor/text/textEditState';
import { addStickyNextTo, type StickySide } from '../../whiteboard/stickies/stickyActions';
import { isSticky } from '../../whiteboard/stickies/stickyFit';
import { messages } from '../messages';

/** Distance in screen pixels between the note's edge and the middle of a button. */
const BUTTON_OFFSET_PX = 40;
const SIDES: readonly StickySide[] = ['left', 'right', 'above', 'below'];

function useSelectedSticky(): FrameNode | null {
  const selectedIds = useEditorStore((state) => state.selectedIds);
  const node = useDocumentStore((state) =>
    state.preview === null && selectedIds.length === 1
      ? state.history.document.nodes[selectedIds[0] ?? '']
      : undefined,
  );
  return isSticky(node) ? node : null;
}

function sidePoint(side: StickySide, box: { x: number; y: number; width: number; height: number }) {
  const middleX = box.x + box.width / 2;
  const middleY = box.y + box.height / 2;
  return {
    left: { x: box.x - BUTTON_OFFSET_PX, y: middleY },
    right: { x: box.x + box.width + BUTTON_OFFSET_PX, y: middleY },
    above: { x: middleX, y: box.y - BUTTON_OFFSET_PX },
    below: { x: middleX, y: box.y + box.height + BUTTON_OFFSET_PX },
  }[side];
}

function AddButton({ sticky, side, point }: { sticky: FrameNode; side: StickySide; point: Point }) {
  const label = messages.whiteboard.addNextSticky[side];
  return (
    <div
      style={{
        position: 'absolute',
        left: point.x,
        top: point.y,
        transform: 'translate(-50%, -50%)',
      }}
    >
      <TooltipTrigger delay={0}>
        <ActionButton
          aria-label={label}
          isQuiet
          onPress={() => {
            addStickyNextTo(sticky, side);
          }}
        >
          <Add />
        </ActionButton>
        <Tooltip>{label}</Tooltip>
      </TooltipTrigger>
    </div>
  );
}

export function StickyAddButtons() {
  const sticky = useSelectedSticky();
  const camera = useEditorStore((state) => state.camera);
  const isTyping = useTextEditStore((state) => state.original !== null);
  if (!sticky || isTyping) return null;
  const bounds = pageBounds(useDocumentStore.getState().history.document, sticky);
  const topLeft = pageToScreen(camera, { x: bounds.x, y: bounds.y });
  const box = {
    ...topLeft,
    width: bounds.width * camera.zoom,
    height: bounds.height * camera.zoom,
  };
  return (
    <>
      {SIDES.map((side) => (
        <AddButton key={side} sticky={sticky} side={side} point={sidePoint(side, box)} />
      ))}
    </>
  );
}
