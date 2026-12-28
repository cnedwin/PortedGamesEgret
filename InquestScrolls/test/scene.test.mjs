import { readFile } from 'node:fs/promises';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { CASES } from '../src/sim/cases/index.mjs';
import { SCENES } from '../src/view/scenes.mjs';

const { Sprite } = await import('@egret/engine');
const { buildScene } = await import('../src/view/scene.mjs');
const art = JSON.parse(await readFile(new URL('../assets/art/index.json', import.meta.url), 'utf8'));
test('opening a painting prepares only scene leases and retains on-demand drawing after a refusal', async () => {
  const { createPictures } = await import('../src/view/pictures.mjs');
  const leases = [{}, {}, {}];
  const page = { assets: { register() {} }, createAssetGroup() { return { state: 'ready', ready: Promise.resolve(leases) }; } };
  for (const answer of ['ready', 'no space', 'unsupported']) {
    const uploads = [];
    const pictures = createPictures({ engine: page, browser: {
      async prepareTextures(batch) {
        uploads.push(...batch);
        if (answer === 'unsupported') throw new Error('unavailable');
        return answer === 'ready';
      }
    } });
    const urls = ['bg-c1-low', 'card', 'witness'];
    assert.equal(await pictures.group(urls, {}, new Set(['bg-c1-low', 'witness'])), true);
    assert.equal(uploads.length, 2);
    assert.equal(uploads[0], leases[0]);
    assert.equal(uploads[1], leases[2]);
  }
});

const wide = { x: 0, y: 0, w: 1280, h: 720 };
const tall = { x: 0, y: 0, w: 720, h: 1164 };

// Real display objects with the measured picture rectangles but no browser image decode.
async function make(c, area, options = {}) {
  return buildScene(new Sprite(), c, SCENES[c.id], {
    area,
    game: { reducedMotion: true, time: 0 },
    pictures: { image: () => new Sprite() },
    art: id => id,
    artInfo: id => art[id],
    progress: () => 0,
    seen: () => false,
    wordsLeft: () => 0,
    ...options
  });
}

test('every seal in all six paintings can be refocused from a distant zoom and opened at its own centre', async () => {
  for (const area of [wide, tall]) for (const c of CASES) {
    const scene = await make(c, area);
    for (const { id, pin } of scene.spots) {
      scene.zoomBy(3);
      scene.pan(4000, 4000);
      scene.focusSpot(id);
      // Reduced motion moves directly, without waiting for an animation.
      const [x, y] = scene.toStage(pin.x, pin.y);
      assert.ok(x >= 20 && y >= 84 && x <= area.w - 20 && y <= area.h - 20, c.id + '/' + id);
      scene.update(1 / 60);
      assert.equal(scene.tapEdge(x, y), false);
      assert.equal(scene.spotAt(...scene.toScene(x, y)).id, id);
    }
  }
});

test('a wide hint opens on a real clue in portrait, and an edge tap moves to the other', async () => {
  const scene = await make(CASES[0], tall, { seen: () => true });
  const [a, b] = ['xiaoqi', 'fenglu'].map((id) => scene.spots.find((s) => s.id === id));
  const visible = ({ pin }) => {
    const [x] = scene.toStage(pin.x, pin.y);
    return x > 0 && x < tall.w;
  };
  const tapRight = () => scene.tapEdge(tall.w - 10, 64 + (tall.h - 64) * 0.36);
  assert.equal(tapRight(), false, 'no waiting evidence');
  scene.showSpots([a.id, b.id]);
  scene.update(1 / 60);
  assert.ok(visible(a) && !visible(b));
  assert.ok(tapRight());
  assert.ok(visible(b));
});

