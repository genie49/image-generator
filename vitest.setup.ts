import '@testing-library/jest-dom/vitest';
import 'fake-indexeddb/auto';

// jsdom's Blob lacks arrayBuffer/text in older releases; polyfill via FileReader
// so tests can exercise modern browser APIs the same way real code paths do.
if (typeof Blob !== 'undefined' && typeof Blob.prototype.arrayBuffer !== 'function') {
  Blob.prototype.arrayBuffer = function arrayBuffer(): Promise<ArrayBuffer> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(reader.error ?? new Error('FileReader failed'));
      reader.onload = () => resolve(reader.result as ArrayBuffer);
      reader.readAsArrayBuffer(this);
    });
  };
}
