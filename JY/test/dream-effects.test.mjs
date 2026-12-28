import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createClassicBattle } from '../src/classic-battle.mjs';

const { createEngine, createImageData2D, copyImageData2DPixels, isImageData2D, isTexture, Sprite } = await import('@egret/engine');
const { Scene3D, RenderList3D, createOrthographicCamera3D } = await import('@egret/engine/world3d');
const { createBattleView } = await import('../web/battle-view.mjs');
const { createNativeBattleSprites } = await import('../web/jyx2/scene/native-battle-sprites.mjs');
const { createCombatArt, combatArtGroup, impactArtId } = await import('../web/jyx2/effects/combat-art.mjs');
const { createCombatCues } = await import('../web/jyx2/effects/dream-cues.mjs');
const { technique } = await import('../web/jyx2/effects/dream-techniques.mjs');
const ids = Array.from({ length: 92 }, (_, i) => i + 1);
const digest = data => createHash('sha256').update(data).digest('hex');

function encounter(id, attackArea = 0, distance = 0, hurtType = 0) {
  const role = { x: 4, y: 4, hp: 500, mp: 100, attack: 30, speed: 40, physicalPower: 100, headId: 0 };
  const magic = { id, attackArea, magicType: 1, effectId: 12, hurtType,
    selectDistance: [7], attackDistance: [distance], attack: [60], hurtMp: [24] };
  return { width: 14, height: 14, layers: { earth: new Array(196).fill(0), building: new Array(196).fill(0) },
    magics: { [id]: magic }, team: [{ ...role, id: 0, learnedMagics: [{ id, level: 0 }] }],
    enemy: [{ ...role, id: 2, x: 7, speed: 1 }] };
}

function presenter(spec) {
  const cues = createCombatCues(createCombatArt(Object.keys(spec.magics).map(Number)), spec.magics);
  return (state, reduced = false) => {
    const gestures = [], originals = [];
    const before = JSON.stringify(state);
    cues(state, reduced, cue => gestures.push(cue), (effect, i, alpha) => originals.push([effect, i, alpha]));
    assert.equal(JSON.stringify(state), before);
    return { gestures, originals };
  };
}

test('all 92 selectable techniques have paired atlas entries, guards and distinct silhouettes', () => {
  assert.equal(combatArtGroup, 'remastered-combat');
  const art = createCombatArt([...ids, 25, 25, -1, 93, 10001, undefined]);
  assert.equal(art.size, ids.length * 2);
  const pages = new Map(), shapes = new Set();
  for (const id of ids) {
    const trail = art.get(id), contact = art.get(impactArtId(id));
    assert.equal(impactArtId(id), 10000 + id);
    assert.equal(trail.image, contact.image);
    for (const entry of [trail, contact]) {
      const { image, region: r } = entry;
      assert.ok(isImageData2D(image));
      assert.deepEqual([entry.dx, entry.dy, entry.scale, r.width, r.height], [48, 23, 1, 96, 46]);
      if (!pages.has(image)) pages.set(image, copyImageData2DPixels(image));
      const bytes = pages.get(image);
      const alpha = new Uint8Array(r.width * r.height);
      for (let y = 0; y < r.height; y++) for (let x = 0; x < r.width; x++) {
        const a = bytes[4 * ((r.y + y) * image.width + r.x + x) + 3];
        if (!x || !y || x === r.width - 1 || y === r.height - 1) assert.equal(a, 0);
        alpha[y * r.width + x] = a;
      }
      assert.ok(alpha.filter(a => a > 40).length > 40, 'empty pose ' + id);
      if (entry === trail) shapes.add(digest(alpha));
    }
  }
  assert.equal(pages.size, 23);
  assert.ok(shapes.size >= 85, 'alpha coverage must vary independently of color');
  assert.ok(new Set(ids.map(id => technique(id).form)).size >= 18);
  const dense = createCombatArt([25], 2).get(25);
  assert.deepEqual([dense.region.width, dense.region.height, dense.scale], [192, 92, .5]);
  assert.equal(digest(copyImageData2DPixels(dense.image)),
    digest(copyImageData2DPixels(createCombatArt([25], 2).get(25).image)));
});

