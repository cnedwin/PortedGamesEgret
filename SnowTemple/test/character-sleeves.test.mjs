import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Mesh3D, loadGltf3D } = await import('@egret/engine/world3d');
const assets = new URL('../assets/characters/', import.meta.url);
const roles = JSON.parse(await readFile(new URL('index.json', assets)));

// Intersect actual indexed triangles in bind space. The body streams also
// contain the discarded original hands, which do not appear in a draw.
function section(geometry, wrist, depth) {
  const positions = geometry.getAttribute('position').data, indices = geometry.index.data;
  const local = new Float32Array(positions.length);
  for (let i = 0; i < positions.length; i += 3) {
    const x = positions[i] - wrist[12], y = positions[i + 1] - wrist[13];
    local[i] = x * wrist[0] + y * wrist[1];
    local[i + 1] = x * wrist[4] + y * wrist[5] - depth;
    local[i + 2] = positions[i + 2] - wrist[14];
  }
  const points = [];
  for (let i = 0; i < indices.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const a = indices[i + j] * 3, b = indices[i + (j + 1) % 3] * 3;
      if (local[a + 1] >= 0 || local[b + 1] < 0) continue;
      const t = local[a + 1] / (local[a + 1] - local[b + 1]);
      const x = local[a] + t * (local[b] - local[a]);
      if (Math.abs(x) < 0.15) points.push([x, local[a + 2] + t * (local[b + 2] - local[a + 2])]);
    }
  }
  assert.ok(points.length >= 6, 'insufficient sleeve or wrist cross section');
  return points;
}

for (const [role, tiers] of Object.entries(roles)) {
  test(role + ' sleeves cover both wrists at every detail level', async () => {
    for (const tier of tiers) {
      const name = role + '-' + tier;
      const model = await loadGltf3D(await readFile(new URL(name + '.glb', assets)), {
        decodeImage: async () => ({ width: 1, height: 1 })
      });
      try {
        const meshes = [];
        model.scene.updateWorldMatrices(true);
        model.scene.traverse(node => { if (node instanceof Mesh3D) meshes.push(node); });
        assert.equal(meshes.length, 2);
        const [body, hands] = meshes;
        assert.equal(hands.geometry.drawCount, 6652 * 3);
        for (const side of ['L', 'R']) {
          const wrist = body.skeleton.bones.find(bone => bone.name === 'palm' + side).matrixWorld;
          for (const depth of [0.020, 0.035, 0.055, 0.072]) {
            const cuff = section(body.geometry, wrist, depth);
            const arm = section(hands.geometry, wrist, depth);
            for (let i = 0; i < 64; i++) {
              const x = Math.cos(i * Math.PI / 32), z = Math.sin(i * Math.PI / 32);
              const extent = points => Math.max(...points.map(([a, b]) => x * a + z * b));
              const clearance = extent(cuff) - extent(arm);
              assert.ok(clearance > 0, name + ' ' + side + ' at ' + depth + ' m, clearance ' + clearance);
            }
          }
        }
      } finally {
        model.dispose();
      }
    }
  });
}
