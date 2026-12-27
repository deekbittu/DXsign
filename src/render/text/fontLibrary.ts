// Holds every font the canvas can draw text with, as CanvasKit typefaces. Each face is
// registered under its own alias, so a text layer always gets exactly the face it asks
// for (or the nearest weight of its family). Layers whose family is missing are drawn in
// IBM Plex Sans until the font is added.
import type { CanvasKit, Typeface, TypefaceFontProvider } from 'canvaskit-wasm';
import type { TextNode } from '../../document/nodes/nodeTypes';
import { useFontStore, type FontFaceInfo } from '../../fonts/fontStore';

export const FALLBACK_FAMILY = 'IBM Plex Sans';
/** A face in the wrong style counts as this many weight steps away. */
const STYLE_MISMATCH_COST = 1000;

export interface LoadedFace {
  readonly info: FontFaceInfo;
  readonly alias: string;
  readonly typeface: Typeface;
  /** The font file, for turning glyphs into outlines when exporting. */
  readonly data: ArrayBuffer;
}

let canvasKit: CanvasKit | null = null;
let provider: TypefaceFontProvider | null = null;
const faces: LoadedFace[] = [];

export function fontEngine(): { canvasKit: CanvasKit; provider: TypefaceFontProvider } | null {
  return canvasKit && provider ? { canvasKit, provider } : null;
}

export function startFontLibrary(engine: CanvasKit): void {
  if (canvasKit) return;
  canvasKit = engine;
  provider = engine.TypefaceFontProvider.Make();
}

/** Adds a font file. Returns false when CanvasKit can't read it. */
export function addFontData(data: ArrayBuffer, info: FontFaceInfo): boolean {
  if (!canvasKit || !provider) return false;
  const typeface = canvasKit.Typeface.MakeFreeTypeFaceFromData(data);
  if (!typeface) return false;
  const alias = `dxh-face-${String(faces.length)}`;
  provider.registerFont(data, alias);
  faces.push({ info, alias, typeface, data });
  return true;
}

/** Tells the font pickers and the canvas about faces added with addFontData. */
export function announceFaces(added: readonly FontFaceInfo[]): void {
  useFontStore.getState().addFaces(added);
}

function distance(face: FontFaceInfo, weight: number, italic: boolean): number {
  return Math.abs(face.weight - weight) + (face.italic === italic ? 0 : STYLE_MISMATCH_COST);
}

function nearest(candidates: readonly LoadedFace[], weight: number, italic: boolean) {
  let best: LoadedFace | null = null;
  for (const face of candidates) {
    if (!best || distance(face.info, weight, italic) < distance(best.info, weight, italic))
      best = face;
  }
  return best;
}

/** The face a text layer is drawn with. Null only before any font is loaded. */
export function faceFor(node: Pick<TextNode, 'fontFamily' | 'fontWeight' | 'italic'>) {
  const family = faces.filter((face) => face.info.family === node.fontFamily);
  if (family.length > 0) return nearest(family, node.fontWeight, node.italic);
  const fallback = faces.filter((face) => face.info.family === FALLBACK_FAMILY);
  return nearest(fallback, node.fontWeight, node.italic);
}

export function hasFamily(family: string): boolean {
  return faces.some((face) => face.info.family === family);
}
