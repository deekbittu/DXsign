// Runs after every edit, before layout: keeps instances in step with their components.
// An instance's layers are copies of the component's layers with stable IDs; each copy
// takes the component's values, then the instance's overrides, then its component
// property values. Editing a copy by hand records the changed fields as overrides.
import type { DxhDocument } from '../documentModel';
import { constrainChild } from '../layout/constraints';
import type { DxhNode, FrameNode, InstanceInfo, NodeId } from '../nodes/nodeTypes';
import { fitTextNode } from '../nodes/textFit';
import {
  closest,
  descendants,
  isComponent,
  isInstance,
  mirrorId,
  OVERRIDABLE_FIELDS,
  pickFields,
  ROOT_FIELDS,
} from './instanceTree';

/** Safety net against components that contain instances of themselves. */
const MAX_REBUILDS = 500;

type Nodes = Record<NodeId, DxhNode>;
type Fields = Record<string, unknown>;

function sameValue(a: unknown, b: unknown): boolean {
  return a === b || JSON.stringify(a) === JSON.stringify(b);
}

/** Fields of `node` that differ from `base`, limited to `fields`. */
function changedFields(node: DxhNode, base: Fields, fields: readonly string[]): Fields {
  const current = pickFields(node, fields);
  const changed: Fields = {};
  for (const field of fields) {
    if (!sameValue(current[field], base[field])) changed[field] = current[field];
  }
  return changed;
}

/** What a component layer's property values set on its copy. */
function propertyFields(component: FrameNode, info: InstanceInfo, sourceId: NodeId): Fields {
  const fields: Fields = {};
  for (const property of component.component?.properties ?? []) {
    if (!property.targetIds.includes(sourceId)) continue;
    const value = info.propertyValues[property.id] ?? property.defaultValue;
    if (property.type === 'boolean' && typeof value === 'boolean') fields.visible = value;
    if (property.type === 'text' && typeof value === 'string') fields.characters = value;
  }
  return fields;
}

class InstanceBuilder {
  constructor(
    private readonly nodes: Nodes,
    private readonly edited: ReadonlySet<NodeId>,
    private readonly queue: Set<NodeId>,
  ) {}

  /** Overrides after the hand edits made to the instance's copies in this edit. */
  private capture(instance: FrameNode, component: FrameNode, info: InstanceInfo) {
    const overrides: Record<NodeId, Fields> = { ...info.overrides };
    const record = (sourceId: NodeId, node: DxhNode, base: Fields, fields: readonly string[]) => {
      const changed = changedFields(node, base, fields);
      if (Object.keys(changed).length > 0) overrides[sourceId] = changed;
      else Reflect.deleteProperty(overrides, sourceId);
    };
    if (this.edited.has(instance.id)) {
      record(component.id, instance, pickFields(component, ROOT_FIELDS), ROOT_FIELDS);
    }
    for (const copy of descendants({ nodes: this.nodes } as DxhDocument, instance)) {
      const source = copy.sourceId ? this.nodes[copy.sourceId] : undefined;
      if (!source || !copy.sourceId || !this.edited.has(copy.id)) continue;
      if (this.ownerOf(copy) !== instance.id) continue;
      const base = {
        ...pickFields(source, OVERRIDABLE_FIELDS),
        ...propertyFields(component, info, source.id),
      };
      record(copy.sourceId, copy, base, OVERRIDABLE_FIELDS);
    }
    return overrides;
  }

  private copyOf(
    source: DxhNode,
    parentId: NodeId,
    instance: FrameNode,
    component: FrameNode,
    info: InstanceInfo,
  ) {
    const id = mirrorId(instance.id, source.id);
    const fields = { ...info.overrides[source.id], ...propertyFields(component, info, source.id) };
    let copy = { ...source, ...fields, id, parentId, sourceId: source.id } as DxhNode;
    if (copy.type === 'text' && 'characters' in fields)
      copy = fitTextNode(copy, { characters: copy.characters });
    if (parentId === instance.id) copy = constrainChild(copy, component, instance);
    if (copy.type === 'frame' && copy.instance) {
      // A nested instance keeps its own overrides and is rebuilt from its own component.
      this.queue.add(id);
      const old = this.nodes[id];
      const kept = old?.type === 'frame' ? old : undefined;
      return { ...copy, instance: kept?.instance ?? copy.instance, childIds: kept?.childIds ?? [] };
    }
    if (copy.type === 'frame' || copy.type === 'group') {
      const childIds = copy.childIds.map((childId) => mirrorId(instance.id, childId));
      copy = { ...copy, childIds };
    }
    return copy;
  }