test('cast, release, hit, delayed echo and recovery follow the battle clock, even across a double strike', () => {
  const spec = encounter(25);
  spec.team[0].attackTwice = 1;
  const show = presenter(spec);
  const model = createClassicBattle(spec, { rng: () => .5 });
  const { state } = model;
  assert.equal(model.attackAt(7, 4), true);
  model.step(110);
  const gather = show(state);
  assert.deepEqual(gather.gestures.map(g => g.phase), ['gather']);
  assert.deepEqual(show(state, true).gestures, []);
  model.step(0);
  assert.deepEqual(show(state), gather);
  assert.equal(state.roles[1].hp, 500);
  model.step(90);
  const firstLoss = 500 - state.roles[1].hp;
  assert.ok(firstLoss > 0);
  assert.deepEqual(show(state).gestures.map(g => g.phase), ['trail', 'hit']);
  model.step(66);
  const active = show(state);
  assert.deepEqual(active.gestures.map(g => g.key), ['wake', 'sweep', 'impact0']);
  assert.deepEqual(show(state), active);
  const reduced = show(state, true);
  assert.equal(reduced.originals.length, 0);
  assert.deepEqual(reduced.gestures.map(g => g.key), ['sweep', 'impact0']);
  model.step(100);
  assert.deepEqual(show(state, true).gestures.map(({ alpha, ...rest }) => rest),
    reduced.gestures.map(({ alpha, ...rest }) => rest));
  assert.ok(show(state).gestures.find(g => g.key === 'sweep').alpha < active.gestures[1].alpha);
  model.step(210);
  assert.ok(show(state).gestures.some(g => g.phase === 'gather'));
  model.step(210);
  assert.equal(state.roles[1].hp, 500 - 2 * firstLoss);
  assert.equal(show(state).gestures.filter(g => g.phase === 'hit').length, 1);
  model.step(250);
  model.step(210);
  assert.deepEqual(show(state), { originals: [], gestures: [] });
});

test('large fields share a stroke, preserve each actual impact and leave empty cells unhit', () => {
  const spec = encounter(91, 3, 4);
  for (let i = 0; i < 6; i++) spec.enemy.push({ ...spec.enemy[0], id: 3 + i, x: 5 + i, y: 6 });
  const model = createClassicBattle(spec, { rng: () => .5 });
  assert.ok(model.attackAt(7, 4));
  model.step(210);
  const { state } = model;
  assert.equal(state.effects.length, 81);
  const show = presenter(spec);
  const { gestures, originals } = show(state);
  assert.equal(originals.length, 1);
  assert.equal(gestures.filter(g => g.phase === 'trail').length, 1);
  const contacts = gestures.filter(g => g.phase === 'hit');
  assert.deepEqual(contacts.map(g => [g.x, g.y]), spec.enemy.map(g => [g.x, g.y]));
  assert.ok(contacts.every(g => g.compact));
  assert.deepEqual([gestures[0].x, gestures[0].y], [7, 4]);
  const miss = createClassicBattle(encounter(1), { rng: () => .5 });
  assert.ok(miss.attackAt(3, 4));
  miss.step(200);
  assert.deepEqual(presenter(encounter(1))(miss.state).gestures.map(g => g.phase), ['trail']);
});

