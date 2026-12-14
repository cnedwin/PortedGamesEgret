import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { placeWorldCamera, worldCameraStops } from '../web/jyx2/scene/world-camera.mjs';

const { createRiverRegions, regionInView } = await import('../web/jyx2/scene/river-regions.mjs');
const { createTerrainStream, chunkSize } = await import('../web/jyx2/scene/world-terrain-stream.mjs');
const { createGeometry3D, createPerspectiveCamera3D, createUnlitMaterial3D, Mesh3D, Object3D, Scene3D, Texture3D } =
  await import('@egret/engine/world3d');

const start = { x: 357, y: 235 };
const key = (left, top) => [left / chunkSize, top / chunkSize].join(',');
const turn = () => new Promise(resolve => setImmediate(resolve));

// Use the game's terrain stream and real scene objects. Keep the paint job
// small and give each land mesh its own texture, as in native-world-terrain.
function fixture(t) {
  const scene = new Scene3D(), land = [], props = [], warmed = [], paints = [];
  const edge = 4;
  const stream = createTerrainStream(edge, (pixels, x, y, first, end) => {
    paints.push(key(x, y));
    pixels.fill(37, first * edge * 4, end * edge * 4);
  }, 2);
  const terrain = {
    chunk(left, top) {
      const data = stream.pixels(left, top) ?? new Uint8Array(edge * edge * 4).fill(73);
      const texture = new Texture3D({ width: edge, height: edge, data });
      const geometry = createGeometry3D({ positions: [0,0,0, 0,0,1, 1,0,1], indices: [0,1,2] });
      const material = createUnlitMaterial3D({ map: texture });
      const entry = {
        id: key(left, top), left, top, mesh: new Mesh3D(geometry, material), data, releases: 0,
        dispose() {
          entry.releases++;
          stream.retire(left, top, data);
          geometry.dispose();
          material.dispose();
          texture.dispose();
        },
      };
      land.push(entry);
      return entry;
    },
  };
  const scenery = {
    templates: new Map(Array.from({ length: 22 }, (_, i) => ['model-' + i, i])),
    prepare(name) { warmed.push(name); },
    chunk(left, top, right, bottom) {
      assert.deepEqual([right - left, bottom - top], [24, 24]);
      const root = new Object3D();
      const entry = {
        id: key(left, top), root, levels: [1, 2, 3], releases: 0, updates: 0,
        update() { entry.updates++; },
        dispose() { root.removeFromParent(); entry.releases++; },
      };
      props.push(entry);
      return entry;
    },
  };
  const regions = createRiverRegions(scene, terrain, scenery);
  t.after(() => {
    try {
      regions.dispose();
      assert.equal(regions.chunks.size, 0);
      assert.equal(regions.staged, 0);
      assert.equal(scene.children.length, 0);
      for (const entry of [...land, ...props]) assert.equal(entry.releases, 1, entry.id);
      for (const { mesh } of land) {
        assert.ok(mesh.geometry.isDisposed && mesh.material.isDisposed && mesh.material.map.isDisposed);
      }
    } finally { stream.dispose(); }
  });
  return { scene, regions, land, props, scenery, warmed, stream, paints };
}

function checkWindow({ regions, scene }, x, y) {
  assert.equal(regions.chunks.size, 16);
  assert.equal(scene.children.length, 32);
  for (const dx of [-2, -1, 0, 1]) for (const dy of [-2, -1, 0, 1]) {
    const id = [Math.floor(x / 24) + dx, Math.floor(y / 24) + dy].join(',');
    const entry = regions.chunks.get(id);
    assert.ok(entry, 'missing ' + id);
    assert.equal(entry.land.id, id);
    assert.equal(entry.props.id, id);
    assert.equal(entry.land.mesh.parent, scene);
    assert.equal(entry.props.root.parent, scene);
    assert.equal(entry.land.releases + entry.props.releases, 0);
  }
}

