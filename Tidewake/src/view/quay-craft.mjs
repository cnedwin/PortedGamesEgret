// Detail cells in the second wall sheet. Keep their coordinates in one place
// so moving an ornament never consumes the town's seeded random stream.
export const craft = Object.freeze({
  paper: 24,
  screen: 25,
  peony: 26,
  waves: 27,
  silk: 28,
  porcelain: 29,
  lion: 30,
  crane: 31,
  slate: 32,
  terracotta: 33,
  limestone: 34,
  oak: 35,
  shutter: 36,
  arch: 37,
  fruit: 38,
  spice: 39,
});

// Only the inset artwork is flat. The supporting frame, sill and canopy
// belong to the host building and cast shadows at an oblique angle.
export function inset(b, x, y, z, w, h, cell, light = 1.15, tint = 0xffffff) {
  const a = x - w / 2,
    d = x + w / 2;
  b.face(
    [
      [a, y, z],
      [a, y + h, z],
      [d, y + h, z],
      [d, y, z],
    ],
    tint,
    light,
    0.88,
    cell,
  );
}

// Repeated painted beams and stepped brackets under the projecting eaves.
export function arcadeBeam(b, x, y, z, w, n, timber) {
  const bay = w / n;
  for (let i = 0; i <= n; i++) {
    const u = x - w / 2 + i * bay;
    if (i < n) inset(b, u + bay / 2, y - 0.22, z + 0.081, bay - 0.05, 0.2, craft.peony, 1.72);
    b.block(u, y - 0.36, z + 0.14, 0.16, 0.18, 0.34, timber);
    b.block(u, y - 0.205, z + 0.2, 0.32, 0.1, 0.42, 0x28605b, 1.21);
    b.block(u, y - 0.105, z + 0.265, 0.46, 0.094, 0.45, 0xc48339);
  }
}
