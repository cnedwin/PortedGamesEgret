// Node 22.15+ | node JY/tools/verify-world-preservation.mjs [--original]
// By default use the current checkout, including uncommitted work. --original
// replays the pinned game modules and archive from Git with the local SDK.
// No browser, user save, temp directory or network access is required.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire, registerHooks } from 'node:module';
import { compileFunction } from 'node:vm';
import '../vendor/node-register.mjs';

const revision = 'f35ed3d0a020043eade3468389523bcc8cb8e002';
const original = process.argv[2] === '--original';
assert.deepEqual(process.argv.slice(2), original ? ['--original'] : []);
const root = new URL('../', import.meta.url);
const bytes = path => original
  ? execFileSync('git', ['show', revision + ':JY/' + path], { cwd: root, maxBuffer: 64 * 1024 ** 2 })
  : readFileSync(new URL(path, root));

async function loadModules() {
  const archive = 'browser/vendor/sevenzip-wasm/sevenzip-wasm.js';
  const hook = registerHooks({
    load(url, context, next) {
      if (!url.startsWith(root.href)) return next(url, context);
      const path = url.slice(root.href.length);
      const format = path === archive ? 'commonjs' : 'module';
      if (original && /^(browser|src|web|third-party)\//.test(path)) {
        return { source: bytes(path), format, shortCircuit: true };
      }
      return next(url, path === archive ? { ...context, format } : context);
    },
  });
  try {
    return [
      createRequire(import.meta.url)('../' + archive),
      await import('../browser/pack-data.mjs'),
      await import('../browser/pack-api.mjs'),
      await import('../src/kys-navigation.mjs'),
      await import('../web/jyx2/scene/world-layout.mjs'),
      await import('../web/jyx2/scene/world-map-data.mjs'),
      await import('../web/jyx2/scene/world-placement.mjs'),
      await import('../web/jyx2/scene/native-world-ship.mjs'),
      await import('@egret/engine/world3d'),
    ];
  } finally {
    hook.deregister();
  }
}
const [sevenZip, { createPackData }, { createPackFetch }, { findTilePath, createTravelRules, unpackMap: decodeMap }, { worldBuildingKind, worldBuildingFootprints },
  { createWorldTerrainData }, { createWorldPlacements }, { createNativeWorldShip }, { Object3D }] = await loadModules();

// Use the same archive decoder, SQLite reader, art list and map API as the shipped browser build.
async function openArchive() {
  const zip = await sevenZip({ print() {}, wasmBinary: bytes('browser/vendor/sevenzip-wasm/sevenzip-wasm.wasm') });
  const files = [
    'config/kysmod.ini', 'save/0.zip', 'resource/mmap.zip',
    'resource/war.sta', 'resource/warfld.idx', 'resource/warfld.grp',
    ...['earth', 'building', 'buildx', 'buildy', 'surface'].map(name => 'resource/' + name + '.002'),
  ];
  zip.FS.writeFile('/original.7z', bytes('data/jy-original.7z'));
  const status = zip.callMain(['x', '-bd', '-y', '/original.7z', ...files.map(path => 'game/' + path), 'game/script/event-cifa/*.cifa']);
  assert.equal(status, 0);
  const store = {
    paths: files.concat(zip.FS.readdir('/game/script/event-cifa').map(name => 'script/event-cifa/' + name)),
    read: async path => files.includes(path) ? zip.FS.readFile('/game/' + path) : undefined,
  };
  return store;
}
async function openWorld() {
  const store = original ? await openArchive() : await (await import('./hosted-store.mjs')).openHostedStore();
  // Only the packaged SQL.js WASM is requested via fetch in this Node process.
  const fetch = globalThis.fetch;
  try {
    globalThis.fetch = async url => {
      const wasm = 'third-party/sql.js/sql-wasm-browser.wasm';
      assert.equal(String(url), new URL(wasm, root).href);
      return new Response(bytes(wasm));
    };
    const data = await createPackData(store);
    const serve = await createPackFetch(store, data);
    const json = async path => {
      const response = await serve('/api/' + path);
      assert.equal(response.status, 200, path);
      return response.json();
    };
    const catalog = await json('catalog');
    catalog.eventIds = new Set(catalog.eventIds);
    return { data, json, catalog, available: new Set(await json('art/mmap')), scenes: await json('scenes') };
  } finally {
    globalThis.fetch = fetch;
  }
}

