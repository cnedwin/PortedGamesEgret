import assert from 'node:assert/strict';
import { test } from 'node:test';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createStandardMaterial3D, disposeSubtree3D } = await import('@egret/engine/world3d');
const { buildCoasts, buildQuay } = await import('../src/view/sea-coasts.mjs');

function harbour(t, build, port) {
  const root = build(port, createStandardMaterial3D({}), createStandardMaterial3D({}));
  t.after(() => disposeSubtree3D(root));
  return root;
}

test('seabed triangles retain both diagonals beyond the 16-bit vertex boundary', (t) => {
  const g = harbour(t, buildCoasts, 2).geometry;
  // The last part of the sailing lane is a shared grid below the headlands.
  const width = 65,
    height = 95,
    first = g.vertexCount - width * height,
    indices = g.index.data;
  assert.ok(first > 0xffff);
  let j = indices.length - (width - 1) * (height - 1) * 6;
  const diagonals = new Set();
  for (let row = 1; row < height; row++) {
    for (let col = 1; col < width; col++, j += 6) {
      const d = first + row * width + col,
        c = d - 1,
        b = d - width,
        a = b - 1;
      const ad = indices[j + 2] === d;
      diagonals.add(ad);
      assert.deepEqual(Array.from(indices.subarray(j, j + 6)), ad ? [a, b, d, a, d, c] : [a, b, c, b, d, c]);
    }
  }
  assert.equal(diagonals.size, 2);
});

test('growing the canopy preserves every leaf quad without publishing unused capacity', (t) => {
  const g = harbour(t, buildQuay, 25).children[0].geometry;
  assert.ok(g.vertexCount > 8192);
  assert.equal(g.index.data.length, (g.vertexCount / 4) * 6);
  const uv = g.getAttribute('uv').data;
  for (let i = 0, j = 0; i < g.vertexCount; i += 4, j += 6) {
    assert.deepEqual(Array.from(g.index.data.subarray(j, j + 6)), [i, i + 1, i + 2, i, i + 2, i + 3]);
    assert.ok(uv[i * 2] < uv[(i + 2) * 2]);
  }
});