test('opening and collecting are separate states, and stationary frames do not reparse testimony', async () => {
  let revision = 0, reads = 0;
  const scene = await make(CASES[0], tall, {
    seen: id => id === 'sunda' && revision > 0,
    linked: id=>id==='sunda' && revision===3,
    wordsLeft: () => { reads++; return revision === 1 ? 1 : 0; },
    progress: () => revision
  });
  const item = scene.spots.find((s) => s.id === 'sunda');
  assert.ok(item.unseen && item.pin.visible);
  revision++;
  for (let i = 0; i < 60; i++) scene.update(1 / 60);
  assert.ok(!item.unseen && item.pin.visible);
  assert.equal(reads, 1);
  revision++;
  scene.update(1 / 60);
  assert.equal(item.waiting,false);
  assert.ok(item.pin.visible && !item.linked,'collected evidence keeps its hollow pin');
  revision++;
  scene.update(1/60);
  assert.ok(item.linked && item.pin.visible,'compared evidence keeps a stamp');
  assert.equal(scene.spotAt(item.pin.x, item.pin.y).id, item.id, 'a complete card is still readable');
});

test('zoom follows the mouse and direct investigation cancels a hint glide', async () => {
  const scene = await make(CASES[1], wide, { game: { reducedMotion: false, time: 0 } });
  scene.showSpots(['weiheng']);
  scene.update(1 / 60);
  const before = scene.toScene(680, 380);
  scene.zoomBy(1.8, 680, 380);
  const after = scene.toScene(680, 380);
  assert.ok(Math.hypot(before[0] - after[0], before[1] - after[1]) < 0.001);
  const zoomed = { ...scene.cam };
  scene.update(1 / 30);
  assert.deepEqual(scene.cam, zoomed);
  scene.showSpots(['body']);
  scene.pan(-55, -40);
  const panned = { ...scene.cam };
  scene.update(1 / 30);
  assert.deepEqual(scene.cam, panned);
});

test('touch edge tabs never intercept visible seals when panning at different zooms', async () => {
  for (const area of [wide, tall]) for (const c of CASES) {
    const scene = await make(c, area, { game: { device: 'touch', reducedMotion: true, time: 0 } });
    for (const multiplier of [1, 1.7, 2]) {
      scene.zoomBy(multiplier);
      scene.pan(5000, 3000);
      for (let i = 0; i < 75; i++) {
        scene.pan(-100, -20);
        scene.update(1 / 60);
        for (const { pin, id } of scene.spots) {
          const [x, y] = scene.toStage(pin.x, pin.y);
          if (x > 0 && x < area.w && y > 64 && y < area.h) assert.equal(scene.tapEdge(x, y), false, id);
        }
      }
    }
  }
});

test('a taller touch toolbar does not cover the loft beam in the final case', async () => {
  const topH = 108;
  const scene = await make(CASES[5], wide, { topH });
  const { pin } = scene.spots.find((s) => s.id === 'beam');
  const [x, y] = scene.toStage(pin.x, pin.y);
  assert.ok(y >= topH + 20);
  assert.equal(scene.spotAt(...scene.toScene(x, y)).id, 'beam');
});

test('case pictures retain their lease while moved, then release on card or scope disposal', async t => {
  const { createEngine, createAssetType, createAssetRef, createTexture, createImageData2D, isTexture } = await import('@egret/engine');
  const { createPictures } = await import('../src/view/pictures.mjs');
  const engine = await createEngine({ host: { surface: {}, start(){}, stop(){}, async close(){}, setTimeout(){ return () => {}; } } });
  t.after(() => engine.dispose());
  const image = createAssetType('picture-fixture', isTexture);
  engine.assets.register(image, {
    load: async () => createTexture(createImageData2D({ width: 1, height: 1, pixels: new Uint8Array(4) })),
    dispose: texture => texture.dispose()
  });
  for (const step of ['card', 'scope', 'late']) {
    const lease = await engine.assets.acquire(createAssetRef(image, step));
    const scope = engine.createScope(), layer = new Sprite();
    const pictures = createPictures({ scope, engine: { assets: { register(){}, acquire: async () => lease } } });
    const loading = pictures.image(step, { layer });
    if (step === 'late') scope.dispose();
    const holder = await loading;
    if (step === 'late') assert.equal(holder.numChildren, 0);
    else {
      layer.removeChild(holder);
      layer.addChild(holder);
      assert.ok(lease.value);
      if (step === 'card') layer.dispose();
      else scope.dispose();
    }
    assert.throws(() => lease.value, { code: 'ASSET_LEASE_RELEASED' });
    scope.dispose();
    layer.dispose();
  }
});