// The movement handlers live inside the page closure. Run their exact bodies without
// booting the DOM or copying their decisions into a second navigation implementation.
// Reject missing or ambiguous boundaries instead of silently skipping a handler.
function readHistoricalMovement() {
  const source = bytes('web/main.mjs').toString().replaceAll('\r\n', '\n');
  function declaration(name) {
    const pattern = new RegExp('^( *)(?:const ' + name + ' = [^\\n]*?;$|const ' + name
      + ' = new Map\\(\\[\\n[\\s\\S]*?^\\1\\]\\);$|function ' + name + '\\([^\\n]*\\) \\{\\n[\\s\\S]*?^\\1\\}$)', 'gm');
    const matches = source.match(pattern);
    assert.equal(matches?.length, 1, 'web/main.mjs must expose exactly one local ' + name + ' declaration');
    return matches[0];
  }
  const names = ['unpackMap', 'moves', 'facingOffsets', 'facingKeys', 'water', 'pictureId',
    'isWorldWater', 'samePoint', 'fits', 'indexOf', 'eventAt', 'facingEvent', 'canEnter', 'entranceAt',
    'canWalk', 'enterFromWorld', 'followScenePortal', 'queueWalk', 'advancePointerWalk', 'afterStep', 'tryMove'];
  const factory = compileFunction(`
    'use strict';
    const initial = { config: { ...data.config, smoothWalking: 0 } };
    const game = { ...data.base, party: data.party, scenePatches: new Map(), roleState: [] };
    const worldNavigation = { show() {} }, canvas = { dataset: {} }, hint = {}, touchExploration = {};
    const closing = false, eventEnded = false, showCell = () => {}, tr = s => s, requestFrame = () => {};
    let x, y, facing, pointerWalk, movedTo, held, move, dirty, lastWalk = 0, walkingSince, stride = 0;
    const switchTo = location => { movedTo = location; };
    const worldCenter = { get x() { return x; }, get y() { return y; } };
    ${names.map(declaration).join('\n')}
    function sailingAt(x, y) { ${declaration('sailing')} return sailing; }
    return { game, canWalk, canEnter, entranceAt, sailingAt, eventAt, unpackMap,
      portal(tx, ty, dir) {
        x = tx; y = ty; facing = dir; movedTo = undefined;
        followScenePortal();
        return movedTo;
      },
      route(from, to) {
        x = from.x; y = from.y; facing = 0; movedTo = undefined;
        queueWalk(to);
        if (!pointerWalk) return null;
        const route = pointerWalk.path.map(step => [step.x, step.y, step.facing]);
        for (let i = 0; pointerWalk && !movedTo; i++) {
          if (i > route.length) throw Error('Pointer walk did not settle');
          advancePointerWalk(100 + i);
        }
        return { route, x, y, facing, movedTo, sailing: sailingAt(x, y) };
      }
    };
  `, ['scene', 'isWorld', 'findTilePath', 'data', 'catalog', 'scenes', 'available']);
  return (scene, isWorld = false) => factory(scene, isWorld, findTilePath, data, catalog, scenes, available);
}
const { data, json, catalog, available, scenes } = await openWorld();
// Use the same live navigation API as the play shell. Only the immutable
// historical revision above still requires the legacy source adapter.
function currentMovement(scene, isWorld = false) {
  const game = { ...data.base, party: data.party, scenePatches: new Map(), roleState: [] };
  const rules = createTravelRules({ scene, isWorld, scenes, game, config: data.config, catalog, available });
  return { game, ...rules, unpackMap: decodeMap, route(from, to) {
    const plan = rules.plan(from, to);
    if (!plan?.path) return null;
    const route = plan.path.map(step => [step.x, step.y, step.facing]);
    let { x, y } = from, facing = 0, movedTo;
    for (const step of plan.path) {
      facing = step.facing;
      const next = rules.step(x, y, facing);
      assert.ok(!next.blocked && step.x === next.x && step.y === next.y);
      x = next.x;
      y = next.y;
      const door = isWorld && rules.entranceAt(x, y);
      if (door) {
        movedTo = rules.enter(door, x, y, facing);
        break;
      }
    }
    if (!movedTo && plan.target) {
      facing = rules.turn(x, y, plan.target);
      if (facing >= 0 && plan.entrance) movedTo = rules.enter(plan.entrance, x, y, facing);
    }
    return { route, x, y, facing, movedTo, sailing: rules.sailingAt(x, y) };
  }};
}
const movement = original ? readHistoricalMovement() : currentMovement;
const { unpackMap } = movement(data.world, true);
const world = unpackMap(await json('world'));
const { width, height, layers } = world;
const map = movement(world, true);

