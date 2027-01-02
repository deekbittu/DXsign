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

- `model/textHolders.ts` covers both sticky notes and board shapes: elements with text
  that are picked whole and edited by double-clicking (`editing/holderEditing.ts`).
- `shapes/boardShapes.ts` builds a board shape (frame, outline layer, text), fits it inside
  `settleDocument` and switches its outline; `shapes/shapeOutline.ts` makes each outline
  and says where its text goes. `editing/boardShapeTool.ts` is the R tool.
- `connectors/connectorRouting.ts` resolves each end (a side of a layer or a free point)
  and routes the line; `connectors/connectorParts.ts` turns the line into layers (line,
  arrowheads, label chip) with IDs made from the connector's ID;
  `connectors/connectorSettle.ts` rebuilds connectors whose ends changed, inside
  `settleDocument`. `editing/connectorTool.ts` is the C tool.
- `sections/sections.ts` makes sections, takes in what lies inside a new one and moves
  dragged elements into or out of sections (`sections/moveIntoSections.ts`, used by the
  move tool); `sections/sectionTool.ts` is the Shift+S tool.
- `stamps/stamps.ts` builds stamps and switches their kind; `stamps/stampTool.ts` is the E
  tool. `ink/inkTool.ts` is the marker (M) and highlighter (Shift+M).
- `tables/tables.ts` builds tables, lays out their cells (inside `settleDocument`) and
  adds or removes rows and columns; `tables/tableTool.ts` adds one.
- `voting/` holds the voting session (`votingStore.ts`), votes on elements (`votes.ts`),
  the vote tool and the vote count badges drawn on the canvas.
- `timer/` holds the board timer (`timerStore.ts`) and its chime (`chime.ts`, Web Audio).
- `templates/` builds the four templates from small parts (`templateParts.ts`) and adds
  one in view (`insertTemplate.ts`).
- `clipboard/boardClipboard.ts` turns board elements into plain layers for designs and
  re-joins copied connectors.
- `settleBoard.ts` is the one step `settleDocument` calls for all of this.

The panels for boards are in `src/ui/whiteboard`: the empty board state, the + buttons,
the connector tool's side dots, the Sticky note, Shape, Connector, Section and Stamp
sections, the stamp and ink tool panels, the Table panel, the Voting and Timer
buttons and the Templates dialog.