  /** The nearest instance above a copy: copies inside a nested instance belong to it. */
  private ownerOf(copy: DxhNode): NodeId | undefined {
    for (let node = this.nodes[copy.parentId]; node; node = this.nodes[node.parentId]) {
      if (isInstance(node)) return node.id;
    }
    return undefined;
  }

  rebuild(instanceId: NodeId): void {
    const instance = this.nodes[instanceId];
    if (!isInstance(instance) || !instance.instance) return;
    const component = this.nodes[instance.instance.componentId];
    if (!isComponent(component)) return;
    const overrides = this.capture(instance, component, instance.instance);
    const info: InstanceInfo = { ...instance.instance, overrides };
    const keep = new Set<NodeId>();
    const visit = (source: DxhNode, parentId: NodeId) => {
      const copy = this.copyOf(source, parentId, instance, component, info);
      keep.add(copy.id);
      if (!sameValue(this.nodes[copy.id], copy)) this.nodes[copy.id] = copy;
      if (copy.type === 'frame' && copy.instance) {
        for (const inner of descendants({ nodes: this.nodes } as DxhDocument, copy))
          keep.add(inner.id);
        return;
      }
      if (source.type !== 'frame' && source.type !== 'group') return;
      for (const childId of source.childIds) {
        const child = this.nodes[childId];
        if (child) visit(child, copy.id);
      }
    };
    for (const childId of component.childIds) {
      const child = this.nodes[childId];
      if (child) visit(child, instance.id);
    }
    for (const old of descendants({ nodes: this.nodes } as DxhDocument, instance)) {
      if (!keep.has(old.id)) Reflect.deleteProperty(this.nodes, old.id);
    }
    const root = {
      ...instance,
      ...pickFields(component, ROOT_FIELDS),
      ...overrides[component.id],
      instance: info,
      childIds: component.childIds.map((childId) => mirrorId(instance.id, childId)),
    } as FrameNode;
    if (!sameValue(instance, root)) this.nodes[instance.id] = root;
  }
}

/** Instances to rebuild: edited ones, ones holding edited copies, and ones of edited components. */
function dirtyInstances(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[],
): Set<NodeId> {
  const dirty = new Set<NodeId>();
  const components = new Set<NodeId>();
  for (const id of ids) {
    const inDocument = after.nodes[id] ? after : before;
    const owner = closest(inDocument, id, (node) => isInstance(node) || isComponent(node));
    if (isInstance(owner)) dirty.add(owner.id);
    const component = closest(inDocument, id, isComponent);
    if (component) components.add(component.id);
  }
  if (components.size === 0) return dirty;
  for (const node of Object.values(after.nodes)) {
    if (isInstance(node) && node.instance && components.has(node.instance.componentId))
      dirty.add(node.id);
  }
  return dirty;
}

/** The edited document with every affected instance rebuilt from its component. */
export function syncInstances(
  before: DxhDocument,
  after: DxhDocument,
  ids: readonly NodeId[],
): DxhDocument {
  const queue = dirtyInstances(before, after, ids);
  if (queue.size === 0) return after;
  const nodes: Nodes = { ...after.nodes };
  const builder = new InstanceBuilder(nodes, new Set(ids), queue);
  for (let count = 0; count < MAX_REBUILDS && queue.size > 0; count += 1) {
    const [next] = queue;
    if (next === undefined) break;
    queue.delete(next);
    builder.rebuild(next);
  }
  return { ...after, nodes };
}