// Hash ordered semantic records, never textures, animation frames, shader weights,
// model dimensions, foliage counts, heights, or the compressed pack itself.
const signatures = {};
const counts = {};
function record(group, values) {
  signatures[group] = createHash('sha256').update(JSON.stringify(values)).digest('hex');
}
const { base, config } = data;
const { beginScene, beginX, beginY, beginEvent, useScript } = config;
record('start', [beginScene, beginX, beginY, beginEvent, useScript, base.mainX, base.mainY, base.subX,
  base.subY, base.facing, base.inSubmap, base.inShip, base.ship, base.shipReturn]);
const point = i => ({ x: i % width, y: Math.floor(i / width) });
const cell = (x, y) => x + y * width;
const gates = new Set(scenes.flatMap(scene => scene.worldEntrances)
  .filter(([x, y]) => x || y).map(([x, y]) => cell(x, y)));

function terrainChecks() {
  assert.deepEqual([width, height], [480, 480]);
  const terrain = createWorldTerrainData(world);
  const water = [], walk = [], anchors = [], owners = [];
  for (let i = 0; i < width * height; i++) {
    const { x, y } = point(i);
    const shore = (layers.earth[i] >> 1) >= 154 && (layers.earth[i] >> 1) <= 178;
    const sailing = map.sailingAt(x, y);
    if (shore) assert.equal(sailing, false, 'Shallow shore must not trigger sailing at ' + [x, y]);
    assert.equal(Boolean(terrain.biomes[i * 4]), shore || sailing, 'Water coverage at ' + [x, y]);
    assert.ok(Number.isFinite(terrain.heightAt(x, y)), 'Invalid terrain at ' + [x, y]);
    water.push(sailing ? 2 : shore ? 1 : 0);
    walk.push(Number(map.canWalk(x, y)));
    if ((layers.building[i] >> 1) > 0) anchors.push(i);
    const bx = layers.buildx[i], by = layers.buildy[i];
    if (bx >= 0 && bx < width && by >= 0 && by < height && (layers.building[cell(bx, by)] >> 1) > 0) {
      owners.push([i, cell(bx, by)]);
    }
  }
  const footprints = [...worldBuildingFootprints(world).values()];
  record('anchors', [anchors, owners, footprints.map(({ x, y, left, top, right, bottom }) => [x, y, left, top, right, bottom])]);
  record('water', water);
  record('walk', walk);
  Object.assign(counts, { cells: walk.length, anchors: anchors.length, footprints: footprints.length,
    blocked: walk.filter(v => !v).length, shore: water.filter(v => v === 1).length, sailing: water.filter(v => v === 2).length });

  // Check the physical compounds and bridge crossings, allowing arbitrary decoration within each plot.
  const sizes = new Map(['gate', 'bridge'].map(key => [key, { x: 1, y: 1, z: 1 }]));
  const placements = createWorldPlacements(world, terrain, sizes)(0, 0, width, height);
  const compounds = footprints.filter(plot => ['inn', 'homestead', 'temple', 'courtyard'].includes(worldBuildingKind(plot.id)));
  for (const { left, top, right, bottom } of compounds) {
    assert.ok(placements.get('gate').some(({ x, y }) => x >= left - .5 && x <= right + .5 && y >= top - .5 && y <= bottom + .5),
      'Missing gate in original plot ' + [left, top, right, bottom]);
  }
  const bridges = placements.get('bridge').map(({ x, y }) => cell(Math.round(x), Math.round(y))).sort((a, b) => a - b);
  record('sites', [compounds.map(({ x, y }) => [x, y]), bridges]);
  Object.assign(counts, { compounds: compounds.length, bridges: bridges.length });
  return { water, walk, terrain };
}