test('the first map yields between batches, mounts nearest first and never repeats completed work', async t => {
  const f = fixture(t);
  const { regions, scenery, land, props, warmed } = f;
  const gate = Promise.withResolvers();
  const batches = [];
  function sample() {
    const [lastLand, lastModel] = batches.at(-1) ?? [0, 0];
    assert.ok(land.length - lastLand <= 2);
    assert.ok(warmed.length - lastModel <= 3);
    assert.ok(land.length > lastLand || warmed.length > lastModel);
    assert.equal(land.length, props.length);
    batches.push([land.length, warmed.length]);
  }
  const ready = regions.prepare(start, () => {
    sample();
    return batches.length === 1 ? gate.promise : turn();
  });
  await turn();
  assert.equal(batches.length, 1);
  assert.equal(land[0].id, '14,9');
  assert.equal(land.length, batches[0][0]);
  assert.equal(warmed.length, 3);
  gate.resolve();
  await ready;
  sample();
  assert.ok(batches.length >= 8);
  assert.equal(regions.periods, batches.length);
  assert.deepEqual(warmed, [...scenery.templates.keys()]);
  const distances = land.map(({ left, top }) => Math.hypot(left + 12 - start.x, top + 12 - start.y));
  assert.deepEqual(distances, [...distances].sort((a, b) => a - b));
  checkWindow(f, start.x, start.y);
  const first = new Map(regions.chunks);
  await regions.prepare(start, () => assert.fail('already prepared'));
  assert.equal(regions.track(start.x, start.y), true);
  assert.equal(regions.track(358, 236), false);
  assert.equal(land.length, 16);
  assert.equal(props.length, 16);
  assert.equal(warmed.length, 22);
  for (const [id, entry] of first) assert.equal(regions.chunks.get(id), entry);
});

test('leaving the map during a yield retires the partial frame and cancels the remaining queue', async t => {
  const { regions, scene, land, props, warmed } = fixture(t);
  const gate = Promise.withResolvers();
  const ready = regions.prepare(start, () => gate.promise);
  const count = land.length;
  assert.ok(count > 0 && count < 16);
  regions.dispose();
  assert.equal(scene.children.length, 0);
  assert.ok([...land, ...props].every(entry => entry.releases === 1));
  gate.resolve();
  await ready;
  await regions.prepare(start, () => assert.fail('closed'));
  regions.stage([{ i: 2, j: 0, id: '2,0' }]);
  assert.equal(regions.track(10, 10), false);
  assert.deepEqual([regions.periods, land.length, props.length, warmed.length], [1, count, count, 3]);
});

test('a scenery construction failure rolls back its land without disturbing earlier mounts', async t => {
  const { regions, scene, land, scenery } = fixture(t);
  const failure = new Error('placements');
  const chunk = scenery.chunk;
  scenery.chunk = (...args) => {
    if (land.length === 3) throw failure;
    return chunk(...args);
  };
  await assert.rejects(regions.prepare(start, turn), error => error === failure);
  assert.equal(land[2].releases, 1);
  assert.equal(scene.children.length, 4);
  assert.equal(regions.chunks.size, 2);
  assert.ok(land.slice(0, 2).every(entry => !entry.releases));
});

test('a failed crossing removes its additions, keeps the old window and can be retried', t => {
  const f = fixture(t);
  const { regions, land, scenery } = f;
  regions.track(20, 10);
  const before = new Map(regions.chunks);
  const failure = new Error('second incoming placement');
  const chunk = scenery.chunk;
  scenery.chunk = (...args) => {
    if (land.length === 18) throw failure;
    return chunk(...args);
  };
  assert.throws(() => regions.track(25, 10), error => error === failure);
  checkWindow(f, 20, 10);
  assert.equal(regions.track(20, 10), false);
  assert.deepEqual(land.slice(16).map(entry => entry.releases), [1, 1]);
  for (const [id, entry] of before) assert.equal(regions.chunks.get(id), entry);
  assert.equal(regions.track(25, 10), true);
  checkWindow(f, 25, 10);
});

function failRelease(entry, failure) {
  const dispose = entry.dispose;
  entry.dispose = () => { dispose(); throw failure; };
}

test('eviction warns for each failed release and commits the complete new window', t => {
  const f = fixture(t);
  const { regions } = f;
  regions.track(20, 10);
  const departing = [...regions.chunks.values()].filter(entry => entry.i === -2);
  const first = new Error('scenery'), second = new Error('terrain');
  failRelease(departing[0].props, first);
  failRelease(departing[1].land, second);
  const warn = t.mock.method(console, 'warn', () => {});
  assert.equal(regions.track(25, 10), true);
  assert.equal(regions.track(26, 10), false);
  checkWindow(f, 25, 10);
  assert.equal(warn.mock.calls.length, 2);
  for (const error of [first, second]) assert.ok(warn.mock.calls.some(call => call.arguments.includes(error)));
  for (const { land, props } of departing) assert.deepEqual([land.releases, props.releases], [1, 1]);
  assert.equal(regions.track(20, 10), true);
  checkWindow(f, 20, 10);
});

