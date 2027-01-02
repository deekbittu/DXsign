// Right panel: properties of the selected layers. While the frame tool is active with
// nothing selected it lists frame sizes (the stamp, marker and highlighter tools show
// their own picks); otherwise it shows an empty state. Prototype and
// Inspect modes show their own panels instead; the mode switch sits on top. Boards have
// only Design mode, so they show no switch.
import { View } from '@adobe/react-spectrum';
import { useEditorStore } from '../../editor/editorStore';
import { EmptyState } from '../empty/EmptyState';
import { SelectionIllustration } from '../empty/illustrations';
import { messages } from '../messages';
import { FramePresetsSection } from '../properties/FramePresetsSection';
import { SelectionProperties } from '../properties/SelectionProperties';
import { useSelectedNodes } from '../properties/selectionEdits';
import { PrototypePanel } from '../prototype/PrototypePanel';
import { ModeSwitch } from '../prototype/ModeSwitch';
import { InspectPanel } from '../inspect/InspectPanel';
import { usePrototypeModeStore } from '../../prototype/editing/prototypeMode';
import { useIsBoard } from '../../whiteboard/editing/boardMode';
import { StampToolPanel } from '../whiteboard/StampPanel';
import { InkToolPanel } from '../whiteboard/InkToolPanel';

function PanelContent() {
  const nodes = useSelectedNodes();
  const tool = useEditorStore((state) => state.tool);
  if (nodes.length > 0) return <SelectionProperties nodes={nodes} />;
  if (tool === 'frame') return <FramePresetsSection />;
  if (tool === 'stamp') return <StampToolPanel />;
  if (tool === 'marker' || tool === 'highlighter') return <InkToolPanel brush={tool} />;
  return (
    <EmptyState
      illustration={<SelectionIllustration />}
      title={messages.emptyStates.properties.title}
      next={messages.emptyStates.properties.hint}
    />
  );
}

export function PropertiesPanel() {
  const mode = usePrototypeModeStore((state) => state.mode);
  const isBoard = useIsBoard();
  return (
    <View
      gridArea="properties"
      backgroundColor="gray-75"
      borderStartWidth="thin"
      borderColor="default"
      overflow="auto"
    >
      {isBoard ? null : (
        <View paddingX="size-100" paddingY="size-50" borderBottomWidth="thin" borderColor="default">
          <ModeSwitch />
        </View>
      )}
      {mode === 'prototype' ? <PrototypePanel /> : null}
      {mode === 'inspect' ? <InspectPanel /> : null}
      {mode === 'design' ? <PanelContent /> : null}
    </View>
  );
}
