// Broad phase only. Keep Egret's actual triangles, contact features, narrow phase and solver.
import { TriangleMeshShape3D, createMeshShape3D } from '@egret/engine/world3d';
import { ISLAND } from './island.mjs';

const N = ISLAND.cells, H = ISLAND.half, STRIDE = N + 1;
const TRIANGLES = N * N * 2;
const MAX_CELLS = 36;

// Only the island's one-metre grid has exactly this vertex layout and diagonal.
// A supplied mesh with a different topology still uses the engine's full query.
function matchesIsland(p, faces) {
  if (N !== 2 * H || TRIANGLES > 65535 || p?.length !== STRIDE * STRIDE * 3 || faces?.length !== TRIANGLES * 3)
    return false;
  let at = 0;
  for (let z = 0; z <= N; z++) {
    for (let x = 0; x <= N; x++) {
      const a = z * STRIDE + x;
      if (p[a * 3] !== x - H || p[a * 3 + 2] !== z - H) return false;
      if (z === N || x === N) continue;
      if (faces[at++] !== a || faces[at++] !== a + STRIDE || faces[at++] !== a + 1 ||
          faces[at++] !== a + 1 || faces[at++] !== a + STRIDE || faces[at++] !== a + STRIDE + 1) return false;
    }
  }
  return true;
}

class IslandCollisionMesh extends TriangleMeshShape3D {
  #ranks = new Uint16Array(TRIANGLES);
  #triangleIds = new Uint16Array(TRIANGLES);
  #bottom = new Float32Array(TRIANGLES);
  #top = new Float32Array(TRIANGLES);
  #scratch = new Uint16Array(MAX_CELLS * 2);

  constructor(positions, indices) {
    super(positions, indices);
    const p = this.positions, ids = this.indices, used = new Uint8Array(N * N);
    let rank = 0;
    // A single public query records the native visitor order, including triangles
    // on cell boundaries. This avoids depending on the engine's tree layout.
    super.query(...this.bounds, triangle => {
      const a = ids[triangle * 3] * 3, b = ids[triangle * 3 + 1] * 3, c = ids[triangle * 3 + 2] * 3;
      const x = Math.min(p[a], p[b], p[c]) + H, z = Math.min(p[a + 2], p[b + 2], p[c + 2]) + H;
      const cell = z * N + x, slot = 2 * cell + used[cell]++;
      this.#ranks[slot] = rank;
      this.#triangleIds[rank] = triangle;
      this.#bottom[rank] = Math.min(p[a + 1], p[b + 1], p[c + 1]);
      this.#top[rank] = Math.max(p[a + 1], p[b + 1], p[c + 1]);
      rank++;
    });
  }

  query(x0, y0, z0, x1, y1, z1, visit) {
    // Only specialize small, cubic queries like the candy spheres. Keep the
    // standard path for swept solids, unusual bounds and large area queries.
    const width = x1 - x0;
    if (!(width > 1e-9 && width < 5 && Math.abs(y1 - y0 - width) < 1e-9 && Math.abs(z1 - z0 - width) < 1e-9))
      return super.query(x0, y0, z0, x1, y1, z1, visit);

    // Closed bounds include both cells at an exact integer seam. Round before
    // the offset so a value next to a seam never rounds to the wrong cell.
    const left = Math.max(0, Math.ceil(x0) - 1 + H), right = Math.min(N - 1, Math.floor(x1) + H);
    const near = Math.max(0, Math.ceil(z0) - 1 + H), far = Math.min(N - 1, Math.floor(z1) + H);
    if (left > right || near > far) return;
    if ((right - left + 1) * (far - near + 1) > MAX_CELLS)
      return super.query(x0, y0, z0, x1, y1, z1, visit);

    const sorted = this.#scratch;
    let count = 0;
    for (let z = near; z <= far; z++) {
      const end = (z * N + right + 1) * 2;
      for (let k = (z * N + left) * 2; k < end; k++) {
        const rank = this.#ranks[k];
        if (this.#bottom[rank] > y1 || this.#top[rank] < y0) continue;
        let i = count++;
        while (i > 0 && sorted[i - 1] > rank) {
          sorted[i] = sorted[i - 1];
          i--;
        }
        sorted[i] = rank;
      }
    }
    for (let i = 0; i < count; i++) visit(this.#triangleIds[sorted[i]]);
  }
}

export function createIslandCollision(geometry) {
  const positions = geometry.getAttribute?.('position')?.data, indices = geometry.index?.data;
  if (geometry.topology !== 'triangles' || !matchesIsland(positions, indices)) return createMeshShape3D(geometry);
  return new IslandCollisionMesh(positions, indices);
}
