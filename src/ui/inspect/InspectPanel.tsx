// The right panel in Inspect mode: an empty state until a layer is selected, then the
// layer's name, a color format picker, its Ready for dev mark (top-level frames), its
// data mark (for React export) and its values. Values can't be changed here; clicking one copies it. The export queue and
// saved versions (with Compare) are always at the bottom.
import { Flex, Heading, View } from '@adobe/react-spectrum';
import { useInspectStore } from '../../inspect/editing/inspectState';
import type { ColorFormat } from '../../inspect/values/colorFormats';
import { EmptyState } from '../empty/EmptyState';
import { SelectionIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { PickerProp } from '../properties/fields';
import { useSelectedNodes } from '../properties/selectionEdits';
import { DataSection } from './DataSection';
import { ExportQueueSection } from './ExportQueueSection';
import { InspectSections } from './InspectSections';
import { ReadyForDevSection } from './ReadyForDevSection';
import { VersionsSection } from './VersionsSection';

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

function SelectionValues() {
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
    <>
      <View paddingX="size-200" paddingTop="size-150">
        <Flex direction="column" gap="size-100">
          <PanelTitle title={first.name} />
          <ColorFormatPicker />
        </Flex>
      </View>
      <ReadyForDevSection node={first} />
      <DataSection node={first} />
      <InspectSections node={first} />
    </>
  );
}

export function InspectPanel() {
  return (
    <section aria-label={text.panelLabel} className="dxh-inspect-panel">
      <SelectionValues />
      <ExportQueueSection />
      <VersionsSection />
    </section>
  );
}
