// Commands for components and instances: make a component, insert an instance, detach or
// reset an instance, set its component properties, switch variants, add properties, and
// combine components into a variant set. Instances are filled in by syncInstances.
import { messages } from '../../ui/messages';
import type { Command } from '../commands/command';
import { editCommand } from '../commands/editCommand';
import { insertNodesCommand } from '../commands/insertNodes';
import type { DxhDocument } from '../documentModel';
import { defaultAutoLayout, wrapInFrame } from '../layout/autoLayoutCommands';
import { createFrame } from '../nodes/createNode';
import type {
  ComponentProperty,
  DxhNode,
  FrameNode,
  InstanceInfo,
  NodeId,
} from '../nodes/nodeTypes';
import { descendants, isComponent, isInstance } from './instanceTree';
import { DEFAULT_VARIANT_PROPERTY, parseVariantName, variantName } from './variants';

const labels = messages.commands;
const SET_SPACING = 24;
const SET_PADDING = {
  top: SET_SPACING,
  right: SET_SPACING,
  bottom: SET_SPACING,
  left: SET_SPACING,
};
const SET_STROKE = '#8a63d2';

function withNode(document: DxhDocument, node: DxhNode): DxhDocument {
  return { ...document, nodes: { ...document.nodes, [node.id]: node } };
}

/** One plain frame becomes a component; anything else is wrapped in a new frame first. */
export function createComponentCommand(ids: readonly NodeId[], frameId: NodeId): Command {
  return editCommand(labels.createComponent, (document) => {
    const only = ids.length === 1 ? document.nodes[ids[0] ?? ''] : undefined;
    const plainFrame =
      only?.type === 'frame' && !only.instance && !only.component && !only.componentSet;
    const wrapped = plainFrame ? document : wrapInFrame(document, ids, frameId);
    const targetId = plainFrame ? only.id : frameId;
    const frame = wrapped.nodes[targetId];
    if (frame?.type !== 'frame') return document;
    return withNode(wrapped, { ...frame, component: { properties: [] } });
  });
}

/** A new instance of a component at a place in a parent; its layers are filled in by sync. */
export function insertInstanceCommand(
  component: FrameNode,
  instanceId: NodeId,
  placement: { parentId: string; x: number; y: number; name: string },
): Command {
  const { width, height } = component;
  const instance: FrameNode = {
    ...createFrame({ ...placement, width, height }, placement.name),
    id: instanceId,
    instance: { componentId: component.id, overrides: {}, propertyValues: {} },
  };
  return insertNodesCommand(labels.insertInstance, [instance]);
}

function withInstance(
  document: DxhDocument,
  id: NodeId,
  change: (info: InstanceInfo) => InstanceInfo,
) {
  const node = document.nodes[id];
  if (!isInstance(node) || !node.instance) return document;
  return withNode(document, { ...node, instance: change(node.instance) });
}

/** The instance becomes a plain frame with its own copies of the layers. */
export function detachInstanceCommand(id: NodeId): Command {
  return editCommand(labels.detachInstance, (document) => {
    const node = document.nodes[id];
    if (!isInstance(node)) return document;
    const nodes = { ...document.nodes };
    const plain = { ...node };
    Reflect.deleteProperty(plain, 'instance');
    nodes[id] = plain;
    for (const copy of descendants(document, node)) {
      const own = { ...copy };
      Reflect.deleteProperty(own, 'sourceId');
      nodes[copy.id] = own;
    }
    return { ...document, nodes };
  });
}

export function resetInstanceCommand(id: NodeId): Command {
  return editCommand(labels.resetInstance, (document) =>
    withInstance(document, id, (info) => ({ ...info, overrides: {}, propertyValues: {} })),
  );
}

export function setPropertyValueCommand(
  id: NodeId,
  propertyId: string,
  value: boolean | string,
): Command {
  return editCommand(labels.setProperty, (document) =>
    withInstance(document, id, (info) => ({
      ...info,
      propertyValues: { ...info.propertyValues, [propertyId]: value },
    })),
  );
}

/** Switches the instance to another variant; overrides made for the old one are dropped. */
export function changeVariantCommand(id: NodeId, componentId: NodeId): Command {
  return editCommand(labels.changeVariant, (document) =>
    withInstance(document, id, (info) => ({ ...info, componentId, overrides: {} })),
  );
}

export function addComponentPropertyCommand(
  componentId: NodeId,
  property: ComponentProperty,
): Command {
  return editCommand(labels.addProperty, (document) => {
    const component = document.nodes[componentId];
    if (!isComponent(component) || !component.component) return document;
    const properties = [...component.component.properties, property];
    return withNode(document, { ...component, component: { ...component.component, properties } });
  });
}

/** Wraps components in a set laid out in a row; names without "Name=Value" get one. */
export function combineVariantsCommand(ids: readonly NodeId[], setId: NodeId): Command {
  return editCommand(labels.combineVariants, (document) => {
    let next = document;
    const used = new Set<string>();
    ids.forEach((id, index) => {
      const node = next.nodes[id];
      if (!isComponent(node) || Object.keys(parseVariantName(node.name)).length > 0) return;
      // Each variant needs its own value, so repeated names get a number.
      const value = used.has(node.name) ? `${node.name} ${String(index + 1)}` : node.name;
      used.add(value);
      next = withNode(next, { ...node, name: variantName({ [DEFAULT_VARIANT_PROPERTY]: value }) });
    });
    const wrapped = wrapInFrame(next, ids, setId);
    const set = wrapped.nodes[setId];
    if (set?.type !== 'frame') return document;
    const first = document.nodes[ids[0] ?? ''];
    return withNode(wrapped, {
      ...set,
      name: first ? (first.name.split('=')[0] ?? first.name) : set.name,
      componentSet: true,
      autoLayout: {
        ...defaultAutoLayout('horizontal', SET_SPACING),
        padding: SET_PADDING,
        wrap: true,
      },
      layoutSizing: { horizontal: 'hug', vertical: 'hug' },
      strokes: [{ color: SET_STROKE, opacity: 1, visible: true, weight: 1, align: 'inside' }],
    });
  });
}
