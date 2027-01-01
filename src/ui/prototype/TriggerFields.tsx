// The "When" part of a link: click, hover, press, after a delay, or on a key press. The
// key field records the next key pressed in it, so any key can be chosen without typing
// its name.
import { TextField } from '@adobe/react-spectrum';
import { triggerOfType } from '../../prototype/model/reactionEdits';
import type { Trigger } from '../../prototype/model/reactionTypes';
import { messages } from '../messages';
import { NumberProp, PickerProp } from '../properties/fields';

const text = messages.prototype;
/** Keys that move focus or close things keep doing so; they can't be recorded. */
const PASS_THROUGH_KEYS = new Set(['Tab', 'Escape']);

interface TriggerFieldsProps {
  readonly trigger: Trigger;
  readonly onChange: (trigger: Trigger) => void;
}

function KeyField({ value, onChange }: { value: string; onChange: (key: string) => void }) {
  return (
    <TextField
      label={text.keyLabel}
      description={text.keyHint}
      width="100%"
      value={value}
      onKeyDown={(event) => {
        if (PASS_THROUGH_KEYS.has(event.key)) {
          event.continuePropagation();
          return;
        }
        onChange(event.key);
      }}
      // The value only changes through a recorded key press.
      onChange={() => undefined}
    />
  );
}

export function TriggerFields({ trigger, onChange }: TriggerFieldsProps) {
  return (
    <>
      <PickerProp
        label={text.triggerLabel}
        value={trigger.type}
        options={text.triggers}
        onChange={(type) => {
          onChange(triggerOfType(type, trigger));
        }}
      />
      {trigger.type === 'delay' ? (
        <NumberProp
          label={text.delayLabel}
          value={trigger.delayMs}
          minValue={0}
          onCommit={(delayMs) => {
            onChange({ type: 'delay', delayMs });
          }}
        />
      ) : null}
      {trigger.type === 'key' ? (
        <KeyField
          value={trigger.key}
          onChange={(key) => {
            onChange({ type: 'key', key });
          }}
        />
      ) : null}
    </>
  );
}
