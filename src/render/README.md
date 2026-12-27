# render

Draws the document with CanvasKit (Skia compiled to WebAssembly). It only reads the
document and never changes it.

- `loadCanvasKit.ts` loads CanvasKit once; `loadRenderResources.ts` also loads the
  interface font for labels. Both files are bundled and cached for offline use.
- `scene/` keeps the visible layers of the page in an rbush spatial index with their page
  matrices, boxes and drawing order. After each edit it compares old and new layers and
  reports only the areas that changed.
- `canvasRenderer.ts` owns one WebGL surface (software if WebGL is missing). The design is
  kept in an offscreen image:
  - an edit redraws only the changed areas (dirty rectangles);
  - a pan moves the image by whole pixels and draws only the strips that came into view
    (`contentPlan.ts` decides which);
  - a zoom redraws the visible area, and only layers the index finds in view are drawn.
    Editor marks (selection, handles, guides, grids, frame names) are drawn on top each
    frame. `dispose()` releases the surface and the WebGL context.
- `draw/` draws layers. Children of a frame share one clip instead of one clip per layer.
  For each layer, in order: background blur, then (only when needed) one layer for
  opacity, blend mode and layer blur, then drop shadows, fills (solid, gradient, image),
  inner shadows and strokes. Inside and outside strokes are drawn twice as wide under a
  clip. Shape outlines (`shapePath.ts`, LRU of 16,384) and decoded images
  (`imageCache.ts`, LRU of 64) are cached; both are freed when they leave the cache and
  when the renderer is disposed.
- `scene/paintOutset.ts` works out how far strokes, shadows and blurs reach past a
  layer's box, so the spatial index and dirty areas include them.
- `overlays/` draws editor marks in screen pixels, so they stay sharp at any zoom.
- `text/` holds the fonts loaded into CanvasKit (`fontLibrary.ts`), text layout and glyph
  runs (`textLayout.ts`, LRU of 500 layouts), and caret and selection positions
  (`textCaret.ts`). Text draws through the same fill, stroke and shadow code as shapes.
- `lruCache.ts` is a small cache with a size limit, used for parsed colors, shape outlines and images.
- Export: `exportScene.ts` prepares one layer alone for export, `exportRaster.ts` draws it
  to PNG or JPG at 1x to 4x on an offscreen surface, `exportResources.ts` draws single
  layers as pictures for PDF export, and `text/textOutline.ts` turns text into outline
  paths (opentype.js) for SVG and PDF.
