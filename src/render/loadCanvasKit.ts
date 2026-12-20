// Loads CanvasKit (Skia compiled to WebAssembly) once and shares it. It is loaded as a
// separate chunk so the window appears before the large renderer arrives, and the .wasm
// file is bundled with the app so the canvas works offline.
import type { CanvasKit } from 'canvaskit-wasm';
import canvasKitWasmUrl from 'canvaskit-wasm/bin/canvaskit.wasm?url';

let canvasKitPromise: Promise<CanvasKit> | null = null;

async function initCanvasKit(): Promise<CanvasKit> {
  const { default: CanvasKitInit } = await import('canvaskit-wasm');
  return CanvasKitInit({ locateFile: () => canvasKitWasmUrl });
}

/** Resolves to CanvasKit; a failed load is retried on the next call. */
export function loadCanvasKit(): Promise<CanvasKit> {
  canvasKitPromise ??= initCanvasKit().catch((error: unknown) => {
    canvasKitPromise = null;
    throw error;
  });
  return canvasKitPromise;
}
