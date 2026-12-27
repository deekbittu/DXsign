// A quiet text field for renaming an item in place. The name is saved when the field
// loses focus or Enter is pressed; an empty name puts the old one back.
import { TextField } from '@adobe/react-spectrum';
import { useState } from 'react';

interface NameFieldProps {
  readonly label: string;
  readonly value: string;
  readonly onCommit: (name: string) => void;
}

export function NameField({ label, value, onCommit }: NameFieldProps) {
  const [draft, setDraft] = useState(value);
  const [shown, setShown] = useState(value);
  if (shown !== value) {
    // The name changed elsewhere (undo, another panel): show the new one.
    setShown(value);
    setDraft(value);
  }
  const commit = () => {
    const name = draft.trim();
    if (name && name !== value) onCommit(name);
    else setDraft(value);
  };
  return (
    <TextField
      aria-label={label}
      isQuiet
      flex={1}
      minWidth={0}
      value={draft}
      onChange={setDraft}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
        else event.continuePropagation();
      }}
    />
  );
}