test('line and cross sweeps follow the projected axes and late frames do not snap to the next actor', () => {
  for (const [id, area] of [[30, 1], [51, 2]]) {
    const spec = encounter(id, area), show = presenter(spec);
    const model = createClassicBattle(spec, { rng: () => .5 });
    assert.ok(model.attackAt(area === 2 ? 4 : 7, 4));
    model.step(210);
    const cuts = show(model.state).gestures.filter(g => g.phase === 'trail');
    const angle = Math.atan2(9, 18) * 180 / Math.PI;
    assert.deepEqual(cuts.map(g => g.angle), area === 2 ? [angle, -angle] : [angle]);
    assert.ok(cuts[0].sx > 1.5);
    model.step(240);
    model.step(121);
    assert.equal(model.state.turn.side, 1);
    assert.equal(show(model.state).gestures.find(g => g.key === 'sweep').angle, angle);
  }
});

test('clipped cross arms still intersect on the caster, even when first drawn after a turn change', () => {
  for (const [id, range, x, y, midX, midY, spanX, spanY] of [
    [45, 4, 1, 3, 2.5, 3.5, 5, 7],
    [51, 5, 11, 12, 9.5, 10, 7, 6],
  ]) {
    const spec = encounter(id, 2);
    spec.magics[id].selectDistance = [range];
    Object.assign(spec.team[0], { x, y });
    Object.assign(spec.enemy[0], { x: x + 1, y });
    const model = createClassicBattle(spec, { rng: () => .5 });
    assert.ok(model.attackAt(x, y));
    model.step(210);
    const check = () => {
      const show = presenter(spec);
      const { gestures, originals } = show(model.state);
      const across = gestures.find(g => g.key === 'sweep'), along = gestures.find(g => g.key === 'cross');
      assert.deepEqual([across.x, across.y, along.x, along.y], [midX, y, x, midY]);
      assert.ok(Math.abs(across.sx / along.sx - spanX / spanY) < 1e-6);
      assert.deepEqual([originals[0][0].x, originals[0][0].y], [x, y]);
      const reduced = show(model.state, true).gestures.filter(g => g.phase === 'trail');
      assert.deepEqual(reduced.map(g => [g.x, g.y]), [[x, y]]);
    };
    check();
    model.step(240);
    model.step(121);
    assert.equal(model.state.turn.side, 1);
    check();
  }
});

test('steals use the actual MP event, while support, item and unknown sheets keep the original path', () => {
  const spec = encounter(28, 0, 0, 1), show = presenter(spec);
  const model = createClassicBattle(spec, { rng: () => .5 });
  model.attackAt(7, 4);
  model.step(210);
  assert.equal(model.state.presentation.impacts.length, 0);
  assert.equal(model.state.lastEvent.mpHurt, 24);
  assert.equal(show(model.state).gestures.at(-1).phase, 'hit');
  assert.equal(model.state.roles[1].hp, 500);
  for (const effect of [{ effectId: 30 }, { effectId: 12, magicId: 28, itemId: 3 }, { magicId: 503 }]) {
    const result = show({ presentation: { impacts: [] }, effects: [effect] });
    assert.deepEqual(result, { originals: [[effect, 0, .8]], gestures: [] });
  }
  spec.team[0].medicine = 50;
  const support = createClassicBattle(spec);
  assert.ok(support.selectAction('medicine'));
  assert.ok(support.selectCell(4, 4));
  support.step(80);
  assert.deepEqual(show(support.state).gestures, []);
  support.step(90);
  assert.equal(show(support.state).originals[0][0].effectId, 0);
});

function arenaScene() {
  const scene = new Scene3D(), list = new RenderList3D();
  const camera = createOrthographicCamera3D({ height: 12, aspect: 2, near: 1, far: 180 });
  camera.setPosition(44, Math.sqrt(2 / 3) * 40, 44).lookAt(4, 0, 4);
  return { scene, list, camera };
}

