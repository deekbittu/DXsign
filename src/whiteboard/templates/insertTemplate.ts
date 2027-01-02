// Adds a template to the board as one undo step, centered in the view, and selects its
// top-level layers. The first empty-board click and the Templates dialog both use it.
import { insertNodesCommand } from '../../document/commands/insertNodes';
import { screenToPage, viewportCenter } from '../../editor/camera/camera';
import { useEditorStore } from '../../editor/editorStore';
import { currentPageId, runCommand } from '../../editor/tools/editorContext';
import { messages } from '../../ui/messages';
import { buildTemplate, type TemplateId } from './templates';

export function insertTemplate(id: TemplateId): void {
  const pageId = currentPageId();
  const { camera, viewport } = useEditorStore.getState();
  const center = screenToPage(camera, viewportCenter(viewport));
  const nodes = buildTemplate(id, pageId).map((node) =>
    node.parentId === pageId
      ? { ...node, x: Math.round(node.x + center.x), y: Math.round(node.y + center.y) }
      : node,
  );
  const name = messages.whiteboard.templates[id].name;
  runCommand(insertNodesCommand(messages.commands.insertTemplate(name), nodes));
  const roots = nodes.filter((node) => node.parentId === pageId).map((node) => node.id);
  useEditorStore.getState().setTool('move');
  useEditorStore.getState().select(roots);
}
