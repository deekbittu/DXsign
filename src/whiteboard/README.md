# whiteboard

Boards: `.dxh` documents with `"type": "board"`. They use the same document model,
commands, renderer and canvas as designs; this folder adds what only boards need.

- `model/boardTypes.ts` describes saved board data. A sticky note is a frame with
  `sticky: { color, author? }`; its first child is the note's text, its second the author
  label. `FORMAT.md` documents the same fields.
- `stickies/createSticky.ts` builds a new note (frame, text, author label).
  `stickies/stickyFit.ts` runs inside `settleDocument`: it places the text and author label
  and picks the largest text size that fits, so undo and live previews include it. It also
  finds the note a layer belongs to (`stickyOf`), which selection and text editing use so
  a note is picked whole and keeps its text layer when emptied.
- `stickies/stickyActions.ts` adds notes at a point, in the middle of the view (empty
  board) or beside a selected note (+ buttons), then opens the new note for typing.
  `stickies/stickyCommands.ts` recolors notes.
- `editing/boardMode.ts` lists the board tools and which shortcuts work on boards and on
  designs. `editing/stickyTool.ts` is the S tool. `editing/boardStore.ts` (Zustand) keeps
  the author name and the last sticky color; `editing/authorPreference.ts` saves the name
  in app settings on this device.

The panels for boards are in `src/ui/whiteboard`: the empty board state, the + buttons
and the Sticky note section.
