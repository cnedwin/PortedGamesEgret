// All 19 startup requests share the browser's connection pool. A queued GLB
// can easily spend several seconds waiting for a socket on mobile. Leave
// the URL, Pages transport, byte limits and decoding to the original loader.
const attemptMs = 25000;

function transient(error) {
  // World3D reports the HTTP status in detail and preserves fetch failures
  // in cause. Don't retry missing artwork, budget failures or bad image data.
  if (error?.code === 'WORLD3D_RESOURCE_FAILED') {
    if (String(error.detail).startsWith('image decode:')) return false;
    const status = /\(HTTP (\d+)\)$/.exec(error.detail)?.[1];
    if (status) return retryStatus(Number(status));
    error = error.cause;
  }
  if (error?.status) return retryStatus(error.status);
  return error instanceof TypeError || ['AbortError','TimeoutError','NetworkError'].includes(error?.name);
}
const retryStatus = status => [408,500,502,503,504].includes(status);

/** Retry only the interrupted resource. No speculative second transfer. */
export async function loadRoadResource(load, owner) {
  for (let attempt = 0; ; attempt++) {
    owner?.throwIfAborted();
    const deadline = AbortSignal.timeout(attemptMs);
    const signal = owner ? AbortSignal.any([owner, deadline]) : deadline;
    try {
      const value = await load(signal);
      if (signal.aborted) {
        value?.dispose?.();
        signal.throwIfAborted();
      }
      return value;
    } catch (error) {
      owner?.throwIfAborted();
      if (attempt || (!deadline.aborted && !transient(error))) throw error;
      // Spread retries when several responses share a dropped connection.
      await new Promise(resolve => setTimeout(resolve, 240 + Math.random() * 320));
    }
  }
}
