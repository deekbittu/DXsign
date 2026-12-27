// Imports a PNG, JPG or WebP image as a rectangle with the image as its fill, at the
// image's own size (very large images are shown smaller; the full picture is kept).
import { createId } from '../../document/createId';
import { createRectangle } from '../../document/nodes/createNode';
import { messages } from '../../ui/messages';
import { bytesToBase64, detectImageType } from './imageBytes';
import { IMPORT_ROOT, type ImportResult } from './importTypes';

/** Longest side an imported image is shown at, in pixels. */
const MAX_SHOWN_SIDE = 4000;

async function imageSize(bytes: Uint8Array, mimeType: string) {
  const bitmap = await createImageBitmap(new Blob([bytes.slice()], { type: mimeType }));
  const size = { width: bitmap.width, height: bitmap.height };
  bitmap.close();
  return size;
}

export async function importImage(bytes: Uint8Array, name: string): Promise<ImportResult> {
  const mimeType = detectImageType(bytes);
  if (!mimeType) throw new Error(`${name} is not a PNG, JPG or WebP image`);
  const natural = await imageSize(bytes, mimeType);
  const shrink = Math.min(1, MAX_SHOWN_SIDE / Math.max(natural.width, natural.height));
  const width = Math.max(1, Math.round(natural.width * shrink));
  const height = Math.max(1, Math.round(natural.height * shrink));
  const asset = { id: createId('asset'), name, mimeType, data: bytesToBase64(bytes) };
  const rectangle = createRectangle({ parentId: IMPORT_ROOT, x: 0, y: 0, width, height }, name);
  const fill = {
    type: 'image',
    assetId: asset.id,
    scaleMode: 'fill',
    opacity: 1,
    visible: true,
  } as const;
  const report = shrink < 1 ? [messages.exchange.reportItems.imageScaled(width, height)] : [];
  return { name, nodes: [{ ...rectangle, fills: [fill] }], assets: [asset], report };
}
