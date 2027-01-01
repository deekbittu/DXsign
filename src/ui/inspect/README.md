# ui/inspect

The Inspect mode panel on the right.

- `InspectPanel.tsx` shows the empty state until a layer is selected, then the layer's
  name, the color format picker, the Ready for dev section and its sections. With several
  layers selected it asks for one. The export queue is always at the bottom.
- `ReadyForDevSection.tsx` marks or unmarks a top-level frame and says when it was marked.
- `VersionsSection.tsx` saves named versions, lists and deletes them, and opens Compare.
- `CompareView.tsx` is the full-window Compare dialog: source, frame and view pickers;
  `CompareImages.tsx` draws the two frames (side by side or overlay with a slider) from
  `useFrameImage.ts`; `ChangeListView.tsx` lists the changes; `compareFile.ts` reads
  another .dxh file to compare with.
- `ExportQueueSection.tsx` adds the selection to the queue, lists the queued layers with
  what each exports, and exports the queue as a zip or clears it.
- `InspectSections.tsx` draws the sections from `inspect/values` and the space to the
  layer being measured to.
- `ValueRow.tsx` is one value: its name, the style or variable name and the value in the
  code font. The row is a button; `copyValue.ts` copies the value and shows a toast.
- `CodeSection.tsx` is the Code section: language and units pickers, the generated code
  and the Copy code button.
- `DataSection.tsx` is the Data section: Use as, Name in code and Sample data for the
  React project export.
- `inspectPanel.css` styles the rows and the code block with Spectrum theme variables.
