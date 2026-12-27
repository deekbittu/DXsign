// Turns pictures in a PDF page into image rectangles: pdf.js hands over decoded pixels
// (or an ImageBitmap), which are encoded as PNG and embedded as an asset. A picture
// fills the unit square of the page's current transform.
import { createId } from '../../document/createId';
import type { DxhAsset } from '../../document/documentModel';
import { applyToPoint, type Matrix } from '../../document/geometry/matrix';
import { rectFromPoints } from '../../document/geometry/rect';
import { createRectangle } from '../../document/nodes/createNode';
import type { DxhNode } from '../../document/nodes/nodeTypes';
import { bytesToBase64 } from './imageBytes';

interface PdfImageData {
  readonly width: number;
  readonly height: number;
  /** pdf.js pixel layout: 1 one bit per pixel, 2 RGB, 3 RGBA. */
  readonly kind?: number;
  readonly data?: Uint8ClampedArray;
  readonly bitmap?: ImageBitmap;
}

export interface PdfObjects {
  get(id: string, callback: (value: unknown) => void): unknown;
}

const RGB = 2;
const RGBA = 3;
const CHANNELS_RGB = 3;
const CHANNELS_RGBA = 4;
const OPAQUE = 255;
const DECODE_TIMEOUT_MS = 10_000;

function toRgba(image: PdfImageData): Uint8ClampedArray | null {
  const { data, kind, width, height } = image;
  if (!data) return null;
  if (kind === RGBA) return data;
  if (kind !== RGB) return null;
  const rgba = new Uint8ClampedArray(width * height * CHANNELS_RGBA);
  for (let pixel = 0; pixel < width * height; pixel += 1) {
    rgba.set(
      data.subarray(pixel * CHANNELS_RGB, pixel * CHANNELS_RGB + CHANNELS_RGB),
      pixel * CHANNELS_RGBA,
    );
    rgba[pixel * CHANNELS_RGBA + CHANNELS_RGB] = OPAQUE;
  }
  return rgba;
}

async function encodePng(image: PdfImageData): Promise<Uint8Array | null> {
  const canvas = new OffscreenCanvas(image.width, image.height);
  const context = canvas.getContext('2d');
  if (!context) return null;
  if (image.bitmap) context.drawImage(image.bitmap, 0, 0);
  else {
    const pixels = toRgba(image);
    if (!pixels) return null;
    context.putImageData(
      new ImageData(new Uint8ClampedArray(pixels), image.width, image.height),
      0,
      0,
    );
  }
  const blob = await canvas.convertToBlob({ type: 'image/png' });
  return new Uint8Array(await blob.arrayBuffer());
}

/** Waits for pdf.js to finish decoding the picture; gives up after a while. */
function lookup(objects: PdfObjects, common: PdfObjects, id: string): Promise<PdfImageData | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve(null);
    }, DECODE_TIMEOUT_MS);
    try {
      (id.startsWith('g_') ? common : objects).get(id, (value) => {
        clearTimeout(timer);
        const image = value as PdfImageData | null;
        resolve(image && image.width > 0 && image.height > 0 ? image : null);
      });
    } catch {
      clearTimeout(timer);
      resolve(null);
    }
  });
}

/** An image rectangle and its asset for a painted picture, or null when it can't be read. */
export async function pdfImageLayer(
  sources: { readonly objects: PdfObjects; readonly common: PdfObjects },
  id: string,
  matrix: Matrix,
  parentId: string,
): Promise<{ node: DxhNode; asset: DxhAsset } | null> {
  const image = await lookup(sources.objects, sources.common, id);
  const bytes = image ? await encodePng(image) : null;
  if (!bytes) return null;
  const corners = [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 },
  ].map((point) => applyToPoint(matrix, point));
  const box = rectFromPoints(corners);
  const asset = {
    id: createId('asset'),
    name: id,
    mimeType: 'image/png',
    data: bytesToBase64(bytes),
  };
  const rectangle = createRectangle({ parentId, ...box }, 'Image');
  const fill = {
    type: 'image',
    assetId: asset.id,
    scaleMode: 'stretch',
    opacity: 1,
    visible: true,
  } as const;
  return { node: { ...rectangle, fills: [fill] }, asset };
}
