// The Data section of the Inspect panel: marks a frame or group as a list, list row or
// form, or a text layer as a field, with its name in code and the kind of sample data it
// shows. Export as React project turns these marks into API calls. Changes can be undone.
import { TextField } from '@adobe/react-spectrum';
import { useState } from 'react';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import type { DataBinding, DataRole, DxhNode, SampleKind } from '../../document/nodes/nodeTypes';
import { runCommand } from '../../editor/tools/editorContext';
import {
  canBindData,
  dataBindingCommand,
  rolesFor,
  type BindableNode,
} from '../../inspect/reactExport/dataCommands';
import { variableName } from '../../inspect/reactExport/names';
import { messages } from '../messages';
import { Note, PickerProp, PropertySection } from '../properties/fields';

const text = messages.inspect.data;
type RoleChoice = DataRole | 'none';

function setBinding(node: BindableNode, binding: DataBinding | null) {
  runCommand(dataBindingCommand(messages.commands.setDataBinding, [node.id], binding));
}

function roleOptions(node: BindableNode): Partial<Record<RoleChoice, string>> {
  const options: Partial<Record<RoleChoice, string>> = { none: text.roles.none };
  for (const role of rolesFor(node)) options[role] = text.roles[role];
  return options;
}

function changeRole(node: BindableNode, role: RoleChoice) {
  if (role === 'none') {
    setBinding(node, null);
    return;
  }
  const name =
    node.dataBinding?.name ?? (role === 'field' ? variableName(node.name, 'field') : node.name);
  setBinding(node, role === 'field' ? { role, name, sample: 'text' } : { role, name });
}

function NameInCode({ node, binding }: { node: BindableNode; binding: DataBinding }) {
  const [draft, setDraft] = useState(binding.name);
  const [shown, setShown] = useState(binding.name);
  if (shown !== binding.name) {
    // Changed elsewhere (undo): show the new name.
    setShown(binding.name);
    setDraft(binding.name);
  }
  const commit = () => {
    const name = draft.trim();
    if (name && name !== binding.name) setBinding(node, { ...binding, name });
    else setDraft(binding.name);
  };
  return (
    <TextField
      label={text.name}
      width="100%"
      value={draft}
      onChange={setDraft}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
        else event.continuePropagation();
      }}
    />
  );
}

export function DataSection({ node }: { readonly node: DxhNode }) {
  const document = useDocumentStore(selectDocument);
  const current = document.nodes[node.id];
  if (!current || !canBindData(current)) return null;
  const binding = current.dataBinding;
  return (
    <PropertySection title={text.heading}>
      {!binding && <Note>{current.type === 'text' ? text.fieldNote : text.note}</Note>}
      <PickerProp<RoleChoice>
        label={text.role}
        value={binding?.role ?? 'none'}
        options={roleOptions(current) as Record<RoleChoice, string>}
        onChange={(role) => {
          changeRole(current, role);
        }}
      />
      {binding && <NameInCode node={current} binding={binding} />}
      {binding?.role === 'field' && (
        <PickerProp<SampleKind>
          label={text.sample}
          value={binding.sample ?? 'text'}
          options={text.samples}
          onChange={(sample) => {
            setBinding(current, { ...binding, sample });
          }}
        />
      )}
    </PropertySection>
  );
}
