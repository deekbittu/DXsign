// Editable document name in the top bar. A change is applied as a Rename command when the
// field loses focus or Enter is pressed; an empty name is explained under the field.
import { useState } from 'react';
import { TextField } from '@adobe/react-spectrum';
import { renameDocumentCommand } from '../../document/commands/renameDocument';
import { selectDocument, useDocumentStore } from '../../document/documentStore';
import { messages } from '../messages';

const NAME_FIELD_WIDTH = 'size-3000';

export function DocumentNameField() {
  const savedName = useDocumentStore((state) => selectDocument(state).name);
  const execute = useDocumentStore((state) => state.execute);
  const [draft, setDraft] = useState<string | null>(null);
  const [showRequired, setShowRequired] = useState(false);
  const value = draft ?? savedName;

  function commit() {
    const nextName = value.trim();
    if (!nextName) {
      setShowRequired(true);
      return;
    }
    if (nextName !== savedName) execute(renameDocumentCommand(savedName, nextName));
    setDraft(null);
  }

  return (
    <TextField
      aria-label={messages.shell.documentNameLabel}
      isQuiet
      width={NAME_FIELD_WIDTH}
      value={value}
      onChange={(text) => {
        setDraft(text);
        if (text.trim()) setShowRequired(false);
      }}
      onBlur={commit}
      onKeyDown={(event) => {
        if (event.key === 'Enter') commit();
      }}
      {...(showRequired ? { validationState: 'invalid' as const } : {})}
      errorMessage={messages.shell.documentNameRequired}
    />
  );
}
