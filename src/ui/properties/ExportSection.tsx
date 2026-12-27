// Export settings for the selected layers (format, size and file name ending, saved in
// the file) and the button that makes the files. Copy as SVG lives in the Edit menu.
import { ActionButton, Button, Checkbox, Flex, Grid, TextField, View } from '@adobe/react-spectrum';
import Remove from '@spectrum-icons/workflow/Remove';
import { useState } from 'react';
import type { DxhNode, ExportFormat, ExportSetting } from '../../document/nodes/nodeTypes';
import { DEFAULT_EXPORT, exportSelection } from '../../editor/actions/exportActions';
import { messages } from '../messages';
import { Note, PickerProp, PropertySection } from './fields';
import { removeAt, updateAt } from './listEdits';
import { commitChange } from './selectionEdits';

const text = messages.exchange;
const label = messages.commands.changeProperty(text.sectionTitle);
type ScaleKey = keyof typeof text.scales;
/** A second setting starts as the common double-size PNG. */
const SECOND_EXPORT: ExportSetting = { format: 'png', scale: 2, suffix: '@2x' };

function commitSettings(update: (settings: readonly ExportSetting[]) => readonly ExportSetting[]) {
  commitChange(label, (node) => ({ exportSettings: update(node.exportSettings ?? []) }));
}

interface RowProps {
  readonly setting: ExportSetting;
  readonly change: (patch: Partial<ExportSetting>) => void;
}

function SettingPickers({ setting, change }: RowProps) {
  const raster = setting.format === 'png' || setting.format === 'jpg';
  return (
    <>
      {raster ? (
        <PickerProp<ScaleKey>
          label={text.scale}
          value={String(setting.scale) as ScaleKey}
          options={text.scales}
          onChange={(scale) => {
            change({ scale: Number(scale) });
          }}
        />
      ) : (
        <View alignSelf="center" paddingTop="size-200">
          <Note>{text.vectorScale}</Note>
        </View>
      )}
      <PickerProp<ExportFormat>
        label={text.format}
        value={setting.format}
        options={text.formats}
        onChange={(format) => {
          change({ format });
        }}
      />
    </>
  );
}

function SettingRow({
  setting,
  index,
}: {
  readonly setting: ExportSetting;
  readonly index: number;
}) {
  const change = (patch: Partial<ExportSetting>) => {
    commitSettings((settings) =>
      updateAt(settings, index, (current) => ({ ...current, ...patch })),
    );
  };
  return (
    <Flex direction="column" gap="size-75">
      <Grid columns={['1fr', '1fr', 'auto']} gap="size-100" alignItems="end">
        <SettingPickers setting={setting} change={change} />
        <ActionButton
          isQuiet
          aria-label={messages.properties.actions.remove}
          onPress={() => {
            commitSettings((settings) => removeAt(settings, index));
          }}
        >
          <Remove />
        </ActionButton>
      </Grid>
      <TextField
        label={text.suffix}
        width="100%"
        value={setting.suffix}
        onChange={(suffix) => {
          change({ suffix });
        }}
      />
    </Flex>
  );
}

export function ExportSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const [outlineText, setOutlineText] = useState(false);
  const first = nodes[0];
  const settings = first?.exportSettings ?? [];
  const buttonLabel =
    nodes.length === 1 && first ? text.exportButton(first.name) : text.exportSelected(nodes.length);
  return (
    <PropertySection
      title={text.sectionTitle}
      addLabel={text.addSetting}
      onAdd={() => {
        commitSettings((current) => [
          ...current,
          current.length === 0 ? DEFAULT_EXPORT : SECOND_EXPORT,
        ]);
      }}
    >
      {settings.length === 0 ? <Note>{text.noSettings}</Note> : null}
      {settings.map((setting, index) => (
        <SettingRow key={index} setting={setting} index={index} />
      ))}
      {settings.some((setting) => setting.format === 'svg') ? (
        <Checkbox isSelected={outlineText} onChange={setOutlineText}>
          {text.outlineText}
        </Checkbox>
      ) : null}
      <View>
        <Button
          variant="secondary"
          width="100%"
          onPress={() => {
            void exportSelection({ outlineText });
          }}
        >
          {buttonLabel}
        </Button>
      </View>
    </PropertySection>
  );
}
