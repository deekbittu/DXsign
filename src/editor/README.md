# editor

The editing surface.

- `CanvasView.tsx` is the canvas in the middle of the window. It passes a scene (for now,
  the theme's canvas color) to the renderer and shows DXH-RENDER-001 with **Reload DXH Studio**
  if CanvasKit cannot start.
- `useCanvasRenderer.ts` loads CanvasKit, creates the renderer for the `<canvas>`, keeps
  the drawing buffer the same size as the element (including high-density screens), and
  disposes the GPU surface and the resize observer when the canvas goes away.

Tools, selection, pan and zoom arrive in Phase 1.
