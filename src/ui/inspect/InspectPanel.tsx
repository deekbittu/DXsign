// The right panel in Inspect mode: an empty state until a layer is selected, then the
// selected layer's values. Values can't be changed here; Inspect is for reading a design.
import { Heading, View } from '@adobe/react-spectrum';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { formatDistance } from '../../inspect/measure/spacing';
import { useMeasurement } from '../../inspect/measure/useMeasurement';
import { EmptyState } from '../empty/EmptyState';
import { SelectionIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { PropertySection } from '../properties/fields';
import { useSelectedNodes } from '../properties/selectionEdits';
import { ValueRow } from './ValueRow';

const text = messages.inspect;

function LayoutValues({ node }: { readonly node: DxhNode }) {
  return (
    <PropertySection title={text.sections.layout}>
      <ValueRow label={text.fields.width} value={formatDistance(node.width)} />
      <ValueRow label={text.fields.height} value={formatDistance(node.height)} />
      <ValueRow label={text.fields.x} value={formatDistance(node.x)} />
      <ValueRow label={text.fields.y} value={formatDistance(node.y)} />
      {node.rotation === 0 ? null : (
        <ValueRow
          label={text.fields.rotation}
          value={text.degrees(formatDistance(node.rotation))}
        />
      )}
    </PropertySection>
  );
}

/** The space to the layer being measured to, the same numbers as the red lines. */
function SpacingValues() {
  const measurement = useMeasurement();
  if (!measurement) return null;
  return (
    <PropertySection title={text.spacingTo(measurement.otherName)}>
      {measurement.lines.map((line) => (
        <ValueRow
          key={line.side}
          label={text.sides[line.side]}
          value={formatDistance(line.distance)}
        />
      ))}
    </PropertySection>
  );
}

function PanelTitle({ title }: { readonly title: string }) {
  return (
    <View paddingX="size-200" paddingTop="size-150">
      <Heading
        level={2}
        margin={0}
        UNSAFE_style={{ fontSize: 'var(--spectrum-global-dimension-font-size-100)' }}
      >
        {title}
      </Heading>
    </View>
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
      <>
        <PanelTitle title={text.manySelected(nodes.length)} />
        <View paddingX="size-200" paddingY="size-100">
          {text.pickOne}
        </View>
      </>
    );
  }
  return (
    <section aria-label={text.panelLabel}>
      <PanelTitle title={first.name} />
      <LayoutValues node={first} />
      <SpacingValues />
    </section>
  );
}
