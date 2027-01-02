// Properties of selected sticky notes: the paper color (eight swatches; the pick is also
// used for the next new note) and who wrote the note.
import { ColorSwatch, ColorSwatchPicker } from '@adobe/react-spectrum';
import type { FrameNode } from '../../document/nodes/nodeTypes';
import { useBoardStore } from '../../whiteboard/editing/boardStore';
import { STICKY_COLOR_VALUES, STICKY_COLORS } from '../../whiteboard/model/boardTypes';
import { recolorSticky, stickyColorFromHex } from '../../whiteboard/stickies/stickyCommands';
import { messages } from '../messages';
import { Note, PropertySection } from '../properties/fields';
import { commitChange } from '../properties/selectionEdits';

const text = messages.whiteboard;

function authorNote(stickies: readonly FrameNode[]): string {
  const authors = new Set(stickies.map((sticky) => sticky.sticky?.author ?? ''));
  const [only] = [...authors];
  if (authors.size !== 1 || only === undefined) return '';
  return only === '' ? text.noAuthor : text.writtenBy(only);
}

export function StickySection({ stickies }: { readonly stickies: readonly FrameNode[] }) {
  const color = stickies[0]?.sticky?.color ?? 'yellow';
  const note = authorNote(stickies);
  return (
    <PropertySection title={text.stickySection}>
      <ColorSwatchPicker
        aria-label={text.colorLabel}
        value={STICKY_COLOR_VALUES[color]}
        size="S"
        density="compact"
        rounding="default"
        onChange={(picked) => {
          const next = stickyColorFromHex(picked.toString('hex'));
          if (!next) return;
          useBoardStore.getState().setStickyColor(next);
          commitChange(messages.commands.changeStickyColor, (node) => recolorSticky(node, next));
        }}
      >
        {STICKY_COLORS.map((each) => (
          <ColorSwatch key={each} color={STICKY_COLOR_VALUES[each]} colorName={text.colors[each]} />
        ))}
      </ColorSwatchPicker>
      {note === '' ? null : <Note>{note}</Note>}
    </PropertySection>
  );
}
