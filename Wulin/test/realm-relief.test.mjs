import '../vendor/node-register.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';

const { buildRealmTerrain, createRealm } = await import('../src/view/realm.mjs');
const { sampler, S, SPAN, roadSurvey } = await import('../src/view/realm-relief.mjs');
const { PLACES, PLACE_BY_ID } = await import('../src/data/places.mjs');
const { createWorld } = await import('../src/core/world.mjs');
const { woodland } = await import('../src/view/realm-woods.mjs');

test('ground queries follow both triangles of a cell, including the common edge', () => {
  const at = sampler(1, [0, 4, 12, 0]);
  const quarter = SPAN * S / 4;
  assert.equal(at(-quarter, -quarter), 4);
  assert.equal(at(quarter, quarter), 4);
  assert.equal(at(0, 0), 8);
  assert.equal(at(-quarter * 3, quarter * 3), 12);
});

test('all surveyed roads start and end at the places in the game on every preset', () => {
  const paths = roadSurvey();
  assert.equal(Object.keys(paths).length * 2, PLACES.reduce((sum, p) => sum + p.roads.length, 0));
  for (const [key, line] of Object.entries(paths)) {
    const [source, target] = key.split('|').map(id => PLACE_BY_ID[id]);
    assert.ok(source.roads.includes(target.id));
    for (const [site, end] of [[source, line[0]], [target, line.at(-1)]]) {
      assert.ok(Math.hypot(site.at.x - end[0], site.at.y - end[1]) < 1e-6);
    }
  }
  for (const quality of ['low', 'medium', 'high']) {
    const terrain = buildRealmTerrain(quality);
    const at = sampler(terrain.n, terrain.heights);
    for (const site of PLACES) assert.ok(at((site.at.x - 50) * S, (site.at.y - 50) * S) > 1);
    assert.deepEqual(terrain.paths, paths);
    assert.ok(at(11.5 * S, 15.5 * S) < 0, 'Dongting lake must contain water');
    assert.equal(terrain.uvs.length, terrain.heights.length * 2);
    assert.equal(terrain.indices.length % 3, 0);
    assert.ok(terrain.indices.every(k => k < terrain.heights.length));
  }
});

test('a journey lights the road without replacing the current selection or mutating the world', () => {
  const world = createWorld({ seed: 7, playerSect: 'shaolin' });
  const before = JSON.stringify(world);
  const taps = [];
  const orbit = {
    position: [0, 100, 100], set(config) { Object.assign(this, config); }, apply() {},
    project(x, y, z) { return { x: x * 8, y: (z - y) * 8, onScreen: true }; },
  };
  const realm = createRealm({ quality: 'low', orbit }, () => world, { onSelect: id => taps.push(id) });
  realm.select('songshan', false);
  realm.enter();
  try {
    realm.update(0.01);
    const nodes = [];
    realm.scene.traverse(n => nodes.push(n));
    const visible = nodes.filter(n => n.visible);
    realm.setJourney('songshan', 'wudang');
    realm.update(0.06);
    const lit = nodes.filter(n => n.visible && !visible.includes(n));
    assert.equal(lit.length, 2);
    const beads = lit.find(n => n.instanceMatrices);
    const initial = beads.instanceMatrices.slice();
    realm.update(0.1);
    assert.notDeepEqual(beads.instanceMatrices, initial);
    assert.ok(beads.instanceMatrices.every(Number.isFinite));
    realm.setJourney();
    assert.deepEqual(nodes.filter(n => n.visible), visible);
    // The building and its tag are separated by 48 CSS pixels in this projection.
    orbit.onTap(30 * 8, (-30 - 10) * 8);
    orbit.onTap(30 * 8, (-30 - 16) * 8);
    assert.deepEqual(taps, ['songshan', 'songshan']);
    assert.equal(JSON.stringify(world), before);
  } finally {
    realm.leave();
  }
  assert.equal(orbit.onTap, null);
});

test('five tree species, reed and boulders each stay within the instancing budget', () => {
  const woods = woodland();
  assert.equal(woods.length, 7);
  for (const shape of woods) {
    assert.ok(shape.index.data.length <= 3 * 90);
    assert.ok(shape.index.data.every(k => k < shape.vertexCount));
    assert.ok(shape.getAttribute('normal').data.every(Number.isFinite));
  }
});

test('the lower river and offshore convoys keep their hulls on water through a full sailing interval', () => {
  const world = createWorld({ seed: 7, playerSect: 'shaolin' });
  for (const quality of ['low', 'medium', 'high']) {
    const terrain = buildRealmTerrain(quality);
    const groundAt = sampler(terrain.n, terrain.heights);
    const orbit = { position: [0, 100, 100], target: [30, 0, -30], distance: 150, apply() {} };
    const realm = createRealm({ orbit, quality }, () => world, { terrain });
    let fleet;
    realm.scene.traverse(node => { if (node.name === 'realm-shipping') fleet = node; });
    assert.ok(fleet);
    // The longest gap between consecutive vessels is 1/(2 * .006) seconds.
    for (let frame = 0; frame < 420; frame++) {
      realm.update(0.2);
      const matrices = fleet.instanceMatrices;
      for (let hull = 0; hull < fleet.count; hull++) {
        const x = matrices[16 * hull + 12], z = matrices[16 * hull + 14];
        assert.ok(groundAt(x, z) < 0, quality + ' at ' + x + ', ' + z);
      }
    }
  }
});
