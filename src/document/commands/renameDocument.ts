// Command that renames the document.
import { messages } from '../../ui/messages';
import type { Command } from './command';

export function renameDocumentCommand(previousName: string, nextName: string): Command {
  return {
    label: messages.commands.renameDocument,
    do: (document) => ({ ...document, name: nextName }),
    undo: (document) => ({ ...document, name: previousName }),
  };
}
