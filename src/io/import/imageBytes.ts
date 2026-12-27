// Checks that picked bytes are a supported image, by their first bytes rather than the file
// name, and converts them to base64 for embedding in the document.

const MAX_IMAGE_MEGABYTES = 20;
const BYTES_PER_KILOBYTE = 1024;
export const MAX_IMAGE_BYTES = MAX_IMAGE_MEGABYTES * BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE;

/** File signatures, written as text with one character per byte. */
const PNG_SIGNATURE = '\u0089PNG\r\n\u001a\n';
const JPEG_SIGNATURE = '\u00ff\u00d8\u00ff';
const RIFF = 'RIFF';
const WEBP = 'WEBP';
const WEBP_TAG_OFFSET = 8;
/** btoa takes a string; converting in chunks avoids very long argument lists. */
const BASE64_CHUNK = 0x8000;

function startsWith(bytes: Uint8Array, signature: string, offset = 0): boolean {
  for (let index = 0; index < signature.length; index += 1) {
    if (bytes[offset + index] !== signature.charCodeAt(index)) return false;
  }
  return true;
}

/** The image's MIME type, or null when it is not a PNG, JPEG or WebP image. */
export function detectImageType(bytes: Uint8Array): string | null {
  if (startsWith(bytes, PNG_SIGNATURE)) return 'image/png';
  if (startsWith(bytes, JPEG_SIGNATURE)) return 'image/jpeg';
  if (startsWith(bytes, RIFF) && startsWith(bytes, WEBP, WEBP_TAG_OFFSET)) return 'image/webp';
  return null;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let text = '';
  for (let start = 0; start < bytes.length; start += BASE64_CHUNK) {
    text += String.fromCharCode(...bytes.subarray(start, start + BASE64_CHUNK));
  }
  return btoa(text);
}
