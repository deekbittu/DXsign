// Runs several commands as one undo step, for example adding an image asset and using it
// as a fill. Undo runs them in reverse order.
import type { Command } from './command';

export function combineCommands(label: string, commands: readonly Command[]): Command {
  return {
    label,
    do: (document) => commands.reduce((current, command) => command.do(current), document),
    undo: (document) =>
      [...commands].reverse().reduce((current, command) => command.undo(current), document),
  };
}
