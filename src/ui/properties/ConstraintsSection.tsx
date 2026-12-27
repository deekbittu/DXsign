// How the selected layers resize: constraints for layers in a plain frame (how they follow
// when the frame is resized), and fixed, hug or fill sizing where Auto Layout makes those
// possible. Hidden when neither applies.
import { Grid } from '@adobe/react-spectrum';
import { DEFAULT_CONSTRAINTS } from '../../document/layout/constraints';
import { allowedSizingModes, FIXED_SIZING } from '../../document/layout/layoutSizing';
import type { DxhNode, LayoutSizing, LayoutSizingMode } from '../../document/nodes/nodeTypes';
import { messages } from '../messages';
import { PickerProp, PropertySection } from './fields';
import { commitChange, sharedValue } from './selectionEdits';

const text = messages.layoutProperties;

interface Placed {
  readonly node: DxhNode;
  readonly parent: DxhNode | undefined;
}

function isInPlainFrame({ parent }: Placed): boolean {
  return parent?.type === 'frame' && !parent.autoLayout;
}

function commonModes(items: readonly Placed[]): LayoutSizingMode[] {
  const lists = items.map(({ node, parent }) => allowedSizingModes(node, parent));
  return (lists[0] ?? []).filter((mode) => lists.every((list) => list.includes(mode)));
}

function ConstraintFields({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const read = (node: DxhNode) => node.constraints ?? DEFAULT_CONSTRAINTS;
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      <PickerProp
        label={text.horizontalConstraint}
        value={sharedValue(nodes, (node) => read(node).horizontal)}
        options={text.horizontalConstraints}
        onChange={(horizontal) => {
          commitChange(messages.commands.changeProperty(text.horizontalConstraint), (node) => ({
            constraints: { ...read(node), horizontal },
          }));
        }}
      />
      <PickerProp
        label={text.verticalConstraint}
        value={sharedValue(nodes, (node) => read(node).vertical)}
        options={text.verticalConstraints}
        onChange={(vertical) => {
          commitChange(messages.commands.changeProperty(text.verticalConstraint), (node) => ({
            constraints: { ...read(node), vertical },
          }));
        }}
      />
    </Grid>
  );
}

function SizingFields({ nodes, modes }: { nodes: readonly DxhNode[]; modes: LayoutSizingMode[] }) {
  const read = (node: DxhNode) => node.layoutSizing ?? FIXED_SIZING;
  const options: Readonly<Record<string, string>> = Object.fromEntries(
    modes.map((mode) => [mode, text.sizings[mode]]),
  );
  const commit = (axis: keyof LayoutSizing, label: string) => (mode: string) => {
    const match = modes.find((option) => option === mode);
    if (!match) return;
    commitChange(messages.commands.changeProperty(label), (node) => ({
      layoutSizing: { ...read(node), [axis]: match },
    }));
  };
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      <PickerProp
        label={text.width}
        value={sharedValue(nodes, (node) => read(node).horizontal)}
        options={options}
        onChange={commit('horizontal', text.width)}
      />
      <PickerProp
        label={text.height}
        value={sharedValue(nodes, (node) => read(node).vertical)}
        options={options}
        onChange={commit('vertical', text.height)}
      />
    </Grid>
  );
}

export function ConstraintsSection({ items }: { readonly items: readonly Placed[] }) {
  const nodes = items.map((item) => item.node);
  const constrained = items.length > 0 && items.every(isInPlainFrame);
  const modes = commonModes(items);
  if (!constrained && modes.length < 2) return null;
  return (
    <PropertySection title={messages.properties.sections.constraints}>
      {constrained ? <ConstraintFields nodes={nodes} /> : null}
      {modes.length > 1 ? <SizingFields nodes={nodes} modes={modes} /> : null}
    </PropertySection>
  );
}
