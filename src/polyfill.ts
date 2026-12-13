import crypto from 'node:crypto';

// Polyfill for Node < 19
if (typeof globalThis.crypto === 'undefined') {
  // Node 16+ has webcrypto in the crypto module
  if (crypto.webcrypto) {
    // @ts-ignore
    globalThis.crypto = crypto.webcrypto;
  } else {
    // @ts-ignore
    globalThis.crypto = {
      // @ts-ignore
      getRandomValues: (buffer: any) => crypto.randomFillSync(buffer),
    };
  }
} else if (typeof globalThis.crypto.getRandomValues === 'undefined') {
  // @ts-ignore
  globalThis.crypto.getRandomValues = (buffer: any) => crypto.randomFillSync(buffer);
}
