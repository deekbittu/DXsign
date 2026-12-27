// Loads what the renderer needs before it can draw: CanvasKit, the IBM Plex Sans font
// used for frame names and size labels, and the bundled fonts for text layers. All are
// bundled, so this works offline.
import type { CanvasKit, Typeface } from 'canvaskit-wasm';
import uiFontUrl from '../ui/theme/fonts/IBMPlexSans-Regular.woff2?url';
import { setTextMeasurer } from '../document/nodes/textFit';
import { loadBundledFonts } from '../fonts/bundledFonts';
import { loadCanvasKit } from './loadCanvasKit';
import { startFontLibrary } from './text/fontLibrary';
import { measureText } from './text/textLayout';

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
  startFontLibrary(canvasKit);
  await loadBundledFonts();
  setTextMeasurer(measureText);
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
