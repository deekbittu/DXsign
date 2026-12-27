// Actions for styles, variables and components, shared by the properties panel, the
// Assets panel and shortcuts. New items get default names; people rename them in Assets.
import { createId } from '../../document/createId';
import {
  changeVariantCommand,
  combineVariantsCommand,
  createComponentCommand,
  insertInstanceCommand,
} from '../../document/components/componentCommands';
import { isComponent } from '../../document/components/instanceTree';
import { componentSetOf } from '../../document/components/variants';
import {
  addModeCommand,
  applyStyleCommand,
  createStyleCommand,
  putVariableCommand,
  styleFromNode,
} from '../../document/library/libraryCommands';
import type { StyleId, StyleType } from '../../document/library/libraryTypes';
import type { NodeId } from '../../document/nodes/nodeTypes';
import { messages } from '../../ui/messages';
import { screenToPage, viewportCenter } from '../camera/camera';
import { useEditorStore } from '../editorStore';
import { currentDocument, currentPageId, runCommand } from '../tools/editorContext';

const HALF = 0.5;
const DEFAULT_COLOR = '#0e9f9a';
const DEFAULT_NUMBER = 8;
const text = messages.library;
const selectedIds = () => useEditorStore.getState().selectedIds;

function countOf<T>(items: Readonly<Record<string, T>>, test: (item: T) => boolean): number {
  return Object.values(items).filter(test).length;
}

/** Makes a style from the first selected layer and links every selected layer to it. */
export function createStyleFromSelection(type: StyleType): void {
  const document = currentDocument();
  const ids = selectedIds();
  const first = document.nodes[ids[0] ?? ''];
  if (!first) return;
  const index = countOf(document.styles, (style) => style.type === type) + 1;
  const style = styleFromNode(
    first,
    type,
    createId('style'),
    `${text.newStyleName[type]} ${String(index)}`,
  );
  if (style) runCommand(createStyleCommand(style, ids));
}

export function applyStyleToSelection(type: StyleType, styleId: StyleId | null): void {
  runCommand(applyStyleCommand(selectedIds(), type, styleId));
}

export function addVariable(type: 'color' | 'number'): void {
  const document = currentDocument();
  const index = countOf(document.variables.variables, (variable) => variable.type === type) + 1;
  const value = type === 'color' ? DEFAULT_COLOR : DEFAULT_NUMBER;
  const values = Object.fromEntries(document.variables.modes.map((mode) => [mode.id, value]));
  const name = type === 'color' ? text.newColorName(index) : text.newNumberName(index);
  runCommand(
    putVariableCommand({ id: createId('var'), name, type, values }, messages.commands.addVariable),
  );
}

export function addMode(): void {
  const count = currentDocument().variables.modes.length + 1;
  runCommand(addModeCommand({ id: createId('mode'), name: text.modeName(count) }));
}

export function createComponentFromSelection(): void {
  const ids = selectedIds();
  if (ids.length === 0) return;
  const frameId = createId('node');
  runCommand(createComponentCommand(ids, frameId));
  const document = currentDocument();
  useEditorStore.getState().select([document.nodes[frameId] ? frameId : (ids[0] ?? frameId)]);
}

export function combineSelectionAsVariants(): void {
  const ids = selectedIds();
  const document = currentDocument();
  if (ids.length < 2 || !ids.every((id) => isComponent(document.nodes[id]))) return;
  const setId = createId('node');
  runCommand(combineVariantsCommand(ids, setId));
  useEditorStore.getState().select([setId]);
}

/** Places an instance in the middle of the view on the current page and selects it. */
export function insertInstance(componentId: NodeId): void {
  const document = currentDocument();
  const component = document.nodes[componentId];
  if (!isComponent(component)) return;
  const { camera, viewport } = useEditorStore.getState();
  const center = screenToPage(camera, viewportCenter(viewport));
  const set = componentSetOf(document, componentId);
  const instanceId = createId('node');
  runCommand(
    insertInstanceCommand(component, instanceId, {
      parentId: currentPageId(),
      x: Math.round(center.x - component.width * HALF),
      y: Math.round(center.y - component.height * HALF),
      name: set?.name ?? component.name,
    }),
  );
  useEditorStore.getState().select([instanceId]);
}

export function changeVariant(instanceId: NodeId, componentId: NodeId): void {
  runCommand(changeVariantCommand(instanceId, componentId));
}
