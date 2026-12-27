// The Text section for selected text layers: font, size, line height, letter spacing,
// alignment and how the box sizes, plus buttons to add fonts. Each change is one undo step,
// and auto-sized boxes are measured again.
import { ActionButton, Flex, Grid, NumberField } from '@adobe/react-spectrum';
import AlignBottom from '@spectrum-icons/workflow/AlignBottom';
import AlignMiddle from '@spectrum-icons/workflow/AlignMiddle';
import AlignTop from '@spectrum-icons/workflow/AlignTop';
import TextAlignCenter from '@spectrum-icons/workflow/TextAlignCenter';
import TextAlignJustify from '@spectrum-icons/workflow/TextAlignJustify';
import TextAlignLeft from '@spectrum-icons/workflow/TextAlignLeft';
import TextAlignRight from '@spectrum-icons/workflow/TextAlignRight';
import type { TextNode } from '../../document/nodes/nodeTypes';
import { canUseLocalFonts } from '../../fonts/addFonts';
import { messages } from '../messages';
import { ChoiceGroup } from './ChoiceGroup';
import { NumberProp, PropertySection } from './fields';
import { commitChange, sharedValue } from './selectionEdits';
import { StylePicker } from './StylePicker';
import { TextFontFields } from './TextFontFields';
import { addFontFile, addLocalFonts } from './textFontActions';

const text = messages.textProperties;
const MIN_FONT_SIZE = 1;

function commitText(field: string, change: Partial<TextNode>): void {
  commitChange(messages.commands.changeProperty(field), (node) =>
    node.type === 'text' ? change : null,
  );
}

function SpacingFields({ nodes }: { readonly nodes: readonly TextNode[] }) {
  const lineHeight = sharedValue(nodes, (node) => node.lineHeight);
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      <NumberProp
        label={text.size}
        value={sharedValue(nodes, (node) => node.fontSize)}
        minValue={MIN_FONT_SIZE}
        onCommit={(fontSize) => {
          commitText(text.size, { fontSize });
        }}
      />
      <NumberField
        label={text.lineHeight}
        value={lineHeight ?? Number.NaN}
        description={lineHeight === null ? text.auto : undefined}
        minValue={0}
        hideStepper
        width="100%"
        minWidth={0}
        onChange={(next) => {
          commitText(text.lineHeight, { lineHeight: Number.isFinite(next) ? next : null });
        }}
      />
      <NumberProp
        label={text.letterSpacing}
        value={sharedValue(nodes, (node) => node.letterSpacing)}
        onCommit={(letterSpacing) => {
          commitText(text.letterSpacing, { letterSpacing });
        }}
      />
    </Grid>
  );
}

const ALIGN_ICONS = {
  left: <TextAlignLeft />,
  center: <TextAlignCenter />,
  right: <TextAlignRight />,
  justify: <TextAlignJustify />,
};
const VERTICAL_ICONS = { top: <AlignTop />, middle: <AlignMiddle />, bottom: <AlignBottom /> };

function LayoutFields({ nodes }: { readonly nodes: readonly TextNode[] }) {
  return (
    <>
      <Flex gap="size-100" wrap>
        <ChoiceGroup
          label={text.align}
          value={sharedValue(nodes, (node) => node.textAlign)}
          choices={text.alignments}
          icons={ALIGN_ICONS}
          onChange={(textAlign) => {
            commitText(text.align, { textAlign });
          }}
        />
        <ChoiceGroup
          label={text.verticalAlign}
          value={sharedValue(nodes, (node) => node.verticalAlign)}
          choices={text.verticalAlignments}
          icons={VERTICAL_ICONS}
          onChange={(verticalAlign) => {
            commitText(text.verticalAlign, { verticalAlign });
          }}
        />
      </Flex>
      <ChoiceGroup
        label={text.sizing}
        value={sharedValue(nodes, (node) => node.sizing)}
        choices={text.sizings}
        onChange={(sizing) => {
          commitText(text.sizing, { sizing });
        }}
      />
    </>
  );
}

export function TextSection({ nodes }: { readonly nodes: readonly TextNode[] }) {
  return (
    <PropertySection title={messages.properties.sections.text}>
      <StylePicker type="text" nodes={nodes} />
      <TextFontFields nodes={nodes} />
      <SpacingFields nodes={nodes} />
      <LayoutFields nodes={nodes} />
      <Flex gap="size-100" wrap>
        <ActionButton onPress={() => void addFontFile()}>{text.addFontFiles}</ActionButton>
        {canUseLocalFonts() ? (
          <ActionButton onPress={() => void addLocalFonts()}>{text.useLocalFonts}</ActionButton>
        ) : null}
      </Flex>
    </PropertySection>
  );
}
