// Properties of selected board shapes: the outline (rectangle, rounded, ellipse, diamond,
// triangle or speech bubble) and the fill color. Both picks are also used for the next
// new shape.
import { ColorSwatch, ColorSwatchPicker } from '@adobe/react-spectrum';
import { editCommand } from '../../document/commands/editCommand';
import { solidPaint } from '../../document/nodes/createNode';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { mainColor } from '../../document/nodes/paintDefaults';
import { currentDocument } from '../../editor/tools/editorContext';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import {
  BOARD_SHAPE_COLORS,
  BOARD_SHAPE_KINDS,
  type BoardShapeKind,
} from '../../whiteboard/model/boardTypes';
import { outlineOf, withShapeKind } from '../../whiteboard/shapes/boardShapes';
import { messages } from '../messages';
import { PickerProp, PropertySection } from '../properties/fields';
import { commitCommand } from '../properties/selectionEdits';
import { useDocumentStore, selectVisibleDocument } from '../../document/documentStore';
import { updateNodesCommand } from '../../document/commands/updateNodes';

const text = messages.whiteboard;
const KIND_OPTIONS = Object.fromEntries(
  BOARD_SHAPE_KINDS.map((kind) => [kind, text.shapeNames[kind]]),
) as Record<BoardShapeKind, string>;

function setKind(shapes: readonly FrameNode[], kind: BoardShapeKind) {
  useBoardStore.getState().setShapeKind(kind);
  commitCommand(
    editCommand(messages.commands.changeShape, (document) =>
      shapes.reduce((next, shape) => withShapeKind(next, shape, kind), document),
    ),
  );
}

function setFill(shapes: readonly FrameNode[], hex: string) {
  useBoardStore.getState().setShapeColor(hex);
  const document = currentDocument();
  const changes = Object.fromEntries(
    shapes.flatMap((shape) => {
      const outline = outlineOf(document, shape);
      return outline ? [[outline.id, { fills: [solidPaint(hex)] }]] : [];
    }),
  );
  commitCommand(updateNodesCommand(messages.commands.changeShapeFill, changes));
}

export function ShapeSection({ shapes }: { readonly shapes: readonly FrameNode[] }) {
  const kinds = new Set(shapes.map((shape) => shape.boardShape?.shape));
  const [kind] = [...kinds];
  const fill = useDocumentStore((state) => {
    const [first] = shapes;
    const outline = first ? outlineOf(selectVisibleDocument(state), first) : null;
    const paint = outline?.fills[0];
    return paint ? mainColor(paint) : '#ffffff';
  });
  return (
    <PropertySection title={text.shapeSection}>
      <PickerProp
        label={text.shapeLabel}
        value={kinds.size === 1 && kind ? kind : null}
        options={KIND_OPTIONS}
        onChange={(next) => {
          setKind(shapes, next);
        }}
      />
      <ColorSwatchPicker
        aria-label={text.fillLabel}
        value={fill}
        size="S"
        density="compact"
        rounding="default"
        onChange={(picked) => {
          setFill(shapes, picked.toString('hex').toLowerCase());
        }}
      >
        {BOARD_SHAPE_COLORS.map((color) => (
          <ColorSwatch key={color} color={color} />
        ))}
      </ColorSwatchPicker>
    </PropertySection>
  );
}
