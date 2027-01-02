// The tool buttons in the top bar. The current tool is highlighted; each button's
// label (shown as a tooltip) includes its keyboard shortcut. In Inspect mode only the
// move and hand tools can be chosen, since nothing is drawn there. Boards show their own,
// shorter set of tools.
import { ActionGroup, Item, Text } from '@adobe/react-spectrum';
import Anchor from '@spectrum-icons/workflow/Anchor';
import ArrowUpRight from '@spectrum-icons/workflow/ArrowUpRight';
import TextIcon from '@spectrum-icons/workflow/Text';
import Draw from '@spectrum-icons/workflow/Draw';
import Artboard from '@spectrum-icons/workflow/Artboard';
import Ellipse from '@spectrum-icons/workflow/Ellipse';
import Hand from '@spectrum-icons/workflow/Hand';
import NoteAdd from '@spectrum-icons/workflow/NoteAdd';
import Shapes from '@spectrum-icons/workflow/Shapes';
import GraphPathing from '@spectrum-icons/workflow/GraphPathing';
import Stamp from '@spectrum-icons/workflow/Stamp';
import Table from '@spectrum-icons/workflow/Table';
import AnnotatePen from '@spectrum-icons/workflow/AnnotatePen';
import Brush from '@spectrum-icons/workflow/Brush';
import Line from '@spectrum-icons/workflow/Line';
import Polygon from '@spectrum-icons/workflow/Polygon';
import Rectangle from '@spectrum-icons/workflow/Rectangle';
import Select from '@spectrum-icons/workflow/Select';
import StarOutline from '@spectrum-icons/workflow/StarOutline';
import type { Key, ReactElement } from 'react';
import { useEditorStore, type ToolId } from '../../editor/editorStore';
import { messages } from '../messages';
import { usePrototypeModeStore } from '../../prototype/editing/prototypeMode';
import { BOARD_TOOLS, useIsBoard } from '../../whiteboard/editing/boardMode';

interface ToolButton {
  readonly id: ToolId;
  readonly label: string;
  readonly icon: ReactElement;
}

const TOOL_BUTTONS: readonly ToolButton[] = [
  { id: 'move', label: messages.tools.move, icon: <Select /> },
  { id: 'frame', label: messages.tools.frame, icon: <Artboard /> },
  { id: 'rectangle', label: messages.tools.rectangle, icon: <Rectangle /> },
  { id: 'ellipse', label: messages.tools.ellipse, icon: <Ellipse /> },
  { id: 'polygon', label: messages.tools.polygon, icon: <Polygon /> },
  { id: 'star', label: messages.tools.star, icon: <StarOutline /> },
  { id: 'line', label: messages.tools.line, icon: <Line /> },
  { id: 'arrow', label: messages.tools.arrow, icon: <ArrowUpRight /> },
  { id: 'pen', label: messages.tools.pen, icon: <Anchor /> },
  { id: 'pencil', label: messages.tools.pencil, icon: <Draw /> },
  { id: 'text', label: messages.tools.text, icon: <TextIcon /> },
  { id: 'hand', label: messages.tools.hand, icon: <Hand /> },
];

const BOARD_ONLY_BUTTONS: readonly ToolButton[] = [
  { id: 'sticky', label: messages.tools.sticky, icon: <NoteAdd /> },
  { id: 'boardShape', label: messages.tools.boardShape, icon: <Shapes /> },
  { id: 'connector', label: messages.tools.connector, icon: <GraphPathing /> },
  { id: 'section', label: messages.tools.section, icon: <Artboard /> },
  { id: 'stamp', label: messages.tools.stamp, icon: <Stamp /> },
  { id: 'marker', label: messages.tools.marker, icon: <AnnotatePen /> },
  { id: 'highlighter', label: messages.tools.highlighter, icon: <Brush /> },
  { id: 'table', label: messages.tools.table, icon: <Table /> },
];
const ALL_BUTTONS = [...TOOL_BUTTONS, ...BOARD_ONLY_BUTTONS];

const BOARD_BUTTONS: readonly ToolButton[] = BOARD_TOOLS.flatMap((id) => {
  const button = ALL_BUTTONS.find((each) => each.id === id);
  return button ? [button] : [];
});

const DRAWING_TOOLS = TOOL_BUTTONS.map((button) => button.id).filter(
  (id) => id !== 'move' && id !== 'hand',
);

function isToolId(key: Key): key is ToolId {
  return ALL_BUTTONS.some((button) => button.id === key);
}

export function ToolBar() {
  const tool = useEditorStore((state) => state.tool);
  const setTool = useEditorStore((state) => state.setTool);
  const isInspect = usePrototypeModeStore((state) => state.mode === 'inspect');
  const isBoard = useIsBoard();
  return (
    <ActionGroup
      aria-label={messages.tools.groupLabel}
      selectionMode="single"
      disallowEmptySelection
      isQuiet
      buttonLabelBehavior="hide"
      selectedKeys={[tool]}
      disabledKeys={isInspect ? DRAWING_TOOLS : []}
      onSelectionChange={(keys) => {
        if (keys === 'all') return;
        const [key] = [...keys];
        if (key !== undefined && isToolId(key)) setTool(key);
      }}
      items={isBoard ? BOARD_BUTTONS : TOOL_BUTTONS}
    >
      {(button) => (
        <Item key={button.id} textValue={button.label} aria-label={button.label}>
          {button.icon}
          <Text>{button.label}</Text>
        </Item>
      )}
    </ActionGroup>
  );
}
