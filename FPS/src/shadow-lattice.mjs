// Same deterministic reduction on the render thread and in the room worker.
// Keep only the representative source vertex from each cluster for reflections.
export function shadowLattice({ positions, bounds, sourceIndex, drawCount, cells }) {
  const gridSize = (cells + 1) ** 3;
  const count = positions.length / 3;
  const span = Math.max(bounds[3] - bounds[0], bounds[4] - bounds[1], bounds[5] - bounds[2]);
  const cell = span / cells;
  if (!(cell > 0)) return null;
  // At most 33³ cells, so even one-based group indices fit into 16 bits.
  // Preserve the original double-precision sums, in first-occurrence order.
  const groups = new Uint16Array(gridSize), vertex = new Uint16Array(count);
  const clusters = [];
  for (let i = 0; i < count; i++) {
    const offset = i * 3, x = positions[offset], y = positions[offset + 1], z = positions[offset + 2];
    const gx = Math.min(cells, Math.floor((x - bounds[0]) / cell));
    const gy = Math.min(cells, Math.floor((y - bounds[1]) / cell));
    const gz = Math.min(cells, Math.floor((z - bounds[2]) / cell));
    const key = gx + (cells + 1) * (gy + (cells + 1) * gz);
    if (!groups[key]) groups[key] = clusters.push([0, 0, 0, 0, 0, i]);
    const index = groups[key] - 1;
    const cluster = clusters[index];
    cluster[0] += x; cluster[1] += y; cluster[2] += z; cluster[3]++;
    // Keep the source's six outer planes so broad contact/silhouette extents
    // cannot shrink just because a bevel shares a vertex cluster.
    for (let axis = 0; axis < 3; axis++) {
      if (positions[offset + axis] === bounds[axis]) cluster[4] |= 1 << axis;
      if (positions[offset + axis] === bounds[axis + 3]) cluster[4] |= 1 << (axis + 3);
    }
    vertex[i] = index;
  }
  const compact = new Float32Array(clusters.length * 3);
  for (let i = 0; i < clusters.length; i++) {
    const cluster = clusters[i];
    for (let axis = 0; axis < 3; axis++) {
      compact[i * 3 + axis] = cluster[4] & (1 << axis) ? bounds[axis]
        : cluster[4] & (1 << (axis + 3)) ? bounds[axis + 3] : cluster[axis] / cluster[3];
    }
  }
  const faces = [], seen = new Set();
  const threshold = span ** 4 * 1e-20;
  for (let i = 0; i < drawCount; i += 3) {
    const a = vertex[sourceIndex ? sourceIndex[i] : i];
    const b = vertex[sourceIndex ? sourceIndex[i + 1] : i + 1];
    const c = vertex[sourceIndex ? sourceIndex[i + 2] : i + 2];
    if (a === b || b === c || c === a) continue;
    const abx = compact[b * 3] - compact[a * 3], aby = compact[b * 3 + 1] - compact[a * 3 + 1], abz = compact[b * 3 + 2] - compact[a * 3 + 2];
    const acx = compact[c * 3] - compact[a * 3], acy = compact[c * 3 + 1] - compact[a * 3 + 1], acz = compact[c * 3 + 2] - compact[a * 3 + 2];
    const nx = aby * acz - abz * acy, ny = abz * acx - abx * acz, nz = abx * acy - aby * acx;
    if (nx * nx + ny * ny + nz * nz <= threshold) continue;
    // Each group index fits one 16-bit code unit. Preserve the first winding.
    const lo = Math.min(a, b, c), hi = Math.max(a, b, c);
    const key = String.fromCharCode(lo, a + b + c - lo - hi, hi);
    if (seen.has(key)) continue;
    seen.add(key);
    faces.push(a, b, c);
  }
  // Very small/open source parts remain valid depth casters too.
  if (!faces.length || faces.length >= drawCount) return null;
  return { compact, faces: Uint16Array.from(faces), representatives: Uint32Array.from(clusters, c => c[5]) };
}
