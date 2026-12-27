// One fill of the selected layers: its type, color or gradient stops or image, opacity,
// and buttons to hide or remove it.
import { ActionButton, Flex, Grid, Text, View } from '@adobe/react-spectrum';
import type {
  GradientPaint,
  GradientStop,
  ImagePaint,
  ImageScaleMode,
  Paint,
  PaintType,
} from '../../document/nodes/nodeTypes';
import { convertPaint } from '../../document/nodes/paintDefaults';
import { messages } from '../messages';
import { ColorProp, OpacityProp, PickerProp, RowActions } from './fields';
import { chooseImageFill } from './imageFill';
import { updateAt } from './listEdits';

const text = messages.properties;

export interface PaintEditor {
  /** Changes this fill on every selected layer as one undo step. */
  readonly commit: (update: (paint: Paint) => Paint) => void;
  /** Shows a change live and records it once changes pause. */
  readonly live: (update: (paint: Paint) => Paint) => void;
  readonly remove: () => void;
}

interface RowProps {
  readonly paint: Paint;
  readonly index: number;
  readonly editor: PaintEditor;
}

function onStop(stopIndex: number, update: (stop: GradientStop) => GradientStop) {
  return (current: Paint): Paint =>
    current.type === 'linear' || current.type === 'radial'
      ? { ...current, stops: updateAt(current.stops, stopIndex, update) }
      : current;
}

interface StopProps {
  readonly stop: GradientStop;
  readonly stopIndex: number;
  readonly editor: PaintEditor;
}

function StopRow({ stop, stopIndex, editor }: StopProps) {
  return (
    <Flex gap="size-100" alignItems="end">
      <ColorProp
        label={text.fields.stop(stopIndex)}
        value={stop.color}
        onChange={(color) => {
          editor.live(onStop(stopIndex, (item) => ({ ...item, color })));
        }}
      />
      <View flex={1} minWidth={0}>
        <OpacityProp
          label={text.fields.stop(stopIndex)}
          value={stop.opacity}
          onCommit={(opacity) => {
            editor.commit(onStop(stopIndex, (item) => ({ ...item, opacity })));
          }}
        />
      </View>
    </Flex>
  );
}

function GradientStops({
  paint,
  editor,
}: {
  readonly paint: GradientPaint;
  readonly editor: PaintEditor;
}) {
  return (
    <Flex direction="column" gap="size-75">
      {paint.stops.map((stop, stopIndex) => (
        <StopRow key={stopIndex} stop={stop} stopIndex={stopIndex} editor={editor} />
      ))}
    </Flex>
  );
}

function ImageControls({ paint, index, editor }: RowProps & { readonly paint: ImagePaint }) {
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100" alignItems="end">
      <ActionButton onPress={() => void chooseImageFill(index)}>
        <Text>{text.actions.replaceImage}</Text>
      </ActionButton>
      <PickerProp<ImageScaleMode>
        label={text.fields.scaleMode}
        value={paint.scaleMode}
        options={text.scaleModes}
        onChange={(scaleMode) => {
          editor.commit((current) =>
            current.type === 'image' ? { ...current, scaleMode } : current,
          );
        }}
      />
    </Grid>
  );
}

function changeType(paint: Paint, type: PaintType, index: number, editor: PaintEditor): void {
  if (type === 'image') {
    void chooseImageFill(index);
    return;
  }
  if (paint.type !== type) editor.commit((current) => convertPaint(current, type));
}

function FillHeader({ paint, index, editor }: RowProps) {
  return (
    <Flex gap="size-100" alignItems="end">
      {paint.type === 'solid' ? (
        <ColorProp
          label={text.fields.color}
          value={paint.color}
          onChange={(color) => {
            editor.live((current) => (current.type === 'solid' ? { ...current, color } : current));
          }}
        />
      ) : null}
      <View flex={1} minWidth={0}>
        <PickerProp<PaintType>
          label={text.fields.fillType}
          value={paint.type}
          options={text.fillTypes}
          onChange={(type) => {
            changeType(paint, type, index, editor);
          }}
        />
      </View>
      <RowActions
        visible={paint.visible}
        onToggle={() => {
          editor.commit((current) => ({ ...current, visible: !current.visible }));
        }}
        onRemove={editor.remove}
      />
    </Flex>
  );
}

function FillOpacity({ paint, editor }: RowProps) {
  return (
    <Grid columns={['1fr', '1fr']} gap="size-100">
      <OpacityProp
        value={paint.opacity}
        onCommit={(opacity) => {
          editor.commit((current) => ({ ...current, opacity }));
        }}
      />
    </Grid>
  );
}

export function FillRow(props: RowProps) {
  const { paint, editor } = props;
  return (
    <Flex direction="column" gap="size-75">
      <FillHeader {...props} />
      <FillOpacity {...props} />
      {paint.type === 'linear' || paint.type === 'radial' ? (
        <GradientStops paint={paint} editor={editor} />
      ) : null}
      {paint.type === 'image' ? <ImageControls {...props} paint={paint} /> : null}
    </Flex>
  );
}
