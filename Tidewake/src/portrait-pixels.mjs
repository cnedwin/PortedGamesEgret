// A 3D material needs CPU pixels. Passing the original through a 2D
// texture lease would prepare an additional full page on the overlay GPU.
export async function portraitPixels(url, tiles, owner) {
  if (typeof Worker !== 'function' || typeof OffscreenCanvas !== 'function' ||
      typeof createImageBitmap !== 'function' || owner.aborted) return;
  // RuntimeScope cancellation is portable. Fetch requires a DOM AbortSignal.
  const controller = new AbortController();
  const abort = () => controller.abort();
  owner.addEventListener('abort', abort, { once: true });
  try {
    return await decode(url, tiles, controller.signal);
  } finally {
    owner.removeEventListener('abort', abort);
  }
}

async function decode(url, tiles, signal) {
  const response = await fetch(url, { signal });
  if (!response.ok) throw Error('Portrait request ' + response.status);
  const blob = await response.blob();
  if (signal.aborted) return;
  const worker = new Worker(new URL('./portrait-worker.mjs', import.meta.url), { type: 'module' });
  try {
    return await new Promise(resolve => {
      const cancel = () => done(null);
      const timeout = setTimeout(cancel, 8000);
      function done(pixels) {
        clearTimeout(timeout);
        signal.removeEventListener('abort', cancel);
        resolve(pixels);
      }
      worker.onerror = e => { e.preventDefault(); cancel(); };
      worker.onmessageerror = cancel;
      worker.onmessage = e => done(e.data);
      signal.addEventListener('abort', cancel, { once: true });
      worker.postMessage({ blob, tiles });
    });
  } finally {
    worker.terminate();
  }
}
