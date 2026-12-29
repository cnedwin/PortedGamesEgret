// Decode away from both WebGL contexts. Only raw RGBA is transferred.
// A portrait keeps the same three-pixel gutter as its old atlas rectangle.
self.onmessage = async ({ data: { blob, tiles } }) => {
  let source;
  try {
    source = await createImageBitmap(blob);
    const { width, height } = source;
    if (width !== 1774 || height !== 887) throw Error('Unexpected portrait dimensions');
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.drawImage(source, 0, 0);
    const slices = tiles ? Array.from({ length: 8 }, (_, id) =>
      ctx.getImageData(Math.round(443.5 * (id % 4)), Math.round(443.5 * Math.floor(id / 4)), 442, 442).data)
      : [ctx.getImageData(0, 0, width, height).data];
    self.postMessage(slices, slices.map(p => p.buffer));
  } catch {
    self.postMessage(null);
  } finally {
    source?.close();
  }
};
