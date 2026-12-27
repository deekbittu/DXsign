// Turns a text layer into outlines: SVG path data in the layer's own box, glyph by glyph,
// from the same paragraph layout the canvas draws. Glyph IDs from the layout index the
// font file, which opentype.js (MIT) reads to get each glyph's shape. WOFF2 files (the
// bundled fonts) are unpacked first with woff2-encoder (MIT), loaded only when needed.
// Used by SVG export (outlined text) and PDF export: call prepareOutlines first.
import { parse, type Font } from 'opentype.js';
import type { DxhNode, TextNode } from '../../document/nodes/nodeTypes';
import { LruCache } from '../lruCache';
import { faceFor } from './fontLibrary';
import { layoutText } from './textLayout';

const PARSED_FONT_CACHE_SIZE = 16;
/** Decimal places in exported path data. */
const PATH_DECIMALS = 2;

const parsedFonts = new LruCache<ArrayBuffer, Font | null>(PARSED_FONT_CACHE_SIZE);

function parseFont(data: ArrayBuffer): Font | null {
  try {
    return parse(data);
  } catch {
    return null;
  }
}

const WOFF2_SIGNATURE = 'wOF2';

function isWoff2(data: ArrayBuffer): boolean {
  const start = new Uint8Array(data, 0, Math.min(WOFF2_SIGNATURE.length, data.byteLength));
  return String.fromCharCode(...start) === WOFF2_SIGNATURE;
}

async function unpacked(data: ArrayBuffer): Promise<ArrayBuffer> {
  if (!isWoff2(data)) return data;
  const { default: decompress } = await import('woff2-encoder/decompress');
  return (await decompress(data)).slice().buffer;
}

/** Reads the fonts the text layers use, so textOutlinePath can outline them. */
export async function prepareOutlines(nodes: Iterable<DxhNode>): Promise<void> {
  for (const node of nodes) {
    const face = node.type === 'text' ? faceFor(node) : null;
    if (!face || parsedFonts.get(face.data) !== undefined) continue;
    try {
      parsedFonts.set(face.data, parseFont(await unpacked(face.data)));
    } catch {
      parsedFonts.set(face.data, null);
    }
  }
}

/** SVG path data of the layer's letters, or null when its font isn't ready (see prepareOutlines). */
export function textOutlinePath(node: TextNode): string | null {
  const layout = layoutText(node);
  const face = faceFor(node);
  const font = face ? parsedFonts.get(face.data) : null;
  if (!layout || !font) return null;
  const parts: string[] = [];
  for (const line of layout.paragraph.getShapedLines()) {
    for (const run of line.runs) {
      run.glyphs.forEach((glyphId, index) => {
        const x = run.positions[index * 2] ?? 0;
        const y = (run.positions[index * 2 + 1] ?? 0) + layout.offsetY;
        parts.push(font.glyphs.get(glyphId).getPath(x, y, run.size).toPathData(PATH_DECIMALS));
      });
    }
  }
  return parts.join(' ');
}
