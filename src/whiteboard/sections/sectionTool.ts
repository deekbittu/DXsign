// Section tool (Shift+S, boards only): drag to draw a section, or click for a default-sized
// one. Elements already fully inside the new section are moved into it, so they move
// with it from then on.
import { editCommand } from '../../document/commands/editCommand';
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { useEditorStore } from '../../editor/editorStore';
import {
  currentDocument,
  currentPageId,
  runCommand,
  showPreview,
} from '../../editor/tools/editorContext';
import { snapPoint } from '../../editor/tools/shapeTool';
import { hasDragged, type Tool } from '../../editor/tools/toolTypes';
import { messages } from '../../ui/messages';
import { boxBetween } from '../editing/boardShapeTool';
import { adoptLayers, createSection } from './sections';

const DEFAULT_WIDTH = 480;
const DEFAULT_HEIGHT = 320;

type Box = ReturnType<typeof boxBetween>;

function sectionAt(box: Box) {
  return createSection({ parentId: currentPageId(), ...box });
}

export const sectionTool: Tool = {
  hover: () => 'crosshair',
  press(start) {
    const origin = snapPoint(start.page);
    let box: Box | null = null;
    return {
      move(info) {
        if (!box && !hasDragged(start.screen, info.screen)) return;
        box = boxBetween(origin, info);
        showPreview(insertNodesCommand('', [sectionAt(box)]).do(currentDocument()));
      },
      end() {
        const placed = box ?? {
          x: origin.x - DEFAULT_WIDTH / 2,
          y: origin.y - DEFAULT_HEIGHT / 2,
          width: DEFAULT_WIDTH,
          height: DEFAULT_HEIGHT,
        };
        const section = sectionAt(placed);
        runCommand(
          editCommand(messages.commands.addSection, (document) =>
            adoptLayers(insertNodesCommand('', [section]).do(document), section.id),
          ),
        );
        useEditorStore.getState().setTool('move');
        useEditorStore.getState().select([section.id]);
      },
      cancel() {
        showPreview(null);
      },
    };
  },
};