function coastChecks({ water, walk }) {
  const crossings = [];
  let edges = 0, blocked = 0;
  for (let i = 0; i < water.length; i++) {
    for (const j of [i + 1, i + width]) {
      if (j >= water.length || j === i + 1 && j % width === 0 || (water[i] === 2) === (water[j] === 2)) continue;
      edges++;
      if (!walk[i] || !walk[j]) {
        blocked++;
        continue;
      }
      for (const [a, b] of [[i, j], [j, i]]) {
        const { x, y, route, sailing, movedTo } = map.route(point(a), point(b));
        assert.deepEqual([cell(x, y), route.length, sailing, movedTo], [b, 1, water[b] === 2, undefined], 'Crossing ' + [a, b]);
        crossings.push([a, b]);
      }
    }
  }
  Object.assign(counts, { coastalEdges: edges, blockedEdges: blocked, crossedBothWays: crossings.length / 2 });
  record('crossings', crossings);
}

async function sceneChecks() {
  const doors = [], events = [], passages = [], routes = [], inaccessible = [];
  let active = 0, reachable = 0;
  const fromHome = { x: base.mainX, y: base.mainY };
  for (const entry of scenes) {
    const { id, sourceId, name, entranceCondition, entrance, worldEntrances, exits, jumpTo, jump, jumpReturn } = entry;
    const scene = unpackMap(await json('scene/' + id));
    const room = movement(scene);
    doors.push([id, sourceId, name, entranceCondition, entrance, worldEntrances, exits, jumpTo, jump, jumpReturn]);
    const slots = [], access = [];
    for (let i = 0; i < scene.width * scene.height; i++) {
      const x = i % scene.width, y = Math.floor(i / scene.width);
      const slot = scene.layers.eventIndex[i];
      assert.equal(room.eventAt(x, y), scene.events[slot], 'Scene ' + id + ' event ' + [x, y]);
      if (slot >= 0) slots.push([x, y, slot]);
      access.push(Number(room.canWalk(x, y)));
    }
    active += slots.length;
    events.push([id, slots, scene.events.map(({ index, x, y, cannotWalk, event1, event2, event3 }) =>
      [index, x, y, cannotWalk, ...[event1, event2, event3].map(code => [code, catalog.eventIds.has(code)])])]);
    passages.push([id, access, exits.map(([x, y]) => room.portal(x, y, 1)), jumpTo >= 0 ? room.portal(...jump, 2) : null]);

    for (const index of new Set(worldEntrances.map(([x, y]) => cell(x, y)))) {
      if (!index) continue; // (0, 0) is a sentinel, and many scenes repeat their first entrance.
      const target = point(index);
      const natural = map.entranceAt(target.x, target.y)?.id;
      assert.equal(natural, entranceCondition === 0 ? id : undefined, 'Initial gate ' + id);
      map.game.scenePatches.set(id, { entranceCondition: 2 });
      for (const speed of [69, 70]) {
        map.game.roleState = [{ id: 0, speed }];
        assert.equal(map.canEnter(entry), speed >= 70, 'Patched speed gate ' + id);
      }
      map.game.scenePatches.set(id, { entranceCondition: 0 });
      const attempts = [];
      // Exercise original pointer targeting, approach/facing, entry and the return tile.
      for (const start of [5, -5, 1, -1].flatMap(d =>
        [{ x: target.x + d, y: target.y }, { x: target.x, y: target.y + d }])) {
        if (!map.canWalk(start.x, start.y) || gates.has(cell(start.x, start.y))) continue;
        const trip = map.route(start, target);
        attempts.push([start, trip]);
        if (trip?.movedTo?.id !== id) continue;
        assert.deepEqual([trip.movedTo.x, trip.movedTo.y], entrance);
        assert.deepEqual([map.game.mainX, map.game.mainY], [trip.x, trip.y]);
        room.game.mainX = trip.x;
        room.game.mainY = trip.y;
        for (const [x, y] of exits) {
          if (x || y) assert.deepEqual(room.portal(x, y, trip.facing), { id: 'world', x: trip.x, y: trip.y, facing: trip.facing });
        }
        reachable++;
        break;
      }
      if (!attempts.some(([, trip]) => trip?.movedTo?.id === id)) inaccessible.push([id, target.x, target.y]);
      routes.push([id, index, natural, attempts]);
      map.game.scenePatches.delete(id);
      map.game.roleState = [];
    }
  }
  // The second gate of scene 17 is boxed in on all four sides in the original data.
  // Its first gate at (120, 342) is reachable from the south.
  assert.deepEqual(inaccessible, [[17, 120, 341]]);
  assert.ok([[120, 340], [121, 341], [119, 341], [120, 342]].every(([x, y]) => !map.canWalk(x, y)));
  assert.equal(routes.length, gates.size);
  const inn = map.route(fromHome, { x: 359, y: 228 });
  assert.deepEqual([inn.route.length, inn.movedTo], [8, { id: 1, x: 23, y: 53, facing: 0 }]);
  assert.equal(map.route(fromHome, { x: -1, y: 235 }), null);
  assert.equal(map.route(fromHome, { x: 109, y: 100 }), null); // Beyond original navigation budget.
  record('scenes', doors);
  record('events', events);
  record('passages', passages);
  record('routes', [routes, inn]);
  Object.assign(counts, { scenes: scenes.length, eventTiles: active, uniqueGates: gates.size,
    approached: reachable, jumps: scenes.filter(s => s.jumpTo >= 0).length });
}