test('failed attachment reports the original error and releases land even when rollback also fails', async t => {
  const { regions, scene, land, props } = fixture(t);
  const primary = new Error('attachment'), secondary = new Error('rollback');
  const warn = t.mock.method(console, 'warn', () => {});
  const attach = scene.addChild.bind(scene);
  scene.addChild = child => {
    attach(child);
    if (child === props[0].root) {
      failRelease(props[0], secondary);
      throw primary;
    }
  };
  await assert.rejects(regions.prepare(start, turn), error => error === primary);
  assert.ok(warn.mock.calls.some(call => call.arguments.includes(secondary)));
  assert.equal(scene.children.length, 0);
  assert.equal(regions.chunks.size, 0);
  assert.deepEqual([land[0].releases, props[0].releases], [1, 1]);
});

test('cleanup drains staged and mounted resources before reporting individual release failures', t => {
  const { regions, scene, land, props, stream } = fixture(t);
  regions.track(20, 10);
  regions.stage(stream.update(20, 10));
  assert.equal(regions.staged, 1);
  const staged = new Error('staged'), mounted = new Error('mounted'), ground = new Error('ground');
  failRelease(props.at(-1), staged);
  failRelease(props[0], mounted);
  failRelease(land[1], ground);
  assert.throws(() => regions.dispose(), error => {
    assert.ok(error instanceof AggregateError);
    assert.equal(error.errors.length, 3);
    for (const failure of [staged, mounted, ground]) assert.ok(error.errors.includes(failure));
    return true;
  });
  assert.equal(scene.children.length, 0);
  assert.ok([...land, ...props].every(entry => entry.releases === 1));
  regions.dispose();
});

// Draw consumes the previous strip before prefetch switches direction.
async function frame(f, x, y) {
  const { regions, stream, props, paints } = f;
  regions.track(x, y);
  const built = props.length, prepared = regions.prepared, rows = paints.length;
  const incoming = stream.update(x, y);
  regions.stage(incoming);
  await turn();
  const count = props.length - built;
  assert.ok(count <= 1, 'one scenery block per frame');
  assert.equal(regions.prepared - prepared, count);
  assert.ok(paints.length - rows <= 1, 'one terrain slice per frame');
  if (count) assert.equal(props.at(-1).root.parent, undefined);
  checkWindow(f, x, y);
  return incoming;
}

test('diagonal staging drops stale placements on reversal and adopts the seven entering blocks', async t => {
  const f = fixture(t);
  const { regions, props, land } = f;
  assert.deepEqual(await frame(f, 10, 10), []);
  const east = await frame(f, 19, 19);
  assert.equal(east.length, 9);
  assert.equal(new Set(east.map(cell => cell.id)).size, 9);
  assert.ok(east.some(cell => cell.id === '2,2'));
  await frame(f, 19, 19);
  const partial = props.slice(16);
  assert.equal(partial.length, 2);
  const west = await frame(f, 9, 9);
  assert.equal(west.length, 9);
  assert.ok(west.some(cell => cell.id === '-3,-3'));
  assert.equal(regions.staged, 1);
  assert.ok(partial.every(entry => entry.releases === 1));
  const abandoned = props.at(-1);
  for (let i = 0; i < 11; i++) await frame(f, 22, 22);
  assert.equal(abandoned.releases, 1);
  assert.equal(regions.staged, 9);
  assert.equal(regions.prepared, 12);
  assert.equal(land.length, 16);
  const staged = props.slice(-9);
  assert.ok(staged.every(entry => !entry.root.parent && !entry.updates));
  assert.deepEqual(await frame(f, 24, 24), []);
  assert.equal(regions.staged, 0);
  assert.equal(land.length, 23);
  assert.equal(props.length, 28);
  assert.equal(staged.filter(entry => entry.releases).length, 2);
  for (const entry of staged) {
    if (!entry.releases) assert.equal(regions.chunks.get(entry.id).props, entry);
  }
});

