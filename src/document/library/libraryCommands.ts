// Commands for the design's styles and variables: create, change, rename and delete them,
// link layers to them or unlink layers, add and rename modes, and pick a frame's mode.
// The values are copied into layers by syncLibrary, which every command runs.
import { messages } from '../../ui/messages';
import type { Command } from '../commands/command';
import { editCommand } from '../commands/editCommand';
import type { DxhDocument } from '../documentModel';
import type { DxhNode, NodeId } from '../nodes/nodeTypes';
import type {
  BindableField,
  DxhStyle,
  DxhVariable,
  ModeId,
  StyleId,
  StyleType,
  TextStyleValue,
  VariableId,
  VariableMode,
} from './libraryTypes';

const labels = messages.commands;

/** The style value of a layer, for creating a style from it. Null when it has none. */
export function styleFromNode(
  node: DxhNode,
  type: StyleType,
  id: StyleId,
  name: string,
): DxhStyle | null {
  if (type === 'fill') return { id, name, type, paints: node.fills };
  if (type === 'effect') return { id, name, type, effects: node.effects };
  if (node.type !== 'text') return null;
  const text: TextStyleValue = {
    fontFamily: node.fontFamily,
    fontWeight: node.fontWeight,
    italic: node.italic,
    fontSize: node.fontSize,
    lineHeight: node.lineHeight,
    letterSpacing: node.letterSpacing,
  };
  return { id, name, type, text };
}

function updateNodes(
  document: DxhDocument,
  ids: readonly NodeId[],
  change: (node: DxhNode) => DxhNode,
) {
  const nodes = { ...document.nodes };
  for (const id of ids) {
    const node = nodes[id];
    if (node) nodes[id] = change(node);
  }
  return { ...document, nodes };
}

function withLink(
  node: DxhNode,
  key: 'styleIds' | 'bindings',
  field: string,
  value: string | null,
): DxhNode {
  const links: Record<string, string> = { ...node[key] };
  if (value) links[field] = value;
  else Reflect.deleteProperty(links, field);
  const next: Record<string, unknown> = { ...node, [key]: links };
  if (Object.keys(links).length === 0) Reflect.deleteProperty(next, key);
  return next as unknown as DxhNode;
}

/** Links layers to a style (or unlinks them with null, keeping their current values). */
export function linkStyle(
  document: DxhDocument,
  ids: readonly NodeId[],
  type: StyleType,
  styleId: StyleId | null,
) {
  return updateNodes(document, ids, (node) => withLink(node, 'styleIds', type, styleId));
}

export function createStyleCommand(style: DxhStyle, linkIds: readonly NodeId[]): Command {
  return editCommand(labels.createStyle, (document) =>
    linkStyle(
      { ...document, styles: { ...document.styles, [style.id]: style } },
      linkIds,
      style.type,
      style.id,
    ),
  );
}

export function applyStyleCommand(
  ids: readonly NodeId[],
  type: StyleType,
  styleId: StyleId | null,
): Command {
  const label = styleId ? labels.applyStyle : labels.detachStyle;
  return editCommand(label, (document) => linkStyle(document, ids, type, styleId));
}

export function updateStyleCommand(style: DxhStyle, label: string = labels.renameStyle): Command {
  return editCommand(label, (document) => ({
    ...document,
    styles: { ...document.styles, [style.id]: style },
  }));
}

export function deleteStyleCommand(styleId: StyleId): Command {
  return editCommand(labels.deleteStyle, (document) => {
    const styles = { ...document.styles };
    Reflect.deleteProperty(styles, styleId);
    return { ...document, styles };
  });
}

function withVariables(
  document: DxhDocument,
  variables: Record<VariableId, DxhVariable>,
): DxhDocument {
  return { ...document, variables: { ...document.variables, variables } };
}

export function putVariableCommand(variable: DxhVariable, label: string): Command {
  return editCommand(label, (document) =>
    withVariables(document, { ...document.variables.variables, [variable.id]: variable }),
  );
}

export function deleteVariableCommand(variableId: VariableId): Command {
  return editCommand(labels.deleteVariable, (document) => {
    const variables = { ...document.variables.variables };
    Reflect.deleteProperty(variables, variableId);
    return withVariables(document, variables);
  });
}

/** A new mode starts with every variable's value from the first mode. */
export function addModeCommand(mode: VariableMode): Command {
  return editCommand(labels.addMode, (document) => {
    const first = document.variables.modes[0]?.id;
    const variables: Record<VariableId, DxhVariable> = {};
    for (const [id, variable] of Object.entries(document.variables.variables)) {
      const value = first === undefined ? undefined : variable.values[first];
      variables[id] =
        value === undefined
          ? variable
          : { ...variable, values: { ...variable.values, [mode.id]: value } };
    }
    return { ...document, variables: { modes: [...document.variables.modes, mode], variables } };
  });
}

export function renameModeCommand(modeId: ModeId, name: string): Command {
  return editCommand(labels.renameMode, (document) => ({
    ...document,
    variables: {
      ...document.variables,
      modes: document.variables.modes.map((mode) =>
        mode.id === modeId ? { ...mode, name } : mode,
      ),
    },
  }));
}

export function bindVariableCommand(
  ids: readonly NodeId[],
  field: BindableField,
  variableId: VariableId | null,
): Command {
  return editCommand(labels.bindVariable, (document) =>
    updateNodes(document, ids, (node) => withLink(node, 'bindings', field, variableId)),
  );
}

/** Picks the variable mode of frames (null: the same as their parent). */
export function setModeCommand(frameIds: readonly NodeId[], modeId: ModeId | null): Command {
  return editCommand(labels.setMode, (document) =>
    updateNodes(document, frameIds, (node) => {
      if (node.type !== 'frame') return node;
      if (modeId) return { ...node, variableModeId: modeId };
      const next = { ...node };
      Reflect.deleteProperty(next, 'variableModeId');
      return next;
    }),
  );
}