// The original save's ship and shipReturn are *both* water. The adjacent
// landing is one tile west. Exercise real ship visibility and rider tracking
// with an inert hull and canvas, without pinning the mesh, bob or wake style.
function shipChecks(terrain) {
  const context = { createLinearGradient: () => ({ addColorStop() {} }), beginPath() {}, moveTo() {}, bezierCurveTo() {}, stroke() {} };
  const globals = ['document', 'matchMedia'].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]);
  let vessel;
  try {
    globalThis.document = { createElement: () => ({ getContext: () => context }) };
    globalThis.matchMedia = () => ({ matches: false });
    vessel = createNativeWorldShip(new Object3D());
    const dock = [108, 100];
    let elapsedMs = 0, from = dock;
    for (const to of [base.ship, base.shipReturn, base.ship, dock]) {
      const { x, y, facing, sailing } = map.route({ x: from[0], y: from[1] }, { x: to[0], y: to[1] });
      assert.deepEqual([x, y, sailing], [...to, to !== dock]);
      const seat = vessel.update({ x, y, yWorld: terrain.heightAt(x, y), direction: facing,
        moving: true, sailing, elapsedMs: elapsedMs += 100 });
      assert.equal(vessel.ship.visible, sailing);
      if (sailing) {
        assert.ok(seat.every(Number.isFinite) && Math.hypot(x - seat[0], y - seat[2]) < 2);
        assert.deepEqual([vessel.ship.position[0], vessel.ship.position[2]], [x, y]);
      } else {
        assert.equal(seat, undefined);
        assert.equal(vessel.wake.visible, false);
      }
      from = to;
    }
  } finally {
    vessel?.dispose();
    for (const [name, descriptor] of globals) {
      if (descriptor) Object.defineProperty(globalThis, name, descriptor);
      else delete globalThis[name];
    }
  }
}

const surface = terrainChecks();
coastChecks(surface);
shipChecks(surface.terrain);
await sceneChecks();

// Generated once from f35ed3d0 using --original. Never derive these references
// from the candidate map, its render output or its archive checksum.
const baseline = {
  start: 'aa2f1a4f3e33f2c40fd410bed08c77181357ad29c78776b789151c57fef9a6e6',
  anchors: 'cee28615d4b673c0a55f3156bd75cc4ea6d905a64679068937faa11a5edc169a',
  water: '0fd5cc06020f25437b527e3ef72bc19dcab4381d3819f516c596421abb7cd0c2',
  walk: 'dbe2d237aa0b5f518134bd148764fa14cc2706bbafac3925550a999dc573d29b',
  sites: 'e0da59a1ca4f16998ba667367c80b93f41e55f884236dacceee05793eebbd8f0',
  crossings: 'e644aa69189bd0edb76cb624236dcef2bbb9041a1915b191477d89322788a52e',
  scenes: '743e1fa2657f1494454be41ba4f8adac345bbf2f2d7629362b85096ea10d82f1',
  events: '4a817f1ec9b5ec1504594db39c952825bc15c21e2686118daed3cafcefa04d02',
  passages: 'f21d215445612ff452f914a2a7e31a0a9018b4e50d051e7a561e23d653ef9762',
  routes: 'b0f75e4176e094c2c81882b11d899be59e7181a5fa315a7f10d888ffdd1672a1',
};
assert.deepEqual(signatures, baseline, 'World semantics differ from ' + revision);
console.log(JSON.stringify({ verified: original ? revision : 'working-tree', baseline: revision, counts, signatures }, null, 2));
