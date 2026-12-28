import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createShore, groundHeight, stepShore } from '../src/sim/shore.mjs';
import { culture } from '../src/sim/cultures.mjs';

const ports = Array.from({ length: 24 }, (_, i) => i + 4);

function walkTo(s) {
  for (let n = 0; n < 360 && !s.near; n++) {
    const x = s.target.x - s.player.x,
      z = s.target.z - s.player.z;
    stepShore(s, { x, z });
    assert.ok(Math.hypot(s.player.x / 9.4, s.player.z / 10.55) <= 1.000001);
    assert.ok(groundHeight(s, s.player.x, s.player.z) > 0);
  }
  assert.ok(s.near, 'unreachable stop ' + s.stage + ' at ' + s.port);
}

test('24 distinct landing trails are walkable with every companion and tide offset', () => {
  const paths = new Set();
  for (const port of ports) {
    const path = createShore(port);
    paths.add(JSON.stringify(path.sites));
    path.sites.forEach(({ x, z }, i) => {
      const y = groundHeight(path, x, z);
      assert.ok(i === 2 ? y < 0.15 : y > 0.51);
    });
    for (let day = 0; day < 8; day++)
      for (let crew = 0; crew < 8; crew++) {
        const s = createShore(port, crew, day, crew);
        for (let n = 0; n < 3; n++) {
          assert.equal(s.stage, n);
          walkTo(s);
          stepShore(s, { interact: true });
        }
        if (!s.done) assert.ok(s.hooked);
        for (let i = 0; i < 245 && !s.done; i++) stepShore(s, {});
        assert.equal(s.stage, 3);
        assert.ok(s.done);
      }
  }
  assert.equal(paths.size, ports.length);
});

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { Scene3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { createShoreView } = await import('../src/view/shore.mjs');
const { paintShore } = await import('../src/shore-ui.mjs');
const { harbours } = await import('../src/view/world-harbours.mjs');

test('ashore clues follow the current language and retain return controls, even with a hook set', () => {
  for (const port of ports) {
    const shore = createShore(port);
    for (let stage = 0; stage < 3; stage++) {
      if (stage === 2) {
        walkTo(shore);
        for (let i = 0; i < 245 && shore.low; i++) stepShore(shore, {});
        assert.ok(!shore.low);
        stepShore(shore, { interact: true });
        assert.ok(shore.hooked);
      }
      for (const lang of ['zh', 'en']) {
        const local = culture(port, lang);
        const compact = lang === 'en';
        const text = [],
          buttons = new Map();
        let left = false;
        const app = {
          shore,
          c: { lang },
          leaveShore() {
            left = true;
          },
        };
        const ui = { text: (s) => text.push(s), button: (id, ...args) => buttons.set(id, args), block() {} };
        paintShore(ui, app, { width: compact ? 320 : 860, height: compact ? 650 : 390 });
        assert.ok(text[0].includes(local.wonder));
        if (stage < 2) assert.ok(text[1].includes(stage ? local.label2 : local.label1));
        assert.ok(!text.some((t) => /undefined|NaN/.test(t)));
        assert.ok(buttons.has('interact'));
        buttons.get('shoreReturn')[5]();
        assert.ok(left);
      }
      if (stage < 2) {
        walkTo(shore);
        stepShore(shore, { interact: true });
      }
    }
  }
});

test('every foreign shore has its own landmark and finite batched geometry, reused while surveying', () => {
  for (const port of ports) {
    const s = createShore(port, 0, 0, port % 8);
    const scene = new Scene3D();
    const camera = scene.addChild(createPerspectiveCamera3D({ fov: 43, aspect: port % 2 ? 0.6 : 1.8 }));
    const view = createShoreView(scene, s);
    try {
      const meshes = new Map();
      scene.traverse((node) => {
        if (!node.geometry) return;
        meshes.set(node, node.geometry);
        for (const key of ['position', 'normal', 'color', 'uv']) {
          const a = node.geometry.getAttribute(key);
          if (a) assert.ok(a.data.every(Number.isFinite), port + ' ' + key);
        }
      });
      assert.ok([...meshes.keys()].some((node) => node.name === harbours[port - 4][0]));
      // The founding ports currently use 20–22 meshes and up to 52,690
      // vertices. Reserve modest headroom for artist adjustments.
      const vertices = [...new Set(meshes.values())].reduce(
        (count, g) => count + g.getAttribute('position').data.length / 3,
        0,
      );
      assert.ok(meshes.size <= 24, port + ' meshes ' + meshes.size);
      assert.ok(vertices < 55000, port + ' vertices ' + vertices);
      for (let n = 0; n < 3; n++) {
        walkTo(s);
        view.update(s, camera);
        stepShore(s, { interact: true });
        view.update(s, camera);
      }
      let count = 0;
      scene.traverse((node) => {
        if (!node.geometry) return;
        count++;
        assert.equal(node.geometry, meshes.get(node));
      });
      assert.equal(count, meshes.size);
    } finally {
      view.dispose();
    }
  }
});
