// Position, size and rotation of the selected layers, plus the shape settings of their
// type: corner radius, number of points and a star's inner radius. Lines show their
// length instead of width and height.
import { Grid } from '@adobe/react-spectrum';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { hasCornerRadius } from '../../document/nodes/nodeTypes';
import { messages } from '../messages';
import { NumberProp, PropertySection } from './fields';
import { commitChange, sharedValue } from './selectionEdits';

const fields = messages.properties.fields;
const MIN_POINTS = 3;
const MAX_POINTS = 60;
const PERCENT = { style: 'percent' } as const;
const DEGREES = { style: 'unit', unit: 'degree', maximumFractionDigits: 2 } as const;
const PIXELS = { maximumFractionDigits: 2 } as const;
const MAX_ROTATION = 180;

type NumericKey = 'x' | 'y' | 'width' | 'height' | 'rotation';

interface FieldProps {
  readonly nodes: readonly DxhNode[];
  readonly label: string;
  readonly read: (node: DxhNode) => number | undefined;
  readonly write: (value: number) => (node: DxhNode) => Partial<DxhNode> | null;
  readonly minValue?: number;
  readonly maxValue?: number;
  readonly step?: number;
  readonly formatOptions?: Intl.NumberFormatOptions;
}

function Field({ nodes, label, read, write, ...limits }: FieldProps) {
  return (
    <NumberProp
      label={label}
      value={sharedValue(nodes, (node) => read(node) ?? Number.NaN)}
      onCommit={(value) => {
        commitChange(messages.commands.changeProperty(label), write(value));
      }}
      {...limits}
    />
  );
}

function boxField(nodes: readonly DxhNode[], key: NumericKey, label: string, minValue?: number) {
  return (
    <Field
      key={key}
      nodes={nodes}
      label={label}
      read={(node) => node[key]}
      write={(value) => () => ({ [key]: value })}
      {...(minValue === undefined ? {} : { minValue })}
      formatOptions={key === 'rotation' ? DEGREES : PIXELS}
    />
  );
}

function CornerField({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  if (!nodes.every(hasCornerRadius)) return null;
  return (
    <Field
      nodes={nodes}
      label={fields.cornerRadius}
      minValue={0}
      read={(node) => (hasCornerRadius(node) ? node.cornerRadius : undefined)}
      write={(cornerRadius) => (node) => (hasCornerRadius(node) ? { cornerRadius } : null)}
    />
  );
}

function ShapeFields({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const types = new Set(nodes.map((node) => node.type));
  const allPointed = nodes.every((node) => node.type === 'polygon' || node.type === 'star');
  return (
    <>
      <CornerField nodes={nodes} />
      {allPointed ? (
        <Field
          nodes={nodes}
          label={fields.pointCount}
          minValue={MIN_POINTS}
          maxValue={MAX_POINTS}
          step={1}
          read={(node) => ('pointCount' in node ? node.pointCount : undefined)}
          write={(pointCount) => (node) => ('pointCount' in node ? { pointCount } : null)}
        />
      ) : null}
      {types.size === 1 && types.has('star') ? (
        <Field
          nodes={nodes}
          label={fields.innerRadius}
          minValue={0}
          maxValue={1}
          step={0.01}
          formatOptions={PERCENT}
          read={(node) => (node.type === 'star' ? node.innerRadius : undefined)}
          write={(innerRadius) => (node) => (node.type === 'star' ? { innerRadius } : null)}
        />
      ) : null}
    </>
  );
}

export function TransformSection({ nodes }: { readonly nodes: readonly DxhNode[] }) {
  const allLines = nodes.every((node) => node.type === 'line');
  return (
    <PropertySection title={messages.properties.sections.position}>
      <Grid columns={['1fr', '1fr']} gap="size-100">
        {boxField(nodes, 'x', fields.x)}
        {boxField(nodes, 'y', fields.y)}
        {allLines
          ? boxField(nodes, 'width', fields.length, 0)
          : boxField(nodes, 'width', fields.width, 0)}
        {allLines ? null : boxField(nodes, 'height', fields.height, 0)}
        <Field
          nodes={nodes}
          label={fields.rotation}
          minValue={-MAX_ROTATION}
          maxValue={MAX_ROTATION}
          read={(node) => node.rotation}
          write={(rotation) => () => ({ rotation })}
          formatOptions={DEGREES}
        />
        <ShapeFields nodes={nodes} />
      </Grid>
    </PropertySection>
  );
}
