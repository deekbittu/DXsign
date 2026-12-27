// The strokes of the selected layers (color, opacity, weight and position), and for lines
// the start and end caps, such as an arrowhead.
import { Flex, Grid, View } from '@adobe/react-spectrum';
import type { DxhNode, LineCap, Stroke, StrokeAlign } from '../../document/nodes/nodeTypes';
import { newStroke } from '../../document/nodes/paintDefaults';
import { messages } from '../messages';
import {
  ColorProp,
  Note,
  NumberProp,
  OpacityProp,
  PickerProp,
  PropertySection,
  RowActions,
} from './fields';
import { removeAt, updateAt } from './listEdits';
import { commitChange, previewChange, sharedValue, type NodeChange } from './selectionEdits';

const text = messages.properties;
const label = messages.commands.changeProperty(text.sections.stroke);

function onStroke(index: number, update: (stroke: Stroke) => Stroke): NodeChange {
  return (node) =>
    node.strokes[index] ? { strokes: updateAt(node.strokes, index, update) } : null;
}

function commitStroke(index: number, update: (stroke: Stroke) => Stroke): void {
  commitChange(label, onStroke(index, update));
}

interface StrokeRowProps {
  readonly stroke: Stroke;
  readonly index: number;
  readonly isLine: boolean;
}

function StrokeHeader({ stroke, index }: StrokeRowProps) {
  return (
    <Flex gap="size-100" alignItems="end">
      <ColorProp
        label={text.fields.color}
        value={stroke.color}
        onChange={(color) => {
          previewChange(
            label,
            onStroke(index, (current) => ({ ...current, color })),
          );
        }}
      />
      <View flex={1} minWidth={0}>
        <OpacityProp
          value={stroke.opacity}
          onCommit={(opacity) => {
            commitStroke(index, (current) => ({ ...current, opacity }));
          }}
        />
      </View>
      <RowActions
        visible={stroke.visible}
        onToggle={() => {
          commitStroke(index, (current) => ({ ...current, visible: !current.visible }));
        }}
        onRemove={() => {
          commitChange(label, (node) => ({ strokes: removeAt(node.strokes, index) }));
        }}
      />
    </Flex>
  );
}

function StrokeRow(props: StrokeRowProps) {
  const { stroke, index, isLine } = props;
  return (
    <Flex direction="column" gap="size-75">
      <StrokeHeader {...props} />
      <Grid columns={['1fr', '1fr']} gap="size-100">
        <NumberProp
          label={text.fields.weight}
          value={stroke.weight}
          minValue={0}
          onCommit={(weight) => {
            commitStroke(index, (current) => ({ ...current, weight }));
          }}
        />
        {isLine ? null : (
          <PickerProp<StrokeAlign>
            label={text.fields.align}
            value={stroke.align}
            options={text.strokeAligns}
            onChange={(align) => {
              commitStroke(index, (current) => ({ ...current, align }));
            }}
          />
        )}
      </Grid>
    </Flex>
  );
}

function capPicker(nodes: readonly DxhNode[], end: 'startCap' | 'endCap', title: string) {
  return (
    <PickerProp<LineCap>
      label={title}
      value={sharedValue(nodes, (node) => (node.type === 'line' ? node[end] : null))}
      options={text.lineCaps}
      onChange={(cap) => {
        commitChange(label, (node) => (node.type === 'line' ? { [end]: cap } : null));
      }}
    />
  );
}

export function StrokesSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const strokes = nodes[0]?.strokes ?? [];
  const allLines = nodes.every((node) => node.type === 'line');
  return (
    <PropertySection
      title={text.sections.stroke}
      addLabel={text.actions.addStroke}
      onAdd={() => {
        commitChange(label, (node) => ({ strokes: [...node.strokes, newStroke()] }));
      }}
    >
      {strokes.length === 0 ? <Note>{text.emptyStrokes}</Note> : null}
      {strokes.map((stroke, index) => (
        <StrokeRow key={index} stroke={stroke} index={index} isLine={allLines} />
      ))}
      {allLines ? (
        <Grid columns={['1fr', '1fr']} gap="size-100">
          {capPicker(nodes, 'startCap', text.fields.startCap)}
          {capPicker(nodes, 'endCap', text.fields.endCap)}
        </Grid>
      ) : null}
    </PropertySection>
  );
}
