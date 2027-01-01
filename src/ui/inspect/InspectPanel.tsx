// The right panel in Inspect mode: an empty state until a layer is selected, then the
// layer's name, a color format picker and its values. Values can't be changed here;
// clicking one copies it.
import { Flex, Heading, View } from '@adobe/react-spectrum';
import { useInspectStore } from '../../inspect/editing/inspectState';
import type { ColorFormat } from '../../inspect/values/colorFormats';
import { EmptyState } from '../empty/EmptyState';
import { SelectionIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { PickerProp } from '../properties/fields';
import { useSelectedNodes } from '../properties/selectionEdits';
import { InspectSections } from './InspectSections';

const text = messages.inspect;

function PanelTitle({ title }: { readonly title: string }) {
  return (
    <Heading
      level={2}
      margin={0}
      UNSAFE_style={{
        fontSize: 'var(--spectrum-global-dimension-font-size-100)',
        overflowWrap: 'anywhere',
      }}
    >
      {title}
    </Heading>
  );
}

function ColorFormatPicker() {
  const colorFormat = useInspectStore((state) => state.colorFormat);
  return (
    <PickerProp<ColorFormat>
      label={text.colorFormat}
      value={colorFormat}
      options={text.colorFormats}
      onChange={(format) => {
        useInspectStore.getState().setColorFormat(format);
      }}
    />
  );
}

export function InspectPanel() {
  const nodes = useSelectedNodes();
  const [first] = nodes;
  if (!first) {
    return (
      <EmptyState
        illustration={<SelectionIllustration />}
        title={messages.emptyStates.inspect.title}
        next={messages.emptyStates.inspect.hint}
      />
    );
  }
  if (nodes.length > 1) {
    return (
      <View paddingX="size-200" paddingY="size-150">
        <PanelTitle title={text.manySelected(nodes.length)} />
        <p>{text.pickOne}</p>
      </View>
    );
  }
  return (
    <section aria-label={text.panelLabel}>
      <View paddingX="size-200" paddingTop="size-150">
        <Flex direction="column" gap="size-100">
          <PanelTitle title={first.name} />
          <ColorFormatPicker />
        </Flex>
      </View>
      <InspectSections node={first} />
    </section>
  );
}
