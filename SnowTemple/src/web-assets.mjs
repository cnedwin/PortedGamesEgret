/** Browser transport for the scene pack, optional GLBs, and texture maps. */
export function createSnowWebAssets(browser = globalThis, base = new URL('../assets/', import.meta.url)) {
  function address(name, version) {
    const url = new URL(name, base);
    if (version !== undefined) url.searchParams.set('v', version);
    return url;
  }

  return {
    async readBytes(name, { signal, range, version } = {}) {
      const headers = range ? { Range: 'bytes=' + range.start + '-' + range.end } : undefined;
      const response = await browser.fetch(address(name, version), { signal, headers });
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
      return { status, offset, bytes: response.ok ? await response.arrayBuffer() : undefined };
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
