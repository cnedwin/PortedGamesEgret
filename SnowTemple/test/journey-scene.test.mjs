import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, RenderList3D, createBoxGeometry3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { createJourneyGame } = await import('../src/rules/journey.mjs');
const { createGame, quiet, step } = await import('../src/rules/game.mjs');
const { ROUNDS } = await import('../src/rules/arena.mjs');
const { createView } = await import('../src/view/view.mjs');

function fixture(t, detail = 'low') {
  const scene = new Scene3D(), camera = createPerspectiveCamera3D({ aspect: 16 / 9 });
  const stock = createBoxGeometry3D({}), models = new Proxy({}, { get: () => stock });
  scene.addChild(camera);
  const view = createView(scene, camera, models, { density: 0.01, particles: 0.2, detail });
  const find = name => scene.getObjectByName(name);
  const snow = scene.children.find(mesh => mesh.material?.shader?.key === 'snow-ground');
  const open = async chapter => {
    const game = createJourneyGame(7, { chapter });
    assert.equal(await view.prepareJourney(chapter), true);
    view.resetRound(game);
    view.update(game, [], 1/60, 1);
    return game;
  };
  t.after(() => { view.disposeCharacters(); stock.dispose(); });
  return { scene, camera, stock, view, find, snow, open };
}

test('journey preparation is supersedable and releases only chapter-owned resources on retry and exit', async t => {
  const { scene, view, stock, find, snow, open } = fixture(t);
  const night = scene.fog, sky = scene.background;
  assert.equal(find('journey-2'), undefined);
  const late = view.prepareJourney(3);
  view.leaveJourney();
  assert.equal(await late, false);
  assert.ok(snow.visible);
  const old = view.prepareJourney(4), current = view.prepareJourney(2);
  assert.deepEqual(await Promise.all([old, current]), [false, true]);
  assert.equal(find('journey-4'), undefined);
  const first = find('burning-post'), ring = find('signal-ring');
  assert.equal(ring.geometry, view.fx.shapes.pad);
  await open(2);
  assert.ok(first.geometry.isDisposed && first.material.isDisposed && ring.material.isDisposed);
  assert.ok(!ring.geometry.isDisposed);
  assert.notEqual(first.geometry, find('burning-post').geometry);
  await open(3);
  assert.equal(find('journey-2'), undefined);
  assert.ok(!snow.visible);
  const owned = new Set();
  find('journey-3').traverse(node => {
    if (!node.geometry) return;
    owned.add(node.material);
    if (!Object.values(view.fx.shapes).includes(node.geometry)) owned.add(node.geometry);
  });
  view.resetRound(createGame());
  view.leaveJourney();
  for (const resource of owned) assert.equal(resource.isDisposed, true);
  assert.ok(!stock.isDisposed && !view.fx.shapes.column.isDisposed && !snow.material.isDisposed);
  assert.equal(scene.fog, night);
  assert.equal(scene.background, sky);
  assert.ok(snow.visible && !find('journey-3'));
  await assert.rejects(view.prepareJourney(1), /chapter/);
});

test('the courier carries the real escort radius, light, progress and warning, and a collected letter vanishes', async t => {
  const { find, view, open } = fixture(t);
  const game = await open(2), courier = find('marker-courier'), ring = courier.getObjectByName('signal-ring');
  const [target, letter] = game.journey.markers;
  assert.ok(Math.abs(ring.scale[0] / 1.05 - target.r) < 1e-5);
  const lamp = view.fogLights.find(source => source.x === target.x && source.z === target.z);
  assert.ok(lamp.light.intensity > 0);
  const initial = courier.position[2];
  for (let i = 0; i < 30; i++) step(game, quiet(), 1/60);
  view.update(game, [], 1/60, 1.5);
  assert.ok(courier.position[2] < initial);
  assert.ok(Math.abs(courier.position[2] - target.z) < 1e-5);
  assert.equal(lamp.light.position[2], courier.position[2]);
  assert.ok(Math.abs(ring.material.shader.uniforms[1] - target.progress) < 1e-5);
  Object.assign(game.hero, { x: letter.x, z: letter.z });
  step(game, quiet(), 1/60);
  view.update(game, [], 1/60, 2);
  assert.ok(game.journey.letter);
  assert.equal(find('marker-letter').visible, false);
  Object.assign(game.journey, { objective: 'signal', exposure: 0.75 });
  view.update(game, [], 1/60, 2.2);
  assert.equal(ring.material.shader.uniforms[1], 0.25);
});