test('World3D batches moving ribbons and fragments, keeps their buffers and disposes them and legacy pages', () => {
  const { scene, list, camera } = arenaScene();
  const art = createCombatArt([25], 2);
  const sprites = createNativeBattleSprites(new Map([['legacy', art.get(25)]]), 18 * Math.SQRT2, false);
  scene.addChild(sprites.group);
  const spec = encounter(25), show = presenter(spec);
  const model = createClassicBattle(spec, { rng: () => .5 });
  model.attackAt(7, 4);
  model.step(201);
  model.step(64);
  const draw = () => {
    const frames = show(model.state).gestures.map(dream => ({ dream, alpha: dream.alpha, z: 17 }));
    const result = sprites.update(frames, camera.quaternion);
    assert.equal(result.effects, frames.length);
    list.build(scene, camera);
    assert.equal(list.transparent.length, 2);
    return list.transparent.map(({ geometry, mesh, material, count }) => {
      const data = geometry.getAttribute('position');
      assert.equal(mesh.castShadow || mesh.receiveShadow || mesh.pickable || material.depthWrite, false);
      assert.ok(material.depthTest && material.vertexColors && data.dynamic);
      assert.ok(count > 0 && count < geometry.drawCount);
      assert.equal(count, geometry.groups[0].count);
      assert.ok(data.data.every(Number.isFinite));
      assert.ok(geometry.index.data.subarray(0, count).every(index => index < data.count));
      return { geometry, material, data, version: data.version, pixels: digest(data.data) };
    });
  };
  try {
    const first = draw(), paused = draw();
    assert.deepEqual(first.map(layer => layer.material.blending), ['normal', 'additive']);
    assert.deepEqual(first.map(layer => layer.pixels), paused.map(layer => layer.pixels));
    model.step(16.7);
    const next = draw();
    for (const [i, old] of first.entries()) {
      assert.equal(next[i].data, old.data);
      assert.ok(next[i].version > old.version);
      assert.notEqual(next[i].pixels, old.pixels);
    }
    const legacy = { key: 'f0', effect: true, alpha: 1, x: 4, y: 4, art: 'legacy' };
    sprites.update([legacy, { ...legacy, key: 'f1' }], camera.quaternion);
    list.build(scene, camera);
    const [a, b] = list.transparent;
    assert.equal(a.material.map, b.material.map);
    const map = a.material.map, piece = a.geometry;
    sprites.update([], camera.quaternion);
    list.build(scene, camera);
    assert.equal(list.transparent.length, 0);
    sprites.dispose();
    assert.ok(piece.isDisposed && map.isDisposed);
    assert.ok(first.every(({ geometry, material }) => geometry.isDisposed && material.isDisposed));
    assert.equal(scene.children.length, 0);
  } finally { sprites.dispose(); }
});

