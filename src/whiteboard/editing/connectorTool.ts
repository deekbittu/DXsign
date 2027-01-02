// Connector tool (C, boards only): drag from a layer to another layer, or to empty board.
// Pressing near the middle of a side attaches to that side; elsewhere on a layer the
// connector picks the side facing the other end as the layers move. Releasing adds the
// connector as one step and selects it.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import type { Point } from '../../document/geometry/matrix';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { useEditorStore } from '../../editor/editorStore';
import { hitTestPoint } from '../../editor/selection/hitTest';
import {
  currentDocument,
  currentPageId,
  runCommand,
  showPreview,
  syncedScene,
} from '../../editor/tools/editorContext';
import { snapPoint } from '../../editor/tools/shapeTool';
import { hasDragged, type PointerInfo, type Tool } from '../../editor/tools/toolTypes';
import { messages } from '../../ui/messages';
import { createConnector } from '../connectors/connectorActions';
import { endBox, facingSide } from '../connectors/connectorRouting';
import type { ConnectorEnd } from '../model/boardTypes';

/** How close to a side's middle, in screen pixels, a press picks that side. */
export const SIDE_PICK_PX = 16;

/** The layer a connector end would attach to under the pointer (never a connector). */
export function attachableAt(page: Point): DxhNode | null {
  const node = hitTestPoint(currentDocument(), syncedScene(), page, false);
  if (!node || (node.type === 'group' && node.connector)) return null;
  return node;
}

function endAt(info: PointerInfo): ConnectorEnd {
  const node = attachableAt(info.page);
  if (!node) return snapPoint(info.page);
  const box = endBox(currentDocument(), { nodeId: node.id, side: 'auto' });
  if (!box) return { nodeId: node.id, side: 'auto' };
  const side = facingSide(box, info.page);
  const middle = {
    top: { x: box.x + box.width / 2, y: box.y },
    right: { x: box.x + box.width, y: box.y + box.height / 2 },
    bottom: { x: box.x + box.width / 2, y: box.y + box.height },
    left: { x: box.x, y: box.y + box.height / 2 },
  }[side];
  const reach = SIDE_PICK_PX / useEditorStore.getState().camera.zoom;
  const isNearSide = Math.hypot(info.page.x - middle.x, info.page.y - middle.y) <= reach;
  return { nodeId: node.id, side: isNearSide ? side : 'auto' };
}

function sameLayer(first: ConnectorEnd, second: ConnectorEnd): boolean {
  return 'nodeId' in first && 'nodeId' in second && first.nodeId === second.nodeId;
}

export const connectorTool: Tool = {
  hover(info) {
    useEditorStore.getState().setHovered(attachableAt(info.page)?.id ?? null);
    return 'crosshair';
  },
  press(start) {
    const from = endAt(start);
    const id = createConnector(currentPageId(), from, from).id;
    let connector: ReturnType<typeof createConnector> | null = null;
    return {
      move(info) {
        if (!connector && !hasDragged(start.screen, info.screen)) return;
        const to = endAt(info);
        connector = {
          ...createConnector(
            currentPageId(),
            from,
            sameLayer(from, to) ? snapPoint(info.page) : to,
          ),
          id,
        };
        showPreview(insertNodesCommand('', [connector]).do(currentDocument()));
      },
      end() {
        if (!connector) {
          showPreview(null);
          return;
        }
        runCommand(insertNodesCommand(messages.commands.addConnector, [connector]));
        useEditorStore.getState().select([connector.id]);
        useEditorStore.getState().setTool('move');
      },
      cancel() {
        showPreview(null);
      },
    };
  },
};
