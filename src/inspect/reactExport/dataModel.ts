// Finds the data the exported project needs: every frame or group marked as a list (with
// its item template and the fields inside it) or as a form (with its fields). Lists and
// forms with the same name share one entry, so they share one API call.
import type { DxhDocument } from '../../document/documentModel';
import type { DxhNode, NodeId, SampleKind } from '../../document/nodes/nodeTypes';
import { isContainer } from '../../document/nodes/nodeTypes';
import { NameRegistry, pascalName, variableName } from './names';

export interface FieldSpec {
  /** Property name in code. */
  readonly key: string;
  readonly sample: SampleKind;
}

export interface DataSpec {
  readonly kind: 'list' | 'form';
  /** The name the designer gave, such as "Orders". */
  readonly label: string;
  /** Variable name, such as "orders". */
  readonly variable: string;
  /** Type name, such as "OrdersItem" or "SignupValues". */
  readonly typeName: string;
  /** API function, such as "getOrders" or "submitSignup". */
  readonly functionName: string;
  readonly fields: FieldSpec[];
}

export interface DataModel {
  readonly specs: readonly DataSpec[];
  /** The list or form spec for each marked frame or group. */
  readonly byNode: ReadonlyMap<NodeId, DataSpec>;
  /** The item template of each list, by the list's ID. */
  readonly templates: ReadonlyMap<NodeId, NodeId>;
  /** Field keys for text layers marked as fields, by layer ID. */
  readonly fieldKeys: ReadonlyMap<NodeId, string>;
}

function descendants(document: DxhDocument, node: DxhNode): DxhNode[] {
  if (!isContainer(node)) return [];
  return node.childIds.flatMap((id) => {
    const child = document.nodes[id];
    return child ? [child, ...descendants(document, child)] : [];
  });
}

function newSpec(kind: 'list' | 'form', label: string, names: NameRegistry): DataSpec {
  const variable = names.take(variableName(label, kind));
  const pascal = pascalName(variable, 'Data');
  return {
    kind,
    label,
    variable,
    typeName: `${pascal}${kind === 'list' ? 'Item' : 'Values'}`,
    functionName: `${kind === 'list' ? 'get' : 'submit'}${pascal}`,
    fields: [],
  };
}

function addFields(
  document: DxhDocument,
  root: DxhNode,
  spec: DataSpec,
  keys: Map<NodeId, string>,
) {
  for (const node of descendants(document, root)) {
    const binding = node.type === 'text' ? node.dataBinding : undefined;
    if (binding?.role !== 'field') continue;
    const key = variableName(binding.name, 'field');
    if (!spec.fields.some((field) => field.key === key)) {
      spec.fields.push({ key, sample: binding.sample ?? 'text' });
    }
    keys.set(node.id, key);
  }
}

function templateOf(document: DxhDocument, list: DxhNode): DxhNode | undefined {
  if (!isContainer(list)) return undefined;
  const children = list.childIds.flatMap((id) => document.nodes[id] ?? []);
  const marked = children.find(
    (child) => 'dataBinding' in child && child.dataBinding.role === 'item',
  );
  return marked ?? children[children.length - 1];
}

/** The lists and forms inside the given frames. */
export function collectDataModel(document: DxhDocument, frameIds: readonly NodeId[]): DataModel {
  const names = new NameRegistry();
  const byLabel = new Map<string, DataSpec>();
  const byNode = new Map<NodeId, DataSpec>();
  const templates = new Map<NodeId, NodeId>();
  const fieldKeys = new Map<NodeId, string>();
  const frames = frameIds.flatMap((id) => document.nodes[id] ?? []);
  for (const node of frames.flatMap((frame) => [frame, ...descendants(document, frame)])) {
    const binding = node.type === 'frame' || node.type === 'group' ? node.dataBinding : undefined;
    if (binding?.role !== 'list' && binding?.role !== 'form') continue;
    const labelKey = `${binding.role}:${binding.name.toLowerCase()}`;
    const spec = byLabel.get(labelKey) ?? newSpec(binding.role, binding.name, names);
    byLabel.set(labelKey, spec);
    byNode.set(node.id, spec);
    const template = binding.role === 'list' ? templateOf(document, node) : node;
    if (template && binding.role === 'list') templates.set(node.id, template.id);
    if (template) addFields(document, template, spec, fieldKeys);
  }
  return { specs: [...byLabel.values()], byNode, templates, fieldKeys };
}
