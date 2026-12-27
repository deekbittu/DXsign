# editor/text

Typing into text layers.

- `textEditState.ts` holds the layer being edited (as it was when editing started, or the
  new layer from the text tool), the text typed so far and the selected range.
- `textEditing.ts` starts editing, shows each keystroke as a preview (auto-sized boxes are
  measured again), and finishes with one command: add the layer, change its text, or
  delete it when the text was emptied. A new layer with no text is not added.
- `TextEditor.tsx` is a hidden text field that receives the typing, so keyboard layouts,
  input methods, copy and paste, undo inside the field and screen readers work as in any
  text field. The canvas draws the text, the caret and the selection
  (`render/overlays/drawTextEditing.ts`).
- `textPointer.ts` handles presses while editing: inside the layer they move the caret,
  dragging selects, Shift extends; outside they finish editing.

Start editing with the text tool (T), by double-clicking a text layer, or with Enter.
Escape finishes and leaves the layer selected.
