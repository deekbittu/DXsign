# render

Draws the document with CanvasKit (Skia compiled to WebAssembly).

- `loadCanvasKit.ts` loads CanvasKit once. The `.wasm` file is bundled with the app and
  cached by the service worker, so the canvas works offline.
- `canvasRenderer.ts` owns one drawing surface. It uses WebGL (GPU) and falls back to a
  software surface if WebGL is unavailable. It only reads the scene it is given, draws on
  demand at most once per animation frame, resizes the drawing buffer to match the screen's
  pixel ratio. `dispose()` deletes the surface and releases the WebGL context, so a closed
  canvas is not kept in memory.

Phase 0 draws the page background. Layers, dirty-rectangle redraws and visible-area
culling (with rbush) arrive with the editor in Phase 1.
