import assert from 'node:assert/strict';
import { test } from 'node:test';
import { hulls } from '../src/sim/career.mjs';
import { yardTypes } from '../src/sim/overseas.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { disposeSubtree3D } = await import('@egret/engine/world3d');
const { createShip } = await import('../src/view/ship.mjs');

const retire = (node) => disposeSubtree3D(node, { keep: node.children.map((m) => m.material) });
const canvas = (node) => node.children.find((mesh) => mesh.name === 'Running canvas');
function holes(index) {
  let count = 0;
  for (let i = 0; i < index.length; i += 3) if (index[i] === index[i + 1]) count++;
  return count;
}

test('hits tear every cut progressively, including dyed refits and raiders, then repairs restore the fabric', () => {
  for (const [kind, id] of [...hulls.map((h) => [h, -1]), ...yardTypes.map((i, id) => [hulls[i], id])]) {
    const { node, update } = createShip(kind, id % 2 === 1, id);
    const mesh = canvas(node);
    const { geometry, material } = mesh;
    const color = geometry.getAttribute('color');
    const index = geometry.index;
    const faces = index.data.slice(),
      dyes = color.data.slice();
    const size = node.children.length;
    try {
      let previous = 0;
      for (const sailHp of [0.999, 0.94, 0.87, 0.73, 0.61, 0.48, 0.22, 0.08, 0]) {
        update(1, { sailHp, sailAngle: -0.5, rudder: 0.7 });
        const lost = holes(index.data);
        assert.ok(lost > previous, kind + ' ' + id + ' ' + sailHp);
        assert.ok(lost < faces.length / 3);
        if (sailHp === 0) assert.ok(lost > (faces.length / 3) * 0.6);
        assert.ok(color.data.some((v, i) => v < dyes[i] / 2));
        assert.equal(mesh.geometry, geometry);
        assert.equal(geometry.index, index);
        assert.equal(mesh.material, material);
        assert.equal(node.children.length, size);
        previous = lost;
      }
      update(0);
      assert.deepEqual(index.data, faces);
      assert.deepEqual(color.data, dyes);
    } finally {
      retire(node);
    }
  }
});

test('jib, topsail and gaff keep their cuts while reefing or changing tack', () => {
  const { node, update } = createShip('sloop');
  const { geometry } = canvas(node);
  const { index } = geometry,
    color = geometry.getAttribute('color');
  const position = geometry.getAttribute('position');
  const home = position.data.slice();
  try {
    update(1, { sailHp: 0.94 });
    const first = index.data.slice();
    // Bowsprit jib (18 × 10), main gaff (36 × 18), upper jib (18 × 10).
    const jib = 18 * 10 * 6;
    for (const panel of [first.subarray(0, jib), first.subarray(jib, -jib), first.subarray(-jib)]) {
      assert.ok(holes(panel) > 0);
      assert.ok(holes(panel) < panel.length / 3 / 5);
    }
    update(2, { sailHp: 0.48 });
    const torn = index.data.slice(),
      char = color.data.slice();
    for (let i = 0; i < first.length; i += 3) {
      if (first[i] === first[i + 1]) assert.equal(torn[i], torn[i + 1]);
    }
    const versions = [index.version, color.version];
    update(3, { sailHp: 0.48, sailAngle: Math.PI / 3, sail: 0.35, mods: ['canvas'], sailId: 2 });
    assert.deepEqual([index.version, color.version], versions);
    assert.deepEqual(index.data, torn);
    assert.deepEqual(color.data, char);
    assert.notDeepEqual(position.data, home);
    update(4, { sailHp: 0 });
    update(5, { sailHp: 0.48 });
    assert.deepEqual(index.data, torn);
    assert.deepEqual(color.data, char);
    update(0);
    assert.deepEqual(position.data, home);
  } finally {
    retire(node);
  }
});

test('a chain hit opens every square sail without stripping the yards bare', () => {
  const { node, update } = createShip('brig', true);
  const { index } = canvas(node).geometry;
  try {
    update(1, { sailHp: 0.48 });
    const small = 18 * 10 * 6;
    let start = small; // Skip the jib.
    for (const size of [small, small, 36 * 18 * 6, small]) {
      const lost = holes(index.data.subarray(start, start + size)) / (size / 3);
      assert.ok(lost > 0.2 && lost < 0.7);
      start += size;
    }
    assert.equal(start, index.count);
  } finally {
    retire(node);
  }
});
