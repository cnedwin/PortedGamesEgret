import assert from 'node:assert/strict';
import { test } from 'node:test';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { disposeSubtree3D } = await import('@egret/engine/world3d');
const { createShip } = await import('../src/view/ship.mjs');

test('the waterline and dry oak share one finish and stay within the original hull budgets', () => {
  const limits = {
    sloop: [12317, 12996], brig: [15028, 15838], fluyt: [15065, 15830], galleon: [16359, 17368],
    spanish: [18794, 20224], turtle: [14206, 14992], treasure: [17507, 18744],
  };
  let finish;
  for (const [kind, [vertices, triangles]] of Object.entries(limits)) {
    const { node } = createShip(kind);
    try {
      const { material, geometry } = node.children[0];
      finish ??= material;
      assert.equal(material, finish);
      assert.equal(node.children.length, kind === 'turtle' ? 5 : 4);
      assert.ok(geometry.vertexCount <= vertices && geometry.index.data.length <= triangles * 3, kind);
      const uv = geometry.getAttribute('uv').data;
      const xyz = geometry.getAttribute('position').data;
      let below = 0, above = 0;
      for (let i = 0; i < geometry.vertexCount; i++) {
        const row = uv[2 * i + 1] * 512;
        if (row >= 128 && row < 160) {
          if (xyz[3 * i + 1] < 0) below++;
          else above++;
        }
      }
      assert.ok(below > 0 && above > 0, kind + ' damp planking crosses the waterline');
    } finally {
      disposeSubtree3D(node, { keep: node.children.map(mesh => mesh.material) });
    }
  }
  const { width, height, data } = finish.metallicRoughnessMap.source;
  assert.equal(width, 512);
  assert.equal(height, 512);
  function roughness(row) {
    let sum = 0;
    for (let i = row * 32 * width; i < (row + 1) * 32 * width; i++) sum += data[4 * i + 1];
    return sum / (32 * width);
  }
  for (let i = 0; i < 4; i++) assert.ok(roughness(4) < roughness(i));
});
