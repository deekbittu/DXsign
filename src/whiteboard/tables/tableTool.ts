// Table tool (boards only): a click adds a 3 × 3 table with a header row, its top-left
// corner at the pointer, and opens its first cell for typing.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { useEditorStore } from '../../editor/editorStore';
import { currentPageId, runCommand } from '../../editor/tools/editorContext';
import { snapPoint } from '../../editor/tools/shapeTool';
import type { Tool } from '../../editor/tools/toolTypes';
import { messages } from '../../ui/messages';
import { editHolderText } from '../editing/holderEditing';
import { createTableNodes } from './tables';

export const tableTool: Tool = {
  hover: () => 'crosshair',
  press: (start) => ({
    move() {
      // The table goes where the press was.
    },
    end() {
      const corner = snapPoint(start.page);
      const nodes = createTableNodes({ parentId: currentPageId(), ...corner });
      runCommand(insertNodesCommand(messages.commands.addTable, nodes));
      useEditorStore.getState().setTool('move');
      const [, firstCell] = nodes;
      if (firstCell) editHolderText(firstCell.id);
    },
    cancel() {
      // Nothing was added yet.
    },
  }),
};
