// The deployment worker returns a complete response after a same-site retry.
// Check its identity again against the game's admitted font manifest.
export async function readHostedFont(base, artifact, signal, request = fetch) {
  const { sha256, path, byteLength } = artifact;
  if (!/^[a-f0-9]{64}$/.test(sha256) || path !== 'build/blobs/sha256/' + sha256)
    throw Error('INQUEST_FONT_PATH');
  const url = new URL(path, base);
  const controller = new AbortController();
  const abort = () => controller.abort(signal.reason);
  // AssetLoadContext provides the engine's portable cancellation interface.
  if (signal.aborted) throw signal.reason;
  signal.addEventListener('abort', abort, { once: true });
  const timer = setTimeout(() => controller.abort(), 240000);
  try {
    const response = await request(url, {
      mode: 'same-origin', credentials: 'omit', redirect: 'error', signal: controller.signal
    });
    if (response.status !== 200 || response.redirected || response.url !== url.href) throw Error('INQUEST_FONT_RESPONSE');
    const bytes = new Uint8Array(await response.arrayBuffer());
    if (bytes.byteLength !== byteLength) throw Error('INQUEST_FONT_LENGTH');
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    if (Array.from(hash, n => n.toString(16).padStart(2, '0')).join('') !== sha256) throw Error('INQUEST_FONT_CHANGED');
    controller.signal.throwIfAborted();
    return bytes;
  } finally {
    clearTimeout(timer);
    signal.removeEventListener('abort', abort);
  }
}
