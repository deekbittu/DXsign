# ui/properties

The properties panel on the right. It reads the selected layers and changes them only
through commands, so every change can be undone.

- `selectionEdits.ts` reads the selection and changes it: a typed value is one undo step;
  colors being dragged show live on the canvas and become one undo step when dragging
  pauses (`LIVE_COMMIT_DELAY_MS`).
- `fields.tsx` holds the shared controls: number fields, pickers, color swatches with
  Spectrum's color editor, section headings with an add button, and show/remove buttons.
- `TransformSection.tsx` (position, size, rotation, corner radius, points, inner radius),
  `LayerSection.tsx` (opacity, blend mode), `FillsSection.tsx` and `FillRow.tsx` (solid,
  gradient and image fills), `StrokesSection.tsx` (strokes and line caps) and
  `EffectsSection.tsx` (shadows and blurs).
- `ExportSection.tsx` edits a layer's export settings and runs the export
  (`editor/actions/exportActions.ts`).
- `imageFill.ts` picks an image through the platform adapter, checks it (`io/import/imageBytes.ts`)
  and embeds it as an asset; problems show DXH-IMG-001.
- `FramePresetsSection.tsx` lists frame sizes while the frame tool is active.

With several layers selected, a field shows a value only when all layers share it, and a
change applies to all of them.
