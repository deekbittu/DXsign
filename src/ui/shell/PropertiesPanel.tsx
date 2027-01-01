// Right panel: properties of the selected layers. While the frame tool is active with
// nothing selected it lists frame sizes; otherwise it shows an empty state. In Prototype
// mode it shows the Prototype panel instead; the Design / Prototype switch sits on top.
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
import { usePrototypeModeStore } from '../../prototype/editing/prototypeMode';

function PanelContent() {
  const nodes = useSelectedNodes();
  const tool = useEditorStore((state) => state.tool);
  if (nodes.length > 0) return <SelectionProperties nodes={nodes} />;
  if (tool === 'frame') return <FramePresetsSection />;
  return (
    <EmptyState
      illustration={<SelectionIllustration />}
      title={messages.emptyStates.properties.title}
      next={messages.emptyStates.properties.hint}
    />
  );
}

export function PropertiesPanel() {
  const isPrototype = usePrototypeModeStore((state) => state.mode === 'prototype');
  return (
    <View
      gridArea="properties"
      backgroundColor="gray-75"
      borderStartWidth="thin"
      borderColor="default"
      overflow="auto"
    >
      <View paddingX="size-100" paddingY="size-50" borderBottomWidth="thin" borderColor="default">
        <ModeSwitch />
      </View>
      {isPrototype ? <PrototypePanel /> : <PanelContent />}
    </View>
  );
}
