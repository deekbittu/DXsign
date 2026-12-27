// Links fields of the selected layers to variables (colors for fill and stroke, numbers
// for the rest), and picks a frame's variable mode. Shown only once the design has
// variables, or more than one mode.
import { Grid, Item, Picker } from '@adobe/react-spectrum';
import { selectVisibleDocument, useDocumentStore } from '../../document/documentStore';
import { bindVariableCommand, setModeCommand } from '../../document/library/libraryCommands';
import {
  BINDABLE_FIELDS,
  type BindableField,
  type DxhVariable,
} from '../../document/library/libraryTypes';
import { fieldValue } from '../../document/library/variableValues';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { messages } from '../messages';
import { PropertySection } from './fields';
import { commitCommand, sharedValue } from './selectionEdits';

const text = messages.library;
const NONE = 'none';

function fieldsFor(nodes: readonly DxhNode[]): BindableField[] {
  return BINDABLE_FIELDS.filter((field) =>
    nodes.every((node) => fieldValue(node, field) !== undefined),
  );
}

interface Choice {
  readonly key: string;
  readonly name: string;
}

function ChoicePicker(props: {
  label: string;
  value: string | null;
  items: Choice[];
  onChange: (key: string) => void;
}) {
  return (
    <Picker
      label={props.label}
      width="100%"
      minWidth={0}
      selectedKey={props.value}
      placeholder={messages.properties.mixed}
      items={props.items}
      onSelectionChange={(key) => {
        if (key !== null) props.onChange(String(key));
      }}
    >
      {(item) => <Item key={item.key}>{item.name}</Item>}
    </Picker>
  );
}

function BindingPickers({
  nodes,
  list,
}: {
  nodes: readonly DxhNode[];
  list: readonly DxhVariable[];
}) {
  const ids = nodes.map((node) => node.id);
  return (
    <>
      {fieldsFor(nodes).map((field) => {
        const kind = field === 'fill' || field === 'stroke' ? 'color' : 'number';
        const items = [
          { key: NONE, name: text.noVariable },
          ...list.filter((v) => v.type === kind).map((v) => ({ key: v.id, name: v.name })),
        ];
        if (items.length === 1) return null;
        return (
          <ChoicePicker
            key={field}
            label={text.variable(text.bindableFields[field])}
            value={sharedValue(nodes, (node) => node.bindings?.[field] ?? NONE)}
            items={items}
            onChange={(key) => {
              commitCommand(bindVariableCommand(ids, field, key === NONE ? null : key));
            }}
          />
        );
      })}
    </>
  );
}

export function VariablesSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const variables = useDocumentStore((state) => selectVisibleDocument(state).variables);
  const list = Object.values(variables.variables);
  const frames = nodes.filter((node) => node.type === 'frame');
  const showModes = variables.modes.length > 1 && frames.length === nodes.length;
  if (list.length === 0 && !showModes) return null;
  const ids = nodes.map((node) => node.id);
  const modeItems = [
    { key: NONE, name: text.inheritMode },
    ...variables.modes.map((mode) => ({ key: mode.id, name: mode.name })),
  ];
  return (
    <PropertySection title={text.variables}>
      <Grid columns={['1fr', '1fr']} gap="size-100">
        {showModes ? (
          <ChoicePicker
            label={text.mode}
            value={sharedValue(frames, (frame) => frame.variableModeId ?? NONE)}
            items={modeItems}
            onChange={(key) => {
              commitCommand(setModeCommand(ids, key === NONE ? null : key));
            }}
          />
        ) : null}
        <BindingPickers nodes={nodes} list={list} />
      </Grid>
    </PropertySection>
  );
}
