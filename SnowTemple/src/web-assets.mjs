/** Browser transport for the scene pack, optional GLBs, and texture maps. */
export function createSnowWebAssets(browser = globalThis, base = new URL('../assets/', import.meta.url), mark) {
  function address(name, version) {
    const url = new URL(name, base);
    if (version === undefined && /^(characters|prop-surfaces)\//.test(name)) version = 'lanterns-1';
    if (version !== undefined) url.searchParams.set('v', version);
    return url;
  }

  return {
    async readBytes(name, { signal, range, version } = {}) {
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
      const bytes = response.ok ? await response.arrayBuffer() : undefined;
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
