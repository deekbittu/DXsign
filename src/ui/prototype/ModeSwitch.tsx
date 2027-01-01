// The Design / Prototype / Inspect switch at the top of the right panel (also Shift+E and
// Shift+I). Prototype mode shows links on the canvas and the Prototype panel; Inspect mode
// shows measurements and the Inspect panel instead of the properties.
import {
  setEditorMode,
  usePrototypeModeStore,
  type EditorMode,
} from '../../prototype/editing/prototypeMode';
import { ChoiceGroup } from '../properties/ChoiceGroup';
import { messages } from '../messages';
import './modeSwitch.css';

export function ModeSwitch() {
  const mode = usePrototypeModeStore((state) => state.mode);
  const onChange = (next: EditorMode) => {
    setEditorMode(next);
  };
  return (
    <ChoiceGroup
      label={messages.prototype.modeLabel}
      value={mode}
      choices={messages.prototype.modes}
      onChange={onChange}
      className="dxh-mode-switch"
    />
  );
}
