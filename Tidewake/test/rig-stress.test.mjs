import assert from 'node:assert/strict';
import test from 'node:test';
import { createRigStress } from '../src/view/rig-stress.mjs';
import { hulls } from '../src/sim/career.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { disposeSubtree3D } = await import('@egret/engine/world3d');
const { createShip, loft, mould } = await import('../src/view/ship.mjs');
const data = (mesh, key = 'position') => mesh.geometry.getAttribute(key).data;
const retire = (node) => disposeSubtree3D(node, { keep: node.children.map(m => m.material) });

test('only the main topmast folds above the lookout and the flag stays attached through repairs', () => {
  for (const kind of hulls) {
    const { node, update } = createShip(kind);
    const p = mould(kind);
    const [body, , flag] = node.children;
    const opts = { mods: ['lookout'], sailAngle: 0.3, windAngle: 1 };
    const systems = { rig: 0.5 };
    update(0, { ...opts, systems });
    const mild = data(body).slice();
    const count = node.children.length;
    try {
      const span = () => Math.hypot(flag.position[0], flag.position[1] - p.H) / (p.M - p.H);
      assert.ok(Math.abs(span() - 1) < 1e-5);
      systems.rig = 1;
      update(0, { ...opts, systems });
      assert.ok(span() < 0.92 && flag.position[0] > p.M * 0.29, kind);
      const [x, y, z] = flag.position;
      const xyz = data(body);
      let gap = Infinity;
      for (let i = 0; i < xyz.length; i += 3) {
        gap = Math.min(gap, Math.hypot(xyz[i] - x, xyz[i + 1] - y, xyz[i + 2] - z));
      }
      assert.ok(gap < 0.1, kind + ' masthead');
      update(0, { ...opts, systems, windAngle: -1 });
      assert.equal(flag.position[0], x, 'a tack cannot flip the spar');
      systems.rig = 0.5;
      update(0, { ...opts, systems });
      assert.deepEqual(data(body), mild);
      assert.equal(node.children.length, count);
    } finally {
      retire(node);
    }
  }
});

test('the windward backstay parts in two, its rail end stays fast, and the lee stay remains taut', () => {
  const rope = loft();
  const p = { H: 1, joint: 6, mainZ: 0, ports: [], stays: [] };
  for (const side of [-1, 1]) {
    const point = t => [side * t, 8 - 6.5 * t, 1.6 * t];
    p.stays.push({ side, foot: point(1), start: rope.positions.length });
    for (let i = 0; i < 4; i++) rope.line(point(i / 4), point((i + 1) / 4), 0.02);
  }
  const geometry = rope.build();
  const stress = createRigStress(geometry, p, 0);
  const xyz = geometry.getAttribute('position').data, home = xyz.slice();
  const center = i => [0, 1, 2].map(k => (xyz[i + k] + xyz[i + k + 6] + xyz[i + k + 12]) / 3);
  const gap = (a, b) => Math.hypot(...a.map((x, i) => x - b[i]));
  try {
    for (const wind of [-1, 1]) {
      stress({ rig: 1 }, wind);
      for (const { side, start, foot } of p.stays) {
        const split = gap(center(start + 21), center(start + 36));
        assert.ok(side === -wind ? split > 2 : split < 1e-5, 'gap at the broken ends');
        assert.ok(gap(center(start + 57), foot) < 1e-5, 'still tied at the rail');
      }
      stress(undefined, wind);
      assert.deepEqual(xyz, home);
    }
  } finally {
    geometry.dispose();
  }
});

test('damaged gunports and heavy deck guns show exposed metal on just one side and recover in place', () => {
  const { node, update } = createShip('spanish');
  const mods = ['heavy'];
  update(0, { mods });
  const heavy = node.children.find(m => m.name === 'Refit | heavy');
  const count = node.children.length;
  try {
    assert.ok(heavy.geometry.vertexCount <= 600);
    for (const mesh of [node.children[0], heavy]) {
      const positions = data(mesh), colors = data(mesh, 'color'), normals = data(mesh, 'normal');
      const home = positions.slice(), paint = colors.slice(), directions = normals.slice();
      for (const side of [-1, 1]) {
        const systems = side < 0 ? { left: 1 } : { right: 1 };
        update(0, { mods, systems });
        let chips = 0, dropped = 0;
        for (let i = 0; i < positions.length; i += 3) {
          if (home[i] * side < 0) {
            assert.equal(positions[i + 1], home[i + 1]);
            assert.equal(colors[i], paint[i]);
          }
          if (colors[i] > paint[i] + 0.1) chips++;
          if (positions[i + 1] < home[i + 1] - 0.12) dropped++;
        }
        assert.ok(chips > 3 && dropped > 8, mesh.name);
        update(0, { mods });
        assert.equal(data(mesh), positions);
        assert.deepEqual(positions, home);
        assert.deepEqual(colors, paint);
        assert.deepEqual(normals, directions);
        assert.equal(node.children.length, count);
      }
    }
  } finally {
    retire(node);
  }
});