test('battle view drives the actual 2D texture leases and the native sprite path, including live motion preference', async t => {
  const size = { width: 640, height: 360 };
  const engine = await createEngine({ host: { surface: {}, close() {},
    setTimeout(fn, ms) { const id = setTimeout(fn, ms); return () => clearTimeout(id); } } });
  t.after(() => engine.dispose());
  // No browser or out-of-project assets. An empty actor manifest selects the original sprite path.
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url, '/jyx2/actors/manifest.json');
    return new Response(null, { status: 204 });
  });
  const preference = { matches: false };
  const saved = Object.getOwnPropertyDescriptor(globalThis, 'matchMedia');
  globalThis.matchMedia = query => {
    assert.equal(query, '(prefers-reduced-motion: reduce)');
    return preference;
  };
  t.after(() => {
    if (saved) Object.defineProperty(globalThis, 'matchMedia', saved);
    else delete globalThis.matchMedia;
  });
  const image = createImageData2D({ width: 1, height: 1, pixels: new Uint8Array([255, 255, 255, 255]) });
  const texture = { image, dx: 0, dy: 0, region: { x: 0, y: 0, width: 1, height: 1 } };
  const options = { engine, ...size, scale: 1, visualStyle: 'jyx2', itemEffectIds: [],
    browser: { async createGlyphFont() { return { font: { glyphs: [{ xAdvance: 24 }] } }; },
      async createAtlasLabel({ scope }) { return { display: scope.use(new Sprite()), ready: Promise.resolve() }; },
      invalidate() {} },
    async json() { return [0, 1]; }, bakeGround() { return []; },
    async loadArt(group, keys) { return new Map(keys.map(id => [id, texture])); } };
  const { camera, scene, list } = arenaScene();
  let sprites, artwork, frames, ringCount;
  const native = {
    hasRole() { return true; },
    setSpriteArt(art) {
      artwork = art;
      sprites = createNativeBattleSprites(art, 18 * Math.SQRT2, true);
      scene.addChild(sprites.group);
    },
    draw(state, x, y, zoom, items) {
      frames = items;
      ringCount = state.presentation.impacts.length;
      sprites.update(items, camera.quaternion);
      list.build(scene, camera);
    },
  };
  for (const arena of [undefined, native, undefined]) {
    const prepared = [];
    options.browser.prepareTextures = async leases => {
      assert.ok(leases.every(lease => isTexture(lease.value)));
      prepared.push(leases);
      return false; // A busy host still gets the ordinary draw path.
    };
    preference.matches = false;
    const spec = encounter(30, 1), model = createClassicBattle(spec, { rng: () => .5 });
    const view = await createBattleView({ ...options, arena, spec });
    assert.equal(prepared.length, 1);
    const warmed = prepared[0].map(lease => lease.value.imageData);
    assert.equal(new Set(warmed).size, warmed.length);
    assert.deepEqual(warmed.map(page => page.width), arena ? [1] : [1,384,384],
      'one flash page and only on the 2D board the two move atlases');
    // The headless host has no font rasterizer. Keep only the visuals under test.
    const draw = () => view.draw({ ...model.state, presentation: { ...model.state.presentation, texts: [] } });
    try {
      model.attackAt(7, 4);
      model.step(100);
      draw();
      const opening = engine.captureSharedFrame(size);
      if (arena) assert.equal(frames[0].dream.phase, 'gather');
      else assert.ok(opening.pages.some(page => page.source.width === 384));
      model.step(120);
      model.step(70);
      draw();
      const peak = engine.captureSharedFrame(size);
      if (arena) {
        assert.equal(ringCount, 1);
        assert.deepEqual(frames.filter(f => f.dream).map(f => f.key), ['wake', 'sweep', 'impact0']);
        assert.equal(frames.find(f => f.key === 'sweep').art, 'battle:remastered-combat:30');
        assert.equal(frames.find(f => f.key === 'impact0').art, 'battle:remastered-combat:10030');
        assert.ok(list.transparent.some(item => item.material.vertexColors));
      } else {
        assert.ok(peak.commands.length > opening.commands.length);
        assert.equal(peak.pages.filter(page => page.source.width === 384).length, 1);
      }
      preference.matches = true;
      draw();
      if (arena) {
        assert.deepEqual(frames.map(f => f.key), ['sweep', 'impact0']);
        assert.equal(ringCount, 0);
        assert.equal(model.state.presentation.impacts.length, 1);
      } else assert.ok(engine.captureSharedFrame(size).commands.length < peak.commands.length);
      // Retire live labels on the first result frame. Use the atlas fallback
      // for this fixture so it needs no browser glyph rasterization.
      const presentation = { ...model.state.presentation, texts: [{ key: 'final', x: 7, y: 4, text: 'HP -40' }] };
      for (const result of [false, true]) {
        view.draw({ ...model.state, presentation });
        await Promise.resolve();
        assert.equal(view.getNumberLabelStats().atlas, 1);
        view.draw({ ...model.state, presentation, result });
        assert.equal(view.getNumberLabelStats().atlas, 0);
        assert.equal(presentation.texts.length, 1);
      }
    } finally {
      view.close();
      sprites?.dispose();
    }
    assert.equal(engine.captureSharedFrame(size).pages.length, 0);
    if (arena) assert.equal(artwork.size, 0);
  }
});
