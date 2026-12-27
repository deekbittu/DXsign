// Decoded images for image fills, keyed by asset. Embedded assets are decoded from base64
// the first time they are drawn and kept in an LRU cache, so memory stays bounded however
// many images a design holds. Assets saved next to the file are not loaded yet (milestone
// 1H adds that), so those fills are skipped.
import type { CanvasKit, Image } from 'canvaskit-wasm';
import type { DxhAsset } from '../../document/documentModel';
import { LruCache } from '../lruCache';

/** Decoded images kept in memory at once. */
const IMAGE_CACHE_SIZE = 64;

function base64ToBytes(data: string): Uint8Array {
  const text = atob(data);
  const bytes = new Uint8Array(text.length);
  for (let index = 0; index < text.length; index += 1) bytes[index] = text.charCodeAt(index);
  return bytes;
}

export class ImageCache {
  /** Keyed by the asset object, so a replaced asset is decoded again. */
  private readonly cache = new LruCache<DxhAsset, Image | null>(IMAGE_CACHE_SIZE, (image) => {
    image?.delete();
  });

  constructor(private readonly canvasKit: CanvasKit) {}

  /** The decoded image, or null when the asset is missing, not embedded or unreadable. */
  get(asset: DxhAsset | undefined): Image | null {
    if (!asset?.data) return null;
    const cached = this.cache.get(asset);
    if (cached !== undefined) return cached;
    const image = this.decode(asset.data);
    this.cache.set(asset, image);
    return image;
  }

  private decode(data: string): Image | null {
    try {
      return this.canvasKit.MakeImageFromEncoded(base64ToBytes(data));
    } catch {
      return null;
    }
  }

  dispose(): void {
    this.cache.clear();
  }
}
