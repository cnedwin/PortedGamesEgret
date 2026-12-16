import '../vendor/node-register.mjs';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { Scene3D } = await import('@egret/engine/world3d');
const { createTroops } = await import('../src/view3d/troops.mjs');
const { portrait } = await import('../src/view3d/figure-portrait.mjs');

test('only heads inside an inspection enter the study batches, and each face replaces exactly one field head', () => {
  for (const quality of ['low', 'high']) {
    const scene = new Scene3D(),
      troops = createTroops(scene, { quality, capacity: 96 });
    const draw = (subject, phase) => {
      troops.begin(subject);
      for (const [x, seed, chief] of [
        [0, 0, 'guanyu'],
        [1, 0],
        [-1, 0.45],
        [2, 1.75],
        [5, 0]
      ]) {
        troops.add('spear', x, 0, 0, 0, [0.1, 0.5, 0.4], 0.12, 1.7, phase, 1, chief, 0, 0.1, seed);
      }
      troops.end();
      const heads = scene.children.filter((m) => m.visible && /^troops-(helm|topknot|guanyu)-/.test(m.name));
      assert.equal(
        heads.reduce((sum, m) => sum + m.count, 0),
        5
      );
      return heads.filter((m) => m.name.includes('-study'));
    };
    assert.equal(draw(undefined, 0).length, 0);
    assert(!scene.children.some((m) => m.name.includes('-study')));
    const close = draw({ x: 5, z: 0, portrait: { x: 0, z: 0 } }, 0);
    assert.equal(close.length, 4);
    assert(close.some((m) => m.name.includes('guanyu')));
    const count = scene.children.length;
    assert.equal(draw(undefined, 0.7).length, 0);
    assert(close.every((m) => !m.visible && !m.count));
    const again = draw({ x: 0, z: 0 }, 1.3);
    assert.equal(again.length, close.length);
    assert(again.every((m, i) => m === close[i] && m.count === 1));
    assert.equal(scene.children.length, count);
  }
});

test('all close portraits retain finite indexed geometry and use a smaller mobile mesh', () => {
  for (const style of ['guanyu', 'huangzhong', 'commander', 'helm', 'topknot']) {
    const guard = style === 'helm' || style === 'topknot';
    for (const variant of guard ? [1, 2, 3] : [1]) {
      const sizes = [false, true].map((detail) => {
        const { plain, coat } = portrait(style, detail, variant);
        assert.equal(coat, null);
        const vertices = plain.getAttribute('position').count;
        for (const name of ['position', 'normal', 'color', 'uv']) {
          const attr = plain.getAttribute(name);
          assert.equal(attr.count, vertices);
          assert(attr.data.every(Number.isFinite), style + ' ' + name);
        }
        assert(plain.index.data.every((i) => i < vertices));
        return plain.drawCount / 3;
      });
      assert(sizes[0] < sizes[1] && sizes[1] <= (guard ? 3000 : 15000), style + ' ' + sizes);
    }
  }
});

test('a glance turns at the collar while walking and on horseback', () => {
  const scene = new Scene3D(),
    troops = createTroops(scene, { capacity: 96 });
  for (const kind of ['spear', 'horse']) {
    const place = (gaze) => {
      troops.begin({ x: 0, z: 0 });
      troops.add(kind, 0, 0, 0, 1.12, [0.1, 0.5, 0.4], 0.42, 1.7, 1.4, 1, null, 0, gaze, 0);
      troops.end();
      const m = scene.getObjectByName('troops-helm-study1-plain').instanceMatrices;
      return { yaw: m[0], collar: [0, 1, 2].map((i) => m[12 + i] + 0.505 * m[4 + i] + 0.012 * m[8 + i]) };
    };
    const left = place(-0.26),
      right = place(0.26);
    assert.notEqual(left.yaw, right.yaw);
    assert(
      left.collar.every((v, i) => Math.abs(v - right.collar[i]) < 1e-6),
      kind
    );
  }
});

test('a packed company falls back to its field batch without losing heads', () => {
  const scene = new Scene3D(),
    troops = createTroops(scene, { capacity: 96 });
  troops.begin({ x: 0, z: 0 });
  for (let j = 0; j < 72; j++) troops.add('spear', (j % 9) * 0.2, 0, Math.floor(j / 9) * 0.2, 0, [0.1, 0.5, 0.4]);
  troops.end();
  const heads = scene.children.filter((m) => m.visible && m.name.startsWith('troops-helm-'));
  assert.equal(
    heads.reduce((n, m) => n + m.count, 0),
    72
  );
  assert(heads.every((m) => m.count <= m.capacity));
});
