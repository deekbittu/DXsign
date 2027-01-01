// Data marks: frames and groups can be marked as lists, list rows or forms, and text
// layers as fields, so the React project export writes API calls for them. Changing a
// mark is a command, so it can be undone.
import type { Command } from '../../document/commands/command';
import { editCommand } from '../../document/commands/editCommand';
import type { DataBinding, DataRole, DxhNode, NodeId } from '../../document/nodes/nodeTypes';

export type BindableNode = Extract<DxhNode, { type: 'frame' | 'group' | 'text' }>;

export function canBindData(node: DxhNode): node is BindableNode {
  return node.type === 'frame' || node.type === 'group' || node.type === 'text';
}

/** Roles a layer can take: fields are text, the rest are frames or groups. */
export function rolesFor(node: BindableNode): readonly DataRole[] {
  return node.type === 'text' ? ['field'] : ['list', 'item', 'form'];
}

function withBinding(node: BindableNode, binding: DataBinding | null): BindableNode {
  if (binding) return { ...node, dataBinding: binding };
  const { dataBinding, ...rest } = node;
  return dataBinding === undefined ? node : rest;
}

/** Sets (or, with null, removes) the data mark of the given layers. */
export function dataBindingCommand(
  label: string,
  ids: readonly NodeId[],
  binding: DataBinding | null,
): Command {
  return editCommand(label, (document) => {
    const nodes = { ...document.nodes };
    for (const id of ids) {
      const node = nodes[id];
      if (!node || !canBindData(node)) continue;
      if (binding && !rolesFor(node).includes(binding.role)) continue;
      nodes[id] = withBinding(node, binding);
    }
    return { ...document, nodes };
  });
}
