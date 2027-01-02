// Sticky note tool (S, boards only): a click adds a note centered on the pointer and
// opens it for typing. The note is added when the button is released, so the typing
// field keeps the focus the click would otherwise move back to the canvas.
import { snapPoint } from '../../editor/tools/shapeTool';
import type { Tool } from '../../editor/tools/toolTypes';
import { addStickyAt } from '../stickies/stickyActions';

export const stickyTool: Tool = {
  hover: () => 'crosshair',
  press: (start) => ({
    move() {
      // The note goes where the press was; dragging doesn't change it.
    },
    end() {
      addStickyAt(snapPoint(start.page));
    },
    cancel() {
      // Nothing was added yet.
    },
  }),
};
