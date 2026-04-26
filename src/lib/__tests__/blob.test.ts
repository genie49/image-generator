import { describe, it, expect } from 'vitest';
import { base64ToBlob, blobToBase64 } from '../blob';

describe('base64ToBlob / blobToBase64', () => {
  it('round-trips a small PNG header', async () => {
    // 8 bytes of PNG signature
    const pngSig = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const blob = new Blob([pngSig], { type: 'image/png' });
    const b64 = await blobToBase64(blob);
    const blob2 = base64ToBlob(b64, 'image/png');
    const buf = new Uint8Array(await blob2.arrayBuffer());
    expect(Array.from(buf)).toEqual(Array.from(pngSig));
    expect(blob2.type).toBe('image/png');
  });

  it('base64ToBlob produces a blob with the requested mime', () => {
    const b64 = 'aGVsbG8='; // "hello"
    const blob = base64ToBlob(b64, 'image/jpeg');
    expect(blob.type).toBe('image/jpeg');
    expect(blob.size).toBe(5);
  });
});
