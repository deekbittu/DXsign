// The tool buttons in the top bar. The current tool is highlighted; each button's
// label (shown as a tooltip) includes its keyboard shortcut.
import { ActionGroup, Item, Text } from '@adobe/react-spectrum';
import Artboard from '@spectrum-icons/workflow/Artboard';
import Hand from '@spectrum-icons/workflow/Hand';
import Rectangle from '@spectrum-icons/workflow/Rectangle';
import Select from '@spectrum-icons/workflow/Select';
import type { Key, ReactElement } from 'react';
import { useEditorStore, type ToolId } from '../../editor/editorStore';
import { messages } from '../messages';

interface ToolButton {
  readonly id: ToolId;
  readonly label: string;
  readonly icon: ReactElement;
}

const TOOL_BUTTONS: readonly ToolButton[] = [
  { id: 'move', label: messages.tools.move, icon: <Select /> },
  { id: 'frame', label: messages.tools.frame, icon: <Artboard /> },
  { id: 'rectangle', label: messages.tools.rectangle, icon: <Rectangle /> },
  { id: 'hand', label: messages.tools.hand, icon: <Hand /> },
];

function isToolId(key: Key): key is ToolId {
  return TOOL_BUTTONS.some((button) => button.id === key);
}

export function ToolBar() {
  const tool = useEditorStore((state) => state.tool);
  const setTool = useEditorStore((state) => state.setTool);
  return (
    <ActionGroup
      aria-label={messages.tools.groupLabel}
      selectionMode="single"
      disallowEmptySelection
      isQuiet
      buttonLabelBehavior="hide"
      selectedKeys={[tool]}
      onSelectionChange={(keys) => {
        if (keys === 'all') return;
        const [key] = [...keys];
        if (key !== undefined && isToolId(key)) setTool(key);
      }}
      items={TOOL_BUTTONS}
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
