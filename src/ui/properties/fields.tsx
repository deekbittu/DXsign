// Small, consistent controls for the properties panel: number fields, pickers, color
// swatches, a section heading with an add button, and the show/remove buttons of a row.
import {
  ActionButton,
  ColorEditor,
  ColorPicker,
  Flex,
  Heading,
  Item,
  NumberField,
  Picker,
  Text,
  View,
} from '@adobe/react-spectrum';
import Add from '@spectrum-icons/workflow/Add';
import Remove from '@spectrum-icons/workflow/Remove';
import Visibility from '@spectrum-icons/workflow/Visibility';
import VisibilityOff from '@spectrum-icons/workflow/VisibilityOff';
import type { ReactNode } from 'react';
import { messages } from '../messages';

const actions = messages.properties.actions;

interface NumberPropProps {
  readonly label: string;
  /** null when the selected layers differ; the field then shows empty. */
  readonly value: number | null;
  readonly onCommit: (value: number) => void;
  readonly minValue?: number;
  readonly maxValue?: number;
  readonly step?: number;
  readonly formatOptions?: Intl.NumberFormatOptions;
}

export function NumberProp(props: NumberPropProps) {
  const { label, value, onCommit, ...limits } = props;
  return (
    <NumberField
      label={label}
      value={value ?? Number.NaN}
      onChange={(next) => {
        if (Number.isFinite(next)) onCommit(next);
      }}
      hideStepper
      width="100%"
      minWidth={0}
      {...limits}
    />
  );
}

const PERCENT = { style: 'percent' } as const;
const PERCENT_STEP = 0.01;

/** Opacity from 0 to 100%. */
export function OpacityProp(props: {
  readonly value: number | null;
  readonly onCommit: (value: number) => void;
  readonly label?: string;
}) {
  return (
    <NumberProp
      label={props.label ?? messages.properties.fields.opacity}
      value={props.value}
      minValue={0}
      maxValue={1}
      step={PERCENT_STEP}
      formatOptions={PERCENT}
      onCommit={props.onCommit}
    />
  );
}

interface PickerPropProps<Key extends string> {
  readonly label: string;
  readonly value: Key | null;
  readonly options: Readonly<Record<Key, string>>;
  readonly onChange: (value: Key) => void;
}

export function PickerProp<Key extends string>({
  label,
  value,
  options,
  onChange,
}: PickerPropProps<Key>) {
  const entries = Object.entries(options) as [Key, string][];
  return (
    <Picker
      label={label}
      selectedKey={value}
      placeholder={messages.properties.mixed}
      width="100%"
      minWidth={0}
      onSelectionChange={(key) => {
        const match = entries.find(([option]) => option === key);
        if (match) onChange(match[0]);
      }}
      items={entries.map(([key, text]) => ({ key, text }))}
    >
      {(entry) => <Item key={entry.key}>{entry.text}</Item>}
    </Picker>
  );
}

interface ColorPropProps {
  readonly label: string;
  readonly value: string;
  /** Called for every change while dragging; the caller records one undo step. */
  readonly onChange: (hex: string) => void;
}

export function ColorProp({ label, value, onChange }: ColorPropProps) {
  return (
    <ColorPicker
      aria-label={label}
      value={value}
      size="S"
      onChange={(color) => {
        onChange(color.toString('hex').toLowerCase());
      }}
    >
      <ColorEditor hideAlphaChannel />
    </ColorPicker>
  );
}

interface SectionProps {
  readonly title: string;
  readonly addLabel?: string;
  readonly onAdd?: (() => void) | undefined;
  readonly children: ReactNode;
}

export function PropertySection({ title, addLabel, onAdd, children }: SectionProps) {
  return (
    <View paddingX="size-200" paddingY="size-150" borderBottomWidth="thin" borderColor="default">
      <Flex alignItems="center" justifyContent="space-between">
        <Heading
          level={3}
          margin={0}
          UNSAFE_style={{ fontSize: 'var(--spectrum-global-dimension-font-size-75)' }}
        >
          {title}
        </Heading>
        {onAdd && addLabel ? (
          <ActionButton isQuiet aria-label={addLabel} onPress={onAdd}>
            <Add />
          </ActionButton>
        ) : null}
      </Flex>
      <Flex direction="column" gap="size-100" marginTop="size-100">
        {children}
      </Flex>
    </View>
  );
}

interface RowActionsProps {
  readonly visible: boolean;
  readonly onToggle: () => void;
  readonly onRemove: () => void;
}

export function RowActions({ visible, onToggle, onRemove }: RowActionsProps) {
  return (
    <Flex gap="size-50" alignSelf="end">
      <ActionButton isQuiet aria-label={visible ? actions.hide : actions.show} onPress={onToggle}>
        {visible ? <Visibility /> : <VisibilityOff />}
      </ActionButton>
      <ActionButton isQuiet aria-label={actions.remove} onPress={onRemove}>
        <Remove />
      </ActionButton>
    </Flex>
  );
}

/** Grey one-line note, used for empty lists. */
export function Note({ children }: { readonly children: ReactNode }) {
  return (
    <Text
      UNSAFE_style={{
        color: 'var(--spectrum-global-color-gray-700)',
        fontSize: 'var(--spectrum-global-dimension-font-size-75)',
      }}
    >
      {children}
    </Text>
  );
}
