/** Browser transport for the scene pack, optional GLBs, and texture maps. */
export function createSnowWebAssets(browser = globalThis, base = new URL('../assets/', import.meta.url), mark) {
  function address(name, version) {
    const url = new URL(name, base);
    if (version === undefined && /^(characters|prop-surfaces)\//.test(name)) version = 'lanterns-1';
    if (version !== undefined) url.searchParams.set('v', version);
    return url;
  }

  let lastTransfer = 0;
  // Observe the decoded stream as it is consumed. Do not clone a large file
  // or count receipt of the headers as a successful body transfer.
  function bodyBytes(response, signal, onProgress) {
    if (!onProgress || !response.body?.pipeThrough || typeof TransformStream !== 'function') {
      return response.arrayBuffer();
    }
    const observed = response.body.pipeThrough(new TransformStream({
      transform(bytes, target) {
        if (bytes.byteLength) {
          lastTransfer = performance.now();
          onProgress();
        }
        target.enqueue(bytes);
      }
    }), { signal });
    return new Response(observed).arrayBuffer();
  }

  return {
    // The published Demo loader can withhold the entire verified retry until
    // its digest matches. Allow the 30 s image gate, 120 s retry and 5 s to
    // hand off the bytes. Source, offline and Save-Data runs keep short waits.
    recoveryIdleMs: browser.demoStaticReady && base.pathname.startsWith('/Demo/SnowTemple/') &&
      !browser.navigator?.connection?.saveData ? 155000 : undefined,
    get lastTransfer() { return lastTransfer; },
    async readBytes(name, { signal, range, version, onProgress } = {}) {
      const headers = range ? { Range: 'bytes=' + range.start + '-' + range.end } : undefined;
      mark?.('bytes.' + name + '.request');
      const response = await browser.fetch(address(name, version), { signal, headers });
      mark?.('bytes.' + name + '.headers');
      const { status } = response;
      let offset = 0;
      if (range && status !== 200) {
        const contentRange = 'bytes ' + range.start + '-' + range.end + '/' + range.total;
        if (status !== 206 || response.headers.get('Content-Range') !== contentRange) {
          await response.body?.cancel();
          return { status };
        }
        offset = range.start;
      }
      const bytes = response.ok ? await bodyBytes(response, signal, onProgress) : undefined;
      mark?.('bytes.' + name + '.read');
      return { status, offset, bytes };
    },
    async readJson(name, { signal, version } = {}) {
      const response = await browser.fetch(address(name, version), { signal });
      return { status: response.status, value: response.ok ? await response.json() : undefined };
    },
    decodeImage(bytes, { mimeType, signal } = {}) {
      signal?.throwIfAborted();
      return browser.createImageBitmap(new browser.Blob([bytes], { type: mimeType }), {
        colorSpaceConversion: 'none', premultiplyAlpha: 'none'
      });
    }
  };
}
