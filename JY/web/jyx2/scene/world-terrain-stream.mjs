import { createRegionStream3D } from '@egret/engine/webgl2/world3d';

export const chunkSize = 24;
const lead = 12;
const key = (i, j) => i + ',' + j;

// The current window is [column-2,column+1] × [row-2,row+1]. An approaching
// edge can bring in four chunks, or two strips and one corner on a diagonal.
// Prepare only the CPU pixel arrays here. Scene ownership starts in chunk().
export function createTerrainStream(edge, paint) {
  const bytes = edge * edge * 4;
  const stream = createRegionStream3D({
    radius: 5 * chunkSize, maxRegions: 9, maxBytes: 9 * bytes, concurrency: 1,
    stepsPerFrame: 1, frameBudgetMs: 2,
    async load(id, { schedule }) {
      const [i, j] = id.split(',').map(Number);
      const pixels = new Uint8Array(bytes);
      for (let start = 0; start < edge; start += 48) {
        const end = Math.min(edge, start + 48);
        await schedule('decode', () => paint(pixels, i * chunkSize, j * chunkSize, start, end));
      }
      return pixels;
    },
    // The game may now own the array through a Texture3D. Never clear its contents.
    dispose() {},
  });
  let previousX, previousY, column, row, dx, dy;
  function approach(position, previous, cell, direction) {
    const offset = position - cell * chunkSize;
    if (position === previous) return direction;
    if (position > previous && offset >= chunkSize - lead) return 1;
    if (position < previous && offset <= lead) return -1;
    return 0;
  }
  return {
    update(x, y) {
      const i = Math.floor(x / chunkSize), j = Math.floor(y / chunkSize);
      const nextX = approach(x, previousX, i, dx), nextY = approach(y, previousY, j, dy);
      previousX = x;
      previousY = y;
      if (column !== i || row !== j || dx !== nextX || dy !== nextY) {
        column = i;
        row = j;
        dx = nextX;
        dy = nextY;
        const regions = [];
        const add = (a, b) => regions.push({ id: key(a, b), x: (a + .5) * chunkSize, z: (b + .5) * chunkSize, bytes });
        const side = i + (dx > 0 ? 2 : -3), end = j + (dy > 0 ? 2 : -3);
        for (let n = -2; n <= 1; n++) {
          if (dx) add(side, j + n);
          if (dy) add(i + n, end);
        }
        if (dx && dy) add(side, end);
        stream.focus(regions, { x, z: y });
      }
      if (dx || dy) stream.pump();
    },
    pixels(left, top) { return stream.get(key(left / chunkSize, top / chunkSize)); },
    dispose() { stream.dispose(); },
  };
}
