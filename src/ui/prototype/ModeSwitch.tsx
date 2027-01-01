// The Design / Prototype switch at the top of the right panel (also Shift+E). Prototype mode shows links
// on the canvas and the Prototype panel instead of the properties.
import { usePrototypeModeStore, type EditorMode } from '../../prototype/editing/prototypeMode';
import { useEditorStore } from '../../editor/editorStore';
import { ChoiceGroup } from '../properties/ChoiceGroup';
import { messages } from '../messages';

export function ModeSwitch() {
  const mode = usePrototypeModeStore((state) => state.mode);
  const onChange = (next: EditorMode) => {
    usePrototypeModeStore.getState().setMode(next);
    if (next === 'prototype') useEditorStore.getState().setTool('move');
  };
  return (
    <ChoiceGroup
      label={messages.prototype.modeLabel}
      value={mode}
      choices={messages.prototype.modes}
      onChange={onChange}
    />
  );
}
