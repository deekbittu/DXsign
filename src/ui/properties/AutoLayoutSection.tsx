// The Auto Layout section for selected frames: add or remove it, then direction, wrap,
// gap, padding and how children line up along and across the direction. Each change is
// one undo step, and the frame places its children again at once.
import { ActionButton, Checkbox, Flex, Grid } from '@adobe/react-spectrum';
import ArrowDown from '@spectrum-icons/workflow/ArrowDown';
import ArrowRight from '@spectrum-icons/workflow/ArrowRight';
import type { AutoLayout, FrameNode, Padding } from '../../document/nodes/nodeTypes';
import { addAutoLayoutCommand } from '../../document/layout/autoLayoutCommands';
import { removeAutoLayout } from '../../editor/actions/layoutActions';
import { messages } from '../messages';
import { ChoiceGroup } from './ChoiceGroup';
import { Note, NumberProp, PickerProp, PropertySection } from './fields';
import { commitChange, commitCommand, sharedValue } from './selectionEdits';

const text = messages.layoutProperties;
const DIRECTION_ICONS = { horizontal: <ArrowRight />, vertical: <ArrowDown /> };
const PADDING_SIDES = ['top', 'right', 'bottom', 'left'] as const;

/** Changes Auto Layout settings on every selected frame that has it. */
function commitLayout(field: string, change: Partial<AutoLayout>): void {
  commitChange(messages.commands.changeProperty(field), (node) =>
    node.type === 'frame' && node.autoLayout
      ? { autoLayout: { ...node.autoLayout, ...change } }
      : null,
  );
}

function commitPadding(field: string, change: Partial<Padding>): void {
  commitChange(messages.commands.changeProperty(field), (node) =>
    node.type === 'frame' && node.autoLayout
      ? { autoLayout: { ...node.autoLayout, padding: { ...node.autoLayout.padding, ...change } } }
      : null,
  );
}

type LayoutFrame = FrameNode & { readonly autoLayout: AutoLayout };

function SpacingFields({ frames }: { readonly frames: readonly LayoutFrame[] }) {
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      <NumberProp
        label={text.gap}
        value={sharedValue(frames, (frame) => frame.autoLayout.gap)}
        onCommit={(gap) => {
          commitLayout(text.gap, { gap });
        }}
      />
      {PADDING_SIDES.map((side) => (
        <NumberProp
          key={side}
          label={text.padding[side]}
          value={sharedValue(frames, (frame) => frame.autoLayout.padding[side])}
          minValue={0}
          onCommit={(value) => {
            commitPadding(text.padding[side], { [side]: value });
          }}
        />
      ))}
    </Grid>
  );
}

function AlignFields({ frames }: { readonly frames: readonly LayoutFrame[] }) {
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      <PickerProp
        label={text.primaryAlign}
        value={sharedValue(frames, (frame) => frame.autoLayout.primaryAlign)}
        options={text.primaryAligns}
        onChange={(primaryAlign) => {
          commitLayout(text.primaryAlign, { primaryAlign });
        }}
      />
      <PickerProp
        label={text.counterAlign}
        value={sharedValue(frames, (frame) => frame.autoLayout.counterAlign)}
        options={text.counterAligns}
        onChange={(counterAlign) => {
          commitLayout(text.counterAlign, { counterAlign });
        }}
      />
    </Grid>
  );
}

function LayoutFields({ frames }: { readonly frames: readonly LayoutFrame[] }) {
  const direction = sharedValue(frames, (frame) => frame.autoLayout.direction);
  const wrap = sharedValue(frames, (frame) => frame.autoLayout.wrap);
  return (
    <>
      <Flex gap="size-200" alignItems="center" wrap>
        <ChoiceGroup
          label={text.direction}
          value={direction}
          choices={text.directions}
          icons={DIRECTION_ICONS}
          onChange={(next) => {
            commitLayout(text.direction, { direction: next });
          }}
        />
        {direction === 'horizontal' ? (
          <Checkbox
            isSelected={wrap ?? false}
            isIndeterminate={wrap === null}
            onChange={(next) => {
              commitLayout(text.wrap, { wrap: next });
            }}
          >
            {text.wrap}
          </Checkbox>
        ) : null}
      </Flex>
      <SpacingFields frames={frames} />
      <AlignFields frames={frames} />
      <ActionButton
        alignSelf="start"
        onPress={() => {
          for (const frame of frames) removeAutoLayout(frame.id);
        }}
      >
        {text.remove}
      </ActionButton>
    </>
  );
}

function hasLayout(frame: FrameNode): frame is LayoutFrame {
  return frame.autoLayout !== undefined;
}

export function AutoLayoutSection({ frames }: { readonly frames: readonly FrameNode[] }) {
  const withLayout = frames.filter(hasLayout);
  const plain = frames.filter((frame) => !hasLayout(frame));
  const addAll = () => {
    for (const frame of plain) commitCommand(addAutoLayoutCommand(frame.id));
  };
  return (
    <PropertySection
      title={messages.properties.sections.autoLayout}
      addLabel={text.add}
      onAdd={plain.length > 0 ? addAll : undefined}
    >
      {withLayout.length === frames.length ? (
        <LayoutFields frames={withLayout} />
      ) : (
        <Note>{text.off}</Note>
      )}
    </PropertySection>
  );
}