test('a return trek reuses retired pixel arrays but rebuilds placements for the whole strip', async t => {
  const f = fixture(t);
  const { regions, paints, stream } = f;
  await frame(f, 10, 10);
  const departed = [...regions.chunks.values()].filter(entry => entry.i === -2);
  assert.equal(departed.length, 4);
  for (let n = 0; n < 16; n++) await frame(f, 21, 10);
  assert.equal(paints.length, 8);
  const incoming = [-2, -1, 0, 1].map(j => stream.pixels(48, 24 * j));
  assert.ok(incoming.every(data => data?.every(channel => channel === 37)));
  await frame(f, 25, 10);
  for (const [index, data] of incoming.entries()) {
    assert.equal(regions.chunks.get('2,' + (index - 2)).land.data, data);
  }
  assert.ok(departed.every(({ land, props }) => land.mesh.geometry.isDisposed && props.releases === 1));
  for (let n = 0; n < 8; n++) await frame(f, 24, 10);
  assert.equal(paints.length, 8, 'retired terrain requires no decoding');
  assert.equal(regions.staged, 4, 'scenery still needs CPU placement for cached terrain');
  await frame(f, 23, 10);
  for (const old of departed) {
    const next = regions.chunks.get(old.land.id);
    assert.equal(next.land.data, old.land.data);
    assert.notEqual(next.land.mesh, old.land.mesh);
    assert.notEqual(next.props, old.props);
  }
});

test('a trek across seams, reversals, edge cells and teleports preserves the exact overlap', async t => {
  const f = fixture(t);
  const { regions, land } = f;
  for (const [x, y] of [[357,235], [358,235], [360,236], [361,240], [359,239], [355,239],
    [354,240], [354,241], [353,239], [0,0], [479,479], [0,479], [479,0], [357,235]]) {
    const old = new Map(regions.chunks), before = land.length;
    await frame(f, x, y);
    let retained = 0;
    for (const [id, entry] of old) {
      if (regions.chunks.has(id)) {
        assert.equal(regions.chunks.get(id), entry);
        retained++;
      } else {
        assert.equal(entry.land.mesh.parent, undefined);
        assert.equal(entry.props.root.parent, undefined);
        assert.equal(entry.land.releases, 1);
        assert.equal(entry.props.releases, 1);
      }
    }
    assert.equal(land.length - before, 16 - retained);
  }
});

// Use the engine's point projection as an independent witness, including
// points inside a region whose four corners all miss the screen.
function visibleSample(camera, left, top, padding) {
  const screen = new Float32Array(3);
  const heights = padding ? [-2, 1, 4, 10] : [-.25, 1, 2.5];
  for (let dz = -padding; dz <= 24 + padding; dz += 3) {
    for (let dx = -padding; dx <= 24 + padding; dx += 3) {
      for (const height of heights) {
        camera.worldToScreenPoint(screen, [left + dx, height, top + dz]);
        if (Math.max(Math.abs(screen[0]), Math.abs(screen[1]), Math.abs(screen[2])) <= 1) return true;
      }
    }
  }
  return false;
}

test('portrait, square and wide cameras keep projected ground, crowns and shadows at every zoom', t => {
  const { regions } = fixture(t);
  const camera = createPerspectiveCamera3D({ near: .15, far: 180 });
  regions.track(start.x, start.y);
  let culled = 0, fringe = 0;
  for (const aspect of [390/844, 3/4, 1, 16/10, 844/390, 873/325]) {
    for (const range of Object.values(worldCameraStops)) {
      placeWorldCamera(camera, { x: start.x, z: start.y, height: 1, range }, aspect);
      const entries = [...regions.chunks.values()];
      const before = entries.map(entry => entry.props.updates);
      regions.reveal(camera);
      let drawn = 0, ground = 0;
      for (const [index, { land, props }] of entries.entries()) {
        const { left, top } = land;
        const visible = land.mesh.visible, padded = props.root.visible;
        assert.equal(visible, regionInView(camera.viewProjectionMatrix, left, top));
        assert.equal(padded, regionInView(camera.viewProjectionMatrix, left, top, 9));
        assert.equal(props.updates - before[index], Number(padded));
        if (visibleSample(camera, left, top, 0)) {
          assert.ok(visible && padded, 'lost ground in ' + land.id);
          ground++;
        }
        if (visibleSample(camera, left, top, 9)) {
          assert.ok(padded, 'lost scenery in ' + land.id);
          if (!visible) fringe++;
        }
        if (padded) drawn++;
        else culled++;
      }
      assert.ok(ground > 0);
      assert.equal(regions.drawn, drawn);
      assert.deepEqual(regions.levels, [drawn, 2 * drawn, 3 * drawn]);
    }
  }
  assert.ok(culled > 0, 'fully offscreen props must not be updated');
  assert.ok(fringe > 0, 'an offscreen anchor can still cast a visible shadow');
});
