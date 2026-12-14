import { createRegionStream3D } from '@egret/engine/webgl2/world3d';

export const chunkSize = 24;
const lead = 12;
const key = (i, j) => i + ',' + j;

// The current window is [column-2,column+1] × [row-2,row+1]. An approaching
// edge can bring in four chunks, or two strips and one corner on a diagonal.
// Prepare only the CPU pixel arrays here. Scene ownership starts in chunk().
export function createTerrainStream(edge, paint, rowsPerStep = 48) {
  if (!Number.isInteger(rowsPerStep) || rowsPerStep < 1) throw new RangeError('Expected a positive terrain slice height');
  const bytes = edge * edge * 4;
  // Keep only the RGBA arrays for the last strip we walked out of. Four
  // 292² buffers cost 1.30 MiB. Never retain a material, mesh or GPU texture.
  const recent = new Map();
  const stream = createRegionStream3D({
    radius: 5 * chunkSize, maxRegions: 9, maxBytes: 9 * bytes, concurrency: 1,
    stepsPerFrame: 1, frameBudgetMs: 2,
    async load(id, { schedule }) {
      const [i, j] = id.split(',').map(Number);
      const pixels = new Uint8Array(bytes);
      for (let start = 0; start < edge; start += rowsPerStep) {
        const end = Math.min(edge, start + rowsPerStep);
        await schedule('decode', () => paint(pixels, i * chunkSize, j * chunkSize, start, end));
      }
      return pixels;
    },
    // The game may now own the array through a Texture3D. Never clear its contents.
    dispose() {},
  });
  let previousX, previousY, column, row, dx, dy, incoming = [];
  function approach(position, previous, cell, direction) {
    const offset = position - cell * chunkSize;
    // Spawning near an edge leaves too little travel time for the first strip.
    if (previous === undefined) return offset >= chunkSize - 4 ? 1 : offset <= 4 ? -1 : 0;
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
        incoming = [];
        const add = (a, b) => {
          const id = key(a, b);
          incoming.push({id,i:a,j:b});
          if (!recent.has(id)) regions.push({ id, x: (a + .5) * chunkSize, z: (b + .5) * chunkSize, bytes });
        };
        const side = i + (dx > 0 ? 2 : -3), end = j + (dy > 0 ? 2 : -3);
        for (let n = -2; n <= 1; n++) {
          if (dx) add(side, j + n);
          if (dy) add(i + n, end);
        }
        if (dx && dy) add(side, end);
        stream.focus(regions, { x, z: y });
      }
      if (dx || dy) stream.pump();
      return incoming;
    },
    // Do not refocus before the next draw consumes its prepared strip. A
    // movement tick can cross the boundary in between two 30 Hz renders.
    pump() { if (dx || dy) stream.pump(); },
    retire(left, top, pixels) {
      const id = key(left / chunkSize, top / chunkSize);
      recent.delete(id);
      recent.set(id, pixels);
      if (recent.size > 4) recent.delete(recent.keys().next().value);
    },
    pixels(left, top) {
      const id = key(left / chunkSize, top / chunkSize);
      const pixels = recent.get(id);
      if (!pixels) return stream.get(id);
      recent.delete(id);
      return pixels;
    },
    dispose() { recent.clear(); stream.dispose(); },
  };
}
