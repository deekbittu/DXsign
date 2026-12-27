// Checks image type detection and base64 conversion for image fills.
import { bytesToBase64, detectImageType } from './imageBytes';

describe('image bytes', () => {
  it('recognises PNG, JPEG and WebP by their first bytes', () => {
    expect(detectImageType(Uint8Array.of(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a))).toBe(
      'image/png',
    );
    expect(detectImageType(Uint8Array.of(0xff, 0xd8, 0xff, 0xe0))).toBe('image/jpeg');
    const webp = new TextEncoder().encode('RIFF\u0000\u0000\u0000\u0000WEBPVP8 ');
    expect(detectImageType(webp)).toBe('image/webp');
  });

  it('refuses other files', () => {
    expect(detectImageType(new TextEncoder().encode('<svg></svg>'))).toBeNull();
    expect(detectImageType(new Uint8Array())).toBeNull();
  });

  it('converts bytes to base64', () => {
    expect(bytesToBase64(new TextEncoder().encode('hello'))).toBe('aGVsbG8=');
  });
});
