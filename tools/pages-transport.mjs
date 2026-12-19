// Embedded in the Pages staging tree only. Keep this function self-contained:
// HTML executes it before the first game script, JY calls it in its module worker.
export function assetTransport(base, files, request, fallback) {
  const root = new URL(base);
  function locate(source) {
    const href = source instanceof Request ? source.url : String(source);
    if (!/\.(glb|bin)(?:[?#]|$)/i.test(href)) return;
    const url = new URL(href, globalThis.location?.href);
    if (url.origin !== root.origin || !url.pathname.startsWith(root.pathname)) return;
    const key = url.pathname.slice(root.pathname.length);
    if (!Object.hasOwn(files, key)) return;
    const [length, version] = files[key];
    const type = key.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream';
    url.pathname += '.pack';
    url.searchParams.set('pg', version);
    return { url, length, type };
  }

  async function unpack(response, file, signal) {
    const headers = new Headers(response.headers);
    for (const name of ['Accept-Ranges', 'Content-Range', 'Content-Encoding', 'ETag', 'Content-Digest']) {
      headers.delete(name);
    }
    headers.set('Content-Length', file.length);
    headers.set('Content-Type', file.type);
    let body = response.body;
    if (body && typeof DecompressionStream === 'function') {
      body = body.pipeThrough(new DecompressionStream('gzip'));
    } else if (body) {
      const [inflate, bytes] = await Promise.all([fallback(), response.arrayBuffer()]);
      signal?.throwIfAborted();
      body = inflate(new Uint8Array(bytes));
      if (body.byteLength !== file.length) throw new Error('Unexpected packed asset length');
    }
    return new Response(body, { headers });
  }

  async function fetchAsset(input, init) {
    const file = locate(input);
    if (!file) return request(input, init);
    const method = String(init?.method ?? (input instanceof Request ? input.method : 'GET')).toUpperCase();
    // Constructing a Request can transfer its body. Leave non-read requests untouched.
    if (method !== 'GET' && method !== 'HEAD') return request(input, init);
    const source = new Request(input, init);
    // Byte ranges in the scene index describe the original file, not the gzip
    // stream. The pack reader supports an origin that returns the full 200.
    const headers = new Headers(source.headers);
    headers.delete('Range');
    headers.delete('If-Range');
    const packed = new Request(file.url, source);
    const response = await request(packed, { headers });
    if (response.status !== 200) return response;
    return unpack(response, file, source.signal);
  }

  return { fetchAsset, locate, unpack };
}