test('river replaces the yard, prepares unseen effects, lines up cargo, and animates boats and actual beacons', async t => {
  const { scene, camera, find, view, open } = fixture(t, 'high');
  const game = await open(3);
  const a = find('ferry-0'), b = find('ferry-1'), water = find('flooded-ford');
  assert.equal(a.geometry, b.geometry);
  const height = a.position[1];
  assert.ok(find('moonlit-bank') && find('moon-haze'));
  assert.ok(water.geometry.vertexCount < 3000, 'share the water grid vertices across neighbouring cells');
  const list = new RenderList3D();
  list.build(scene, camera);
  assert.ok(list.opaque.some(draw => draw.mesh === water));
  assert.ok(!list.opaque.some(draw => ['snow-ground', 'snow-reeds', 'snow-flagstone'].includes(draw.material.shader?.key)));
  await view.preparePrograms({
    shadowsEnabled: true,
    async preparePrograms(requests) {
      const keys = new Set(requests.map(draw => draw.material.shader?.key));
      for (const key of ['journey-signal', 'journey-reed-plumes', 'journey-water', 'journey-cedar', 'journey-hull']) assert.ok(keys.has(key));
    }
  });
  const positions = find('mooring-cargo').geometry.getAttribute('position').data;
  for (const round of ROUNDS.filter(o => o.z > -11)) {
    let near = false;
    for (let i = 0; i < positions.length; i += 3)
      if (Math.hypot(positions[i] - round.x, positions[i+2] - round.z) <= round.r + 0.001) near = true;
    assert.ok(near, round.kind + ' covered by matching dock cargo');
  }
  const west = game.journey.markers[0];
  const beam = find('marker-west').getObjectByName('signal-beam');
  assert.ok(beam.visible);
  const source = view.fogLights.find(lamp => lamp.x === west.x && lamp.z === west.z);
  assert.equal(source.light.intensity, 0);
  assert.equal(source.halo.strength, 0);
  Object.assign(game.hero, { x: west.x, z: west.z });
  for (let i = 0; i < 90; i++) step(game, quiet(), 1/60);
  view.update(game, [], 1/60, 2.5);
  assert.ok(west.complete);
  assert.equal(beam.visible, false);
  assert.ok(source.light.intensity > 0);
  assert.notEqual(a.position[1], height);
  assert.equal(water.material.shader.uniforms[4], 1);
  assert.equal(water.material.shader.uniforms[5], 0);
});

test('the dawn captain wears articulated armour only on entry and leaves Lu intact', async t => {
  const { find, view, open } = fixture(t);
  const game = await open(4);
  assert.ok(find('dawn-gate') && !find('han-shuo-crest'));
  const y = find('winter-sun').position[1];
  for (const group of ['shield', 'arrow']) {
    for (const foe of game.foes.filter(foe => foe.formation === group)) {
      Object.assign(foe, { hp: 0, state: 'dead', vx: 0, vz: 0 });
    }
    step(game, quiet(), 1/60);
    view.update(game, [], 1/60, 2);
    assert.ok(!find('marker-' + group).getObjectByName('signal-ring').visible);
  }
  const helmet = find('han-shuo-crest'), fur = find('han-shuo-mantle');
  assert.equal(helmet.parent.name, 'head');
  assert.equal(fur.parent.name, 'spine');
  assert.ok(find('winter-sun').position[1] > y);
  const classic = createGame();
  view.leaveJourney();
  view.resetRound(classic);
  view.update(classic, [], 1/60, 3);
  assert.ok(!helmet.parent && !fur.parent && helmet.geometry.isDisposed && fur.material.isDisposed);
  assert.ok(find('lu') && !find('han-shuo-crest'));
});

test('chapter geometry stays finite and bounded across detail tiers without duplicating meshes', async t => {
  // Count authored triangles before culling, including dormant objectives, all
  // three boats and both pieces of armour. These are not measurements of GPU time.
  const limits = {
    low:  { 2: 9200, 3: 34500, 4: 9500 },
    high: { 2: 10300, 3: 43500, 4: 12500 }
  };
  for (const detail of ['low', 'high']) {
    const { open, view, find } = fixture(t, detail);
    for (const chapter of [2,3,4]) {
      const game = await open(chapter);
      const meshes = [];
      find('journey-' + chapter).traverse(node => {
        if (node.geometry) meshes.push(node);
      });
      if (chapter === 4) {
        game.boss.state = 'roam';
        game.foes.push(game.boss);
        view.update(game, [], 1/60, 1.1);
        meshes.push(find('han-shuo-crest'), find('han-shuo-mantle'));
      }
      const total = meshes.reduce((sum, node) => sum + node.geometry.drawCount/3, 0);
      assert.ok(total <= limits[detail][chapter], detail + ' chapter ' + chapter + ' has ' + total + ' triangles');
      assert.ok(meshes.length <= ({2:14, 3:23, 4:13})[chapter]);
      const geometries = new Set(meshes.map(node => node.geometry));
      for (const mesh of geometries) {
        for (const name of ['position','normal','color','uv']) {
          const attr = mesh.getAttribute(name);
          if (attr) assert.ok(attr.data.every(Number.isFinite), 'non-finite ' + name);
        }
      }
      if (chapter === 3) {
        assert.equal(find('ferry-0').material, find('ferry-2').material);
        assert.ok(find('cedar-piers').geometry.drawCount/3 < 6200);
        assert.equal(Boolean(find('flooded-ford').material.shader.glslNormal), detail !== 'low');
      } else {
        const cloth = find('silk-standards');
        const uv = cloth.geometry.getAttribute('uv').data;
        assert.ok(uv.some((v, i) => i%2 && v > 0.4 && v < 0.6), 'continuous fabric coordinates across panels');
        view.update(game, [], 1/60, 1.5);
        assert.equal(cloth.material.shader.uniforms[0], 1.5);
        assert.ok(geometries.has(cloth.geometry), 'wind changes the existing cloth draw');
      }
      view.leaveJourney();
      for (const mesh of meshes) assert.equal(mesh.material.isDisposed, true);
    }
  }
});
