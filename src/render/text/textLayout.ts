// Lays out a text layer with CanvasKit's paragraph engine (line breaks, alignment, line
// height, letter spacing) and turns the result into glyph runs that draw with any paint,
// so fills, gradients, images, strokes and shadows work on text like on shapes. Layouts
// are cached per layer version, with a size cap.
import type { GlyphRun, Paragraph, TextBlob } from 'canvaskit-wasm';
import type { TextNode } from '../../document/nodes/nodeTypes';
import type { TextSize } from '../../document/nodes/textFit';
import { LruCache } from '../lruCache';
import { faceFor, fontEngine, type LoadedFace } from './fontLibrary';

const LAYOUT_CACHE_SIZE = 500;
/** Width used to lay out auto-width text before it is measured. */
const UNLIMITED_WIDTH = 1e6;
/** Slant applied when a font has no italic of its own (CanvasKit's convention). */
const FAKE_ITALIC_SKEW = -0.25;
const HALF = 0.5;
/** Numbers per glyph transform (RSXform). */
const RSX_SIZE = 4;
const VERTICAL_SHARE = { top: 0, middle: HALF, bottom: 1 } as const;

export interface TextLayout {
  readonly paragraph: Paragraph;
  readonly blobs: readonly TextBlob[];
  /** Where the paragraph's top sits in the layer's box (vertical alignment). */
  readonly offsetY: number;
}

const cache = new LruCache<TextNode, TextLayout>(LAYOUT_CACHE_SIZE, (layout) => {
  layout.paragraph.delete();
  for (const blob of layout.blobs) blob.delete();
});

function buildParagraph(node: TextNode, face: LoadedFace): Paragraph | null {
  const engine = fontEngine();
  if (!engine) return null;
  const { canvasKit, provider } = engine;
  const align = {
    left: canvasKit.TextAlign.Left,
    center: canvasKit.TextAlign.Center,
    right: canvasKit.TextAlign.Right,
    justify: canvasKit.TextAlign.Justify,
  }[node.textAlign];
  const style = new canvasKit.ParagraphStyle({
    textAlign: align,
    textStyle: {
      color: canvasKit.BLACK,
      fontFamilies: [face.alias],
      fontSize: node.fontSize,
      letterSpacing: node.letterSpacing,
      ...(node.lineHeight !== null && node.fontSize > 0
        ? { heightMultiplier: node.lineHeight / node.fontSize, halfLeading: true }
        : {}),
    },
  });
  const builder = canvasKit.ParagraphBuilder.MakeFromFontProvider(style, provider);
  builder.addText(node.characters);
  const paragraph = builder.build();
  builder.delete();
  return paragraph;
}

function layoutWidth(paragraph: Paragraph, node: TextNode): number {
  if (node.sizing !== 'auto-width') return node.width;
  paragraph.layout(UNLIMITED_WIDTH);
  return Math.ceil(paragraph.getMaxIntrinsicWidth());
}

/** Each glyph's transform (scale-cos, sin, x, y): no rotation, at its shaped position. */
function placements(run: GlyphRun): Float32Array {
  const transforms = new Float32Array(run.glyphs.length * RSX_SIZE);
  for (let index = 0; index < run.glyphs.length; index += 1) {
    const x = run.positions[index * 2] ?? 0;
    const y = run.positions[index * 2 + 1] ?? 0;
    transforms.set([1, 0, x, y], index * RSX_SIZE);
  }
  return transforms;
}

function glyphBlobs(paragraph: Paragraph, face: LoadedFace): TextBlob[] {
  const engine = fontEngine();
  if (!engine) return [];
  const { canvasKit } = engine;
  const blobs: TextBlob[] = [];
  for (const line of paragraph.getShapedLines()) {
    for (const run of line.runs) {
      const font = new canvasKit.Font(face.typeface, run.size);
      font.setEmbolden(run.fakeBold);
      font.setSkewX(run.fakeItalic ? FAKE_ITALIC_SKEW : 0);
      blobs.push(canvasKit.TextBlob.MakeFromRSXformGlyphs(run.glyphs, placements(run), font));
      font.delete();
    }
  }
  return blobs;
}

/** The layer's laid-out text, or null before fonts are loaded. Owned by the cache. */
export function layoutText(node: TextNode): TextLayout | null {
  const cached = cache.get(node);
  if (cached) return cached;
  const face = faceFor(node);
  const paragraph = face ? buildParagraph(node, face) : null;
  if (!face || !paragraph) return null;
  paragraph.layout(Math.max(1, layoutWidth(paragraph, node)));
  const offsetY = (node.height - paragraph.getHeight()) * VERTICAL_SHARE[node.verticalAlign];
  const layout = { paragraph, blobs: glyphBlobs(paragraph, face), offsetY };
  cache.set(node, layout);
  return layout;
}

/** Size of the text for auto-sized boxes: `maxWidth` null means no wrapping. */
export function measureText(node: TextNode, maxWidth: number | null): TextSize {
  const face = faceFor(node);
  const paragraph = face ? buildParagraph(node, face) : null;
  if (!paragraph) return { width: node.width, height: node.height };
  paragraph.layout(maxWidth ?? UNLIMITED_WIDTH);
  const width = maxWidth ?? Math.ceil(paragraph.getMaxIntrinsicWidth());
  const size = { width: Math.max(1, width), height: Math.ceil(paragraph.getHeight()) };
  paragraph.delete();
  return size;
}

/** Drops every cached layout, after fonts change. */
export function clearTextLayouts(): void {
  cache.clear();
}
