# io/export

Writes one layer (with everything inside it) to SVG or PDF. PNG and JPG are drawn by
`render/exportRaster.ts` with the canvas drawing code.

- `isolate.ts`: a copy of the document with the layer alone on a page, at its page
  position. `render/exportScene.ts` builds the scene index and the area to export
  (what the layer draws, cut to clipping frames).
- `svgExport.ts` walks the layer tree. `svgPaint.ts` writes fills and strokes (inside and
  outside strokes by clipping and masking), `svgDefs.ts` the gradients, image patterns,
  filters and clip paths, `svgShapes.ts` short paths for rectangles and ellipses, and
  `svgText.ts` editable text. Outlined text uses `render/text/textOutline.ts`.
- `pdfExport.ts` writes a one-page PDF with pdf-lib. `pdfLook.ts` makes the vector
  operators and `pdfPath.ts` turns SVG path data into PDF paths. Layers PDF can't draw as
  vectors are placed as 2x pictures (`render/exportResources.ts`).

The document is never changed. pdf-lib loads only when a PDF is exported.
