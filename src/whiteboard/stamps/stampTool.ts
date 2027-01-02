// Stamp tool (E, boards only): each click puts the stamp picked in the Stamp section
// where the pointer is, signed with the name from Settings. The tool stays on, so several
// things can be stamped in a row.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { currentPageId, runCommand } from '../../editor/tools/editorContext';
import type { Tool } from '../../editor/tools/toolTypes';
import { messages } from '../../ui/messages';
import { useBoardStore } from '../editing/boardStore';
import { createStampNodes } from './stamps';

export const stampTool: Tool = {
  hover: () => 'crosshair',
  press: (start) => ({
    move() {
      // The stamp goes where the press was.
    },
    end() {
      const { stampKind, authorName } = useBoardStore.getState();
      const nodes = createStampNodes(currentPageId(), start.page, stampKind, authorName);
      runCommand(insertNodesCommand(messages.commands.addStamp, nodes));
    },
    cancel() {
      // Nothing was added yet.
    },
  }),
};
