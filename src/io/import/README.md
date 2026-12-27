# io/import

Turns outside files into DXH layers. Every importer returns an `ImportResult`
(`importTypes.ts`): new layers (parents before children, roots under `IMPORT_ROOT`), the
image assets they use, and plain-language report lines. The editor
(`editor/actions/importActions.ts`) places the roots, adds everything in one undo step and
shows the report.

- `imageImport.ts`: PNG, JPG and WebP become a rectangle with an image fill.
  `imageBytes.ts` checks image types by their first bytes.
- `svgImport.ts`, `svgLayers.ts`, `svgShapes.ts`, `svgPaint.ts`: SVG is attached to the
  page out of sight, so the browser resolves CSS, units and transforms. Shapes become
  vector layers (CanvasKit parses every path command, arcs included), `<text>` becomes
  text layers, embedded `<image>` becomes image rectangles. Filters, clip paths, masks,
  `<use>` and `<foreignObject>` are reported as left out.
- `pdfImport.ts`, `pdfPaths.ts`, `pdfImages.ts`: pdf.js reads each page's drawing
  operations; paths keep their fill, stroke, transparency and width, pictures become image
  rectangles, and text from the text layer becomes text layers in IBM Plex Sans.
  Shadings are reported as left out. At most 30 pages are imported.

SVG and PDF readers are loaded only when such a file is imported.
