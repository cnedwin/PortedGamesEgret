// Damage is measured from the supporting yard (from the stay on a jib).
// Every face has one failure load. The same breaches widen on repeated hits,
// even after a change of tack, and partial mending follows the cuts back.
function failure(x, y, seed) {
  const { sin, cos, abs, hypot } = Math;
  const u = seed % 2 ? 1 - x : x;
  const v = y + 0.032 * sin(24 * x + seed) + 0.018 * sin(61 * x + 17 * y);
  const hole = hypot((u - 0.31 + 0.07 * cos(seed) + 0.19 * (v - 0.45)) * 3.6, (v - 0.46 + 0.08 * sin(seed)) * 3.9);
  const split = hypot((u - 0.69 + 0.04 * sin(seed) - 0.21 * (v - 0.55)) * 4.6, (v - 0.54 - 0.12 * cos(seed)) * 3.8);
  const notch = (1 - u) * 3.4 + abs(v - 0.56 + 0.13 * sin(seed)) * 2.3;
  const hem = 1.22 - 0.8 * y + 0.15 * sin(18 * x + seed) + 0.07 * sin(43 * x - seed);
  const wear = Math.min(hole - 0.29, split - 0.04, notch + 0.078, hem);
  // Open the first puncture promptly, then slow growth as the tears meet.
  const threshold = 100 * wear - 8 * sin(2 * Math.PI * wear) + 4 * sin(71 * x + 87 * y + seed);
  return Math.max(1, Math.min(101, Math.round(threshold)));
}

// Walk from the spar to the free edge, retaining only cloth that can hang
// from the previous row, directly or by either neighbour. Both sheet makers
// emit pairs of triangles in grid order, even across a duplicated dye seam.
function planPanel(faces, uv, torn, start, { nx, ny, jib }, seed) {
  const width = jib ? ny : nx,
    height = jib ? nx : ny;
  const support = new Uint8Array(width).fill(101); // 101 keeps the head attached at zero HP.
  const row = new Uint32Array(2 * width);
  const upper = new Uint8Array(2 * width);
  const held = new Uint8Array(2 * width);
  for (let y = 0; y < height; y++) {
    for (let k = 0; k < row.length; k++) {
      const x = k >> 1;
      const pair = start + 2 * (jib ? x * nx + y : y * nx + x);
      // On reflected motifs the first triangle touches the lower edge.
      const mirrored = uv[2 * faces[3 * pair + 1] + 1] > uv[2 * faces[3 * pair] + 1];
      const right = k % 2;
      const face = pair + (jib && mirrored ? 1 - right : right);
      row[k] = face;
      upper[k] = right === Number(mirrored) ? 1 : 0;
      torn[face] = y === 0 ? 101 : failure((x + (right + 1) / 3) / width, (y + (2 - upper[k]) / 3) / height, seed);
      const above = upper[k] ? support[x] : 0;
      held[k] = Math.min(torn[face], Math.max(above, k ? held[k - 1] : 0));
    }
    // A strip can also hang from cloth to its right. Only the lower
    // triangle of each pair carries support across to the next row.
    let right = 0;
    for (let k = row.length - 1; k >= 0; k--) {
      const face = row[k];
      right = Math.max(held[k], Math.min(right, torn[face]));
      torn[face] = right;
      if (!upper[k]) support[k >> 1] = right;
    }
  }
  return start + 2 * nx * ny;
}

export function clothDamage(geometry, panels) {
  const { index } = geometry,
    color = geometry.getAttribute('color');
  const faces = index.data.slice(),
    dyes = color.data.slice();
  const torn = new Uint8Array(faces.length / 3);
  const frayed = new Uint8Array(color.count).fill(101);
  const uv = geometry.getAttribute('uv').data;
  let start = 0;
  for (const [id, panel] of panels.entries()) start = planPanel(faces, uv, torn, start, panel, id + 1);
  for (let i = 0; i < faces.length; i++) {
    const vertex = faces[i];
    frayed[vertex] = Math.min(frayed[vertex], torn[Math.floor(i / 3)]);
  }
  let last = 0;
  return (hp) => {
    const wear = hp === 1 ? 0 : Math.max(1, Math.round((1 - hp) * 100));
    if (wear === last) return;
    last = wear;
    // Zero-area faces leave true holes in both the colour and shadow passes.
    // Never replace a mesh, a shared material or a GPU buffer to make a cut.
    index.data.set(faces);
    color.data.set(dyes);
    if (wear) {
      for (let f = 0, i = 0; f < torn.length; f++, i += 3) {
        if (torn[f] <= wear) index.data[i + 1] = index.data[i + 2] = faces[i];
      }
      for (let v = 0, i = 0; v < frayed.length; v++, i += 3) {
        if (frayed[v] > wear) continue;
        color.data[i] *= 0.29;
        color.data[i + 1] *= 0.15;
        color.data[i + 2] *= 0.08;
      }
    }
    index.touch();
    color.touch();
  };
}
