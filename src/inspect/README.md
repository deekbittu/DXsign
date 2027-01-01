# inspect

Inspect mode, for handing a finished design to a developer. It only reads the document:
nothing here runs a command, so switching to Inspect can never change a file.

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
