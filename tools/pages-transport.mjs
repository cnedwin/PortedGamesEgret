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
    const [length, version, compressed, integrity] = files[key];
    const type = key.endsWith('.glb') ? 'model/gltf-binary' : 'application/octet-stream';
    url.pathname += '.pack';
    url.searchParams.set('pg', version);
    return { url, length, type, compressed, integrity };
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
    const response = await request(packed, { headers }, file);
    if (response.status !== 200) return response;
    return unpack(response, file, source.signal);
  }

  return { fetchAsset, locate, unpack };
}

// Only the staged loaders supply the third argument, from their embedded file tables.
// A retry stays on the same origin and uses only the public asset identity.
export function recoverPacks(request, folder, env = globalThis) {
  const origin = 'https://egret.com', root = '/Demo/' + folder;
  if (env.location?.origin !== origin || !env.location.pathname.startsWith(root) ||
      env.navigator?.connection?.saveData || !env.AbortSignal?.any ||
      !('integrity' in env.Request.prototype) || !env.ReadableStream) return request;
  return async (input, init, file) => {
    if (!file?.integrity || input.method !== 'GET' || file.url.origin !== origin ||
        !file.url.pathname.startsWith(root)) return request(input, init);
    const { signal } = input;
    signal.throwIfAborted();
    const primary = new AbortController(), secondary = new AbortController();
    let pending, deadline, timer;
    function stop() {
      clearTimeout(timer);
      clearTimeout(deadline);
      secondary.abort();
    }
    function alternate() {
      if (pending || signal.aborted || secondary.signal.aborted) return pending;
      const url = new URL(file.url.pathname, origin);
      if (url.origin !== origin || !url.pathname.startsWith(root)) return;
      url.searchParams.set('v', file.integrity.slice(7, 23));
      deadline = setTimeout(() => secondary.abort(), 120000);
      // Reload through the same site. Verify the entire retry before resuming.
      pending = request(url, {
        integrity: file.integrity, signal: env.AbortSignal.any([signal, secondary.signal]),
        credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error', mode: 'same-origin', cache: 'reload',
      }).then(response => {
        if (response.status !== 200 || !response.body) return;
        primary.abort();
        return response;
      }, () => undefined).finally(() => clearTimeout(deadline));
      return pending;
    }
    // A slow, progressing download is not a failure. Integrity-checked images
    // are delivered as one body, so allow more time before a second attempt.
    function progress() {
      if (pending) return;
      clearTimeout(timer);
      timer = setTimeout(alternate, input.integrity ? 30000 : file.early ? 6000 : 12000);
    }
    progress();
    let local, failure;
    try {
      local = await request(input, { ...init, redirect: 'error', signal: env.AbortSignal.any([signal, primary.signal]) });
    } catch (error) { failure = error; }
    if (local?.status !== 200 || !local.body) {
      clearTimeout(timer);
      const other = await alternate();
      signal.throwIfAborted();
      if (!other && !local) throw failure;
      return other ?? local;
    }
    // Keep streaming directly into the decoder. No clone, tee or whole-file
    // buffer on the normal path. A 200 may still break after the headers.
    let reader = local.body.getReader(), consumed = 0, resumed = false;
    const stream = new ReadableStream({
      async pull(out) {
        try {
          let skip = 0;
          for (;;) {
            let chunk;
            try {
              chunk = await reader.read();
              if (chunk.done && consumed !== file.compressed) throw new TypeError('Incomplete asset pack');
            } catch (error) {
              if (resumed || signal.aborted || secondary.signal.aborted) throw error;
              const other = await alternate();
              signal.throwIfAborted();
              if (!other) throw error;
              reader = other.body.getReader();
              resumed = true;
              skip = consumed;
              continue;
            }
            if (chunk.done) { stop(); out.close(); return; }
            if (!resumed) progress();
            // The decoder already saw this exact prefix. Resume
            // at the byte offset, independent of the two requests' chunk sizes.
            if (skip >= chunk.value.length) { skip -= chunk.value.length; continue; }
            const bytes = skip ? chunk.value.subarray(skip) : chunk.value;
            consumed += bytes.length;
            out.enqueue(bytes);
            return;
          }
        } catch (error) { stop(); throw error; }
      },
      cancel(reason) {
        stop();
        primary.abort();
        return reader.cancel(reason).catch(() => {});
      },
    });
    return new Response(stream, { headers: local.headers });
  };
}

// Small static assets are decoded as a whole by these games. Use integrity on
// both legs so a stale local JSON or image can never be spliced into a new one.
export function routePictures(request, game, table, env = globalThis) {
  const root = '/Demo/' + game + '/';
  if (env.location?.origin !== 'https://egret.com' || !env.location.pathname.startsWith(root) ||
      env.navigator?.connection?.saveData || !env.AbortSignal?.any || !('integrity' in env.Request.prototype)) return request;
  return (input, init, pack) => {
    if (pack) return request(input, init, pack);
    const original = input instanceof Request;
    const url = new URL(original ? input.url : input, env.location.href);
    const name = url.pathname.slice(root.length);
    if (url.origin !== env.location.origin || !url.pathname.startsWith(root) ||
        !Object.hasOwn(table, name) || url.username || url.password ||
        (original && input.method !== 'GET') || (init?.method ?? 'GET') !== 'GET' ||
        init?.body != null || init?.headers || (original && !input.headers.keys().next().done) ||
        init?.integrity || (original && input.integrity) || (init?.mode ?? input.mode) === 'no-cors') {
      return request(input, init);
    }
    const [compressed, integrity] = table[name];
    return request(new Request(original ? input : url, { ...init, integrity }), undefined, { url, compressed, integrity });
  };
}
