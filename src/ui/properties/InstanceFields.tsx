// Controls for one selected instance: which component it uses, a picker per variant
// property, a checkbox or text field per component property, and reset, detach and
// select-main buttons.
import { ActionButton, Checkbox, Flex, TextField } from '@adobe/react-spectrum';
import {
  detachInstanceCommand,
  resetInstanceCommand,
  setPropertyValueCommand,
} from '../../document/components/componentCommands';
import { isComponent } from '../../document/components/instanceTree';
import {
  componentSetOf,
  findVariant,
  parseVariantName,
  setVariants,
  variantOptions,
} from '../../document/components/variants';
import type { DxhDocument } from '../../document/documentModel';
import { pageIdOf } from '../../document/geometry/nodeTransform';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { changeVariant } from '../../editor/actions/libraryActions';
import { useEditorStore } from '../../editor/editorStore';
import { messages } from '../messages';
import { Note, PickerProp } from './fields';
import { commitCommand } from './selectionEdits';

const text = messages.library;

function VariantPickers({
  instance,
  component,
  document,
}: {
  instance: FrameNode;
  component: FrameNode;
  document: DxhDocument;
}) {
  const set = componentSetOf(document, component.id);
  if (!set) return null;
  const variants = setVariants(document, set);
  const current = parseVariantName(component.name);
  return (
    <>
      {Object.entries(variantOptions(variants)).map(([key, values]) => (
        <PickerProp
          key={key}
          label={key}
          value={current[key] ?? null}
          options={Object.fromEntries(values.map((value) => [value, value]))}
          onChange={(value) => {
            const target = findVariant(variants, current, key, value);
            if (target && target.id !== component.id) changeVariant(instance.id, target.id);
          }}
        />
      ))}
    </>
  );
}

function PropertyFields({ instance, component }: { instance: FrameNode; component: FrameNode }) {
  const values = instance.instance?.propertyValues ?? {};
  const set = (id: string, value: boolean | string) => {
    commitCommand(setPropertyValueCommand(instance.id, id, value));
  };
  return (
    <>
      {(component.component?.properties ?? []).map((property) => {
        const value = values[property.id] ?? property.defaultValue;
        return property.type === 'boolean' ? (
          <Checkbox
            key={property.id}
            isSelected={value === true}
            onChange={(next) => {
              set(property.id, next);
            }}
          >
            {property.name}
          </Checkbox>
        ) : (
          <TextField
            key={property.id}
            label={property.name}
            width="100%"
            value={String(value)}
            onChange={(next) => {
              set(property.id, next);
            }}
          />
        );
      })}
    </>
  );
}

function selectMain(document: DxhDocument, component: FrameNode): void {
  const editor = useEditorStore.getState();
  editor.setCurrentPage(pageIdOf(document, component));
  editor.select([component.id]);
}

function InstanceButtons({
  instance,
  component,
  document,
}: {
  instance: FrameNode;
  component: FrameNode;
  document: DxhDocument;
}) {
  return (
    <Flex gap="size-100" wrap>
      <ActionButton
        onPress={() => {
          selectMain(document, component);
        }}
      >
        {text.selectComponent}
      </ActionButton>
      <ActionButton
        onPress={() => {
          commitCommand(resetInstanceCommand(instance.id));
        }}
      >
        {text.resetInstance}
      </ActionButton>
      <ActionButton
        onPress={() => {
          commitCommand(detachInstanceCommand(instance.id));
        }}
      >
        {text.detachInstance}
      </ActionButton>
    </Flex>
  );
}

export function InstanceFields({
  instance,
  document,
}: {
  readonly instance: FrameNode;
  readonly document: DxhDocument;
}) {
  const component = document.nodes[instance.instance?.componentId ?? ''];
  if (!isComponent(component)) return <Note>{text.componentMissing}</Note>;
  const set = componentSetOf(document, component.id);
  return (
    <>
      <Note>{text.instanceOf(set?.name ?? component.name)}</Note>
      <VariantPickers instance={instance} component={component} document={document} />
      <PropertyFields instance={instance} component={component} />
      <InstanceButtons instance={instance} component={component} document={document} />
    </>
  );
}
