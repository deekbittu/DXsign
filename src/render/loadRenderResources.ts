// Loads what the renderer needs before it can draw: CanvasKit and the IBM Plex Sans font
// used for frame names and size labels. Both are bundled, so this works offline.
import type { CanvasKit, Typeface } from 'canvaskit-wasm';
import uiFontUrl from '../ui/theme/fonts/IBMPlexSans-Regular.woff2?url';
import { loadCanvasKit } from './loadCanvasKit';

export interface RenderResources {
  readonly canvasKit: CanvasKit;
  readonly uiTypeface: Typeface;
}

let resourcesPromise: Promise<RenderResources> | null = null;

async function loadUiTypeface(canvasKit: CanvasKit): Promise<Typeface> {
  const response = await fetch(uiFontUrl);
  if (!response.ok)
    throw new Error(`The interface font could not be loaded (${String(response.status)})`);
  const typeface = canvasKit.Typeface.MakeFreeTypeFaceFromData(await response.arrayBuffer());
  if (!typeface) throw new Error('The interface font could not be read');
  return typeface;
}

async function loadAll(): Promise<RenderResources> {
  const canvasKit = await loadCanvasKit();
  return { canvasKit, uiTypeface: await loadUiTypeface(canvasKit) };
}

/** Resolves once; a failed load is retried on the next call. */
export function loadRenderResources(): Promise<RenderResources> {
  resourcesPromise ??= loadAll().catch((error: unknown) => {
    resourcesPromise = null;
    throw error;
  });
  return resourcesPromise;
}
