# inspect

Inspect mode, for handing a finished design to a developer. It only reads the document,
with two exceptions, both commands that can be undone: the Ready for dev mark and data
marks for the React project export.

- `editing/inspectTool.ts` answers the canvas pointer in Inspect mode: a click selects the
  deepest layer under it, pointing at a layer sets it as the hovered one, and nothing
  drags. `useCanvasInput` uses it for every tool but the hand.
- `editing/inspectState.ts` (Zustand) holds whether Alt is held, which measures to the
  parent instead of the hovered layer, and gives the renderer its Inspect overlay.
- `editing/inspectShortcuts.ts` lists the shortcuts that still work in Inspect mode: the
  ones that leave the document alone.
- `measure/spacing.ts` works out the measurement lines between two boxes: the gaps when
  they sit apart (with guides when they don't line up), the space on each side when one
  is inside the other, nothing when they only overlap.
- `measure/measureTarget.ts` picks the two boxes: the selection, and the hovered layer or
  the parent.
- `measure/measureOverlay.ts` draws the selection outline and size, the other layer's
  outline and the red lines with their labels, in screen pixels.
- `measure/useMeasurement.ts` gives the Inspect panel the same numbers as the red lines.
- `values/` turns a layer into the panel's sections as plain data (`valueTypes.ts`):
  `layoutValues.ts` (size, position, look, Auto Layout), `styleValues.ts` (typography,
  fills, strokes, effects), `layerValues.ts` (all sections in order). `tokenNames.ts`
  finds style and variable names; `colorFormats.ts` writes colors as hex, rgb or hsl.
- `code/` writes one layer as code: `cssCode.ts` (declarations, used by Tailwind too),
  `tailwindCode.ts`, `swiftUiCode.ts`, `composeCode.ts`; `layerCode.ts` picks one.
  `codeShared.ts` has token names in code form, color numbers, gradient angles and the
  visible paints; `units.ts` writes px or rem. `codeFixture.ts` is the shared test design.
- `readyForDev/readyCommands.ts` marks and unmarks top-level frames (a command) and lists
  the marked ones; `readyFilter.ts` (Zustand) holds the layers panel's filter;
  `drawReadyBadges.ts` draws the green badge above marked frames in every mode.
- `exportQueue/queueStore.ts` (Zustand) holds the queued layer IDs and saves them in the
  app settings per document, never in the .dxh. `zipExport.ts` lists the queue's files
  with unique names and packs them with fflate; `queueActions.ts` adds the selection and
  saves the zip.
- `versions/versionStore.ts` (Zustand) mirrors the open document's saved versions from the
  platform's version store and saves or deletes them. `changeList.ts` lists what changed
  in a frame between two documents (matched by ID, then by name path).
  `compareStore.ts` holds the Compare view's choices; `compareSources.ts` turns them into
  documents and lists the frames.
- `sampleData/sampleGenerators.ts` makes repeatable made-up values (names, emails,
  amounts, statuses and so on) on this computer. `sampleDataSets.ts` picks each list's
  records (imported or made up), writes sample-data.json, reads JSON and CSV and sets
  the design's `sampleData` (a command).
- `htmlPrototype/` writes the offline HTML prototype: `htmlMarkup.ts` turns layers into
  HTML filled with records, `prototypeFile.ts` builds the single file with its styles
  and script, `prototypeExport.ts` runs the dialog's buttons.
- `reactExport/listLayout.ts` stacks list rows in a column for both exports.
- `reactExport/` writes a React and TypeScript project. `dataCommands.ts` sets data marks
  (a command). `dataModel.ts` collects marked lists and forms; `apiFile.ts` writes
  `src/api.ts` from them, `themeFile.ts` the theme, `layerStyles.ts` each layer's CSS,
  `layerMarkup.ts` its JSX, `screenFiles.ts` pages and components (CSS modules),
  `staticFiles.ts` the rest of the project. `projectFiles.ts` puts them together and
  `projectExport.ts` zips and saves them. `reactExportFixture.ts` is the test design.
