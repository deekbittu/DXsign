// Settings → Whiteboard: the name shown on sticky notes, stamps and votes added to boards.
import { TextField } from '@adobe/react-spectrum';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import { messages } from '../messages';

const AUTHOR_NAME_MAX_LENGTH = 60;

export function WhiteboardSettings() {
  const authorName = useBoardStore((state) => state.authorName);
  const setAuthorName = useBoardStore((state) => state.setAuthorName);
  return (
    <TextField
      label={messages.settings.authorNameLabel}
      description={messages.settings.authorNameHelp}
      value={authorName}
      maxLength={AUTHOR_NAME_MAX_LENGTH}
      onChange={setAuthorName}
      width="100%"
    />
  );
}
