import '../vendor/node-register.mjs';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { UNITS } from '../src/data/battle.mjs';

const { Scene3D } = await import('@egret/engine/world3d');
const { createTroops, figureOf, battleFigureOf } = await import('../src/view3d/troops.mjs');

function company(quality) {
  const scene = new Scene3D();
  const troops = createTroops(scene, { quality, capacity: 36 });
  function place(kind, { phase = 0, travel = 0, yaw = 0, leader = null, lean = 0 } = {}) {
    troops.begin();
    troops.add(kind, 10, 2, 4, yaw, [0.12, 0.67, 0.5], lean, 1.7, phase, travel, leader);
    troops.end();
    return scene.children.filter((mesh) => mesh.visible);
  }
  return { scene, troops, place };
}

const total = (meshes) => meshes.reduce((n, m) => n + (m.count * m.geometry.drawCount) / 3, 0);

test('battle variants keep strategic spacing categories and the full roster has finite geometry', () => {
  assert.deepEqual(['heavycav', 'baima', 'elephant', 'louchuan'].map(figureOf), ['horse', 'horsebow', 'horse', 'boat']);
  assert.deepEqual(['heavycav', 'baima', 'elephant', 'louchuan'].map(battleFigureOf), ['heavyhorse', 'whitehorse', 'elephant', 'louchuan']);
  for (const quality of ['low', 'high']) {
    const { scene, place } = company(quality);
    const kinds = new Set([...Object.keys(UNITS).map(battleFigureOf), 'spear-braced', 'bow-loose', 'standard']);
    for (const kind of kinds) {
      const meshes = place(kind);
      assert(meshes.length >= 2, kind);
      for (const mesh of meshes) {
        assert(mesh.count > 0 && mesh.count <= mesh.capacity);
        assert.equal(mesh.pickable, false);
        assert.equal(mesh.castShadow, quality !== 'low' && mesh.name !== 'troops-contact-plain');
        for (const name of ['position', 'normal', 'color']) {
          const values = mesh.geometry.getAttribute(name).data;
          assert(values.length > 0 && values.every(Number.isFinite), mesh.name + ' ' + name);
        }
        assert(mesh.instanceMatrices.every(Number.isFinite));
      }
    }
    const objects = scene.children.length;
    for (const kind of kinds) place(kind);
    assert.equal(scene.children.length, objects, 'no object churn on a second pass');
  }
});

test('indexed soldier, head, jointed boots and contact patch stay within their per-quality mesh budgets', () => {
  const low = company('low'),
    high = company('high');
  for (const kind of [
    'spear',
    'spear-braced',
    'sword',
    'bow',
    'bow-loose',
    'halberd',
    'horse',
    'horsebow',
    'heavyhorse',
    'whitehorse',
    'elephant'
  ]) {
    const foot = ['spear', 'spear-braced', 'sword', 'bow', 'bow-loose', 'halberd'].includes(kind);
    const lite = total(low.place(kind)),
      full = total(high.place(kind));
    assert(lite < full && lite <= (foot ? 860 : 1250), kind + ' low ' + lite);
    assert(full <= (foot ? 1650 : 1900), kind + ' high ' + full);
  }
});

test('the seated and standing commander replace the ranker head, with a separate pinned mantle', () => {
  const { scene, troops } = company('high');
  for (const [kind, chief] of [
    ['spear', 'guanyu'],
    ['horsebow', 'huangzhong']
  ]) {
    const pose = (wind) => {
      troops.begin();
      troops.add(kind, 0, 0, 0, 0.1, [0.07, 0.41, 0.11], 0.15, 1.7, 0.43, 0, chief, wind);
      troops.end();
      const active = scene.children.filter((m) => m.visible);
      assert(!active.some((m) => /troops-(helm|topknot)-/.test(m.name)), 'no doubled face');
      const matrix = (key) => active.find((m) => m.name === 'troops-' + key + '-plain').instanceMatrices.slice(0, 16);
      assert(total(active) < 3400);
      return { head: matrix(chief), cloth: matrix('mantle') };
    };
    const start = pose(-0.7),
      end = pose(0.7);
    assert.deepEqual(start.head, end.head);
    assert.deepEqual(start.cloth.slice(12), end.cloth.slice(12));
    assert.notDeepEqual(start.cloth.slice(0, 12), end.cloth.slice(0, 12));
  }
});

test('a folded field standard animates from a fixed bind pose in shared batches and can settle', () => {
  const { scene, troops } = company('high');
  const pose = (t) => {
    troops.begin();
    for (let i = 0; i < 4; i++) troops.add('standard', i, 0, 0, 0.2, [0.2, 0.4, 0.1], 0, 1, t);
    troops.end();
    assert.equal(scene.children.length, 2);
    assert(scene.children.every((m) => m.count === 4));
    return scene.getObjectByName('troops-standard-plain').geometry.getAttribute('position');
  };
  const first = pose(0),
    original = first.data.slice(),
    start = first.version;
  const second = pose(0.6);
  assert.equal(second.version, start + 1, 'one mesh refresh across all flags');
  assert.notDeepEqual(original, second.data);
  assert.deepEqual(original.slice(0, 36), second.data.slice(0, 36), 'pole stays fixed');
  assert.equal(pose(0.601).version, start + 1);
  assert.deepEqual(pose(0).data, original);
});

test('a complete Nanpi infantry display uses bounded triangle and submission counts', () => {
  for (const quality of ['high', 'low']) {
    const scene = new Scene3D(),
      troops = createTroops(scene, { quality, capacity: 96 });
    troops.begin();
    const tint = [0.13, 0.37, 0.2];
    for (const [kind, n, chief] of [
      ['spear', 16, 'guanyu'],
      ['bow', 16, 'huangzhong'],
      ['bow', 15, 'yuanshao'],
      ['sword', 16, 'qianzhao'],
      ['sword', 4, null]
    ]) {
      for (let i = 0; i < n; i++) troops.add(kind, i, 0, 0, 0, tint, 0.05, 1.7, i, 0, i === 0 ? chief : null);
    }
    for (let i = 0; i < 5; i++) troops.add('standard', i, 0, 0, 0, tint);
    for (const kind of ['ram-frame', 'ram-beam']) troops.add(kind, 0, 0, 0, 0, tint);
    troops.end();
    const active = scene.children.filter((m) => m.visible);
    assert.equal(active.find((m) => m.name === 'troops-boot-plain').count, 134);
    assert(active.length <= 22, active.length + ' visible batches');
    assert(total(active) <= (quality === 'low' ? 70000 : 122000), quality + ' ' + total(active));
  }
});

test('each walking or trotting pose keeps the support side on the terrain while lifting the returning feet', () => {
  for (const quality of ['high', 'low']) {
    const { place } = company(quality);
    for (const kind of ['spear', 'horse', 'elephant']) {
      let lift = 0;
      for (let i = 0; i < 24; i++) {
        const active = place(kind, { yaw: 1.23, lean: 0.16, travel: 1, phase: (i * Math.PI) / 12 });
        const leg = active.find((m) => /-(boot|fetlock|elephant-leg)-plain$/.test(m.name));
        const contacts = [];
        for (let n = 0; n < leg.count; n++) {
          const pos = leg.geometry.getAttribute('position').data,
            matrix = leg.instanceMatrices,
            o = n * 16;
          let y = Infinity;
          for (let k = 0; k < pos.length; k += 3)
            y = Math.min(y, pos[k] * matrix[o + 1] + pos[k + 1] * matrix[o + 5] + pos[k + 2] * matrix[o + 9] + matrix[o + 13]);
          contacts.push(y);
        }
        assert(Math.abs(Math.min(...contacts) - 2) < 1e-5, kind + ' ' + quality + ' ' + i + ' ' + contacts);
        assert(contacts.every((v) => v >= 2 - 1e-5));
        if (kind !== 'spear') {
          assert(Math.abs(contacts[0] - contacts[3]) < 1e-5);
          assert(Math.abs(contacts[1] - contacts[2]) < 1e-5);
        }
        lift = Math.max(lift, Math.max(...contacts) - 2);
      }
      assert(lift > 0.04, kind + ' has a swing phase');
    }
  }
});

test('regalia follows the same pose and switches off when the formation leaves', () => {
  const { scene, place, troops } = company('high');
  for (const leader of ['guanyu', 'huangzhong', 'qianzhao']) {
    const active = place('spear-braced', { leader, phase: 1.32, travel: 1, lean: 0.17, yaw: 1.1 });
    const chest = active.find((m) => m.name === 'troops-spear-braced-plain');
    const dress = active.find((m) => m.name === 'troops-' + (leader === 'qianzhao' ? 'commander' : leader) + '-plain');
    assert.deepEqual(dress.instanceMatrices.slice(0, 16), chest.instanceMatrices.slice(0, 16));
    assert.equal(active.find((m) => m.name === 'troops-boot-plain').count, 2);
    assert.equal(active.find((m) => m.name === 'troops-contact-plain').count, 1);
  }
  troops.begin();
  troops.end();
  assert(scene.children.every((m) => !m.visible && m.count === 0));
});

test('march dust uses one bounded stream, settles, clears immediately under reduced motion and is removed on exit', async () => {
  const { createSiegeAir } = await import('../src/view3d/siege-air.mjs');
  const camera = { quaternion: [0, 0, 0, 1] };
  for (const low of [true, false]) {
    const scene = new Scene3D(),
      sand = createSiegeAir(scene, undefined, 3, low);
    const mesh = scene.getObjectByName('battle-sunset-dust');
    sand.trail(3, 0, 4, Math.PI / 2, false);
    sand.frame(0.012, camera, false);
    const x = mesh.instanceMatrices[12];
    assert.equal(mesh.count, low ? 2 : 4);
    sand.frame(0.12, camera, false);
    assert(mesh.instanceMatrices[12] < x, 'wind carries the dust west');
    sand.frame(2, camera, false);
    assert.equal(mesh.count, 0);
    for (let i = 0; i < 50; i++) sand.impact({ x: 4, y: 0, z: 3 }, true);
    sand.frame(0.012, camera, false);
    assert.equal(mesh.count, low ? 36 : 80);
    assert.equal(scene.children.length, 1);
    assert.equal(mesh.pickable, false);
    assert(mesh.instanceMatrices.every(Number.isFinite));
    sand.frame(0, camera, true);
    sand.frame(0.012, camera, false);
    assert.equal(mesh.count, 0);
    sand.dispose();
    assert.equal(scene.children.length, 0);
    assert(mesh.geometry.isDisposed && mesh.material.isDisposed);
  }
});

test('city gate leaves and dust share a centred portal, including oblique approaches', async () => {
  const { createPortal, portalFrame } = await import('../src/view3d/siege-portal.mjs');
  const { HEX_H, HEX_W } = await import('../src/sim/hexgrid.mjs');
  const city = Object.freeze({ x: 70, z: 20, level: 1.6, a: 3, b: 2 });
  for (const sign of [-1, 1]) {
    const south = portalFrame(city, Object.freeze({ x: city.x - 3, z: city.z + sign * HEX_H * 2 }));
    const east = portalFrame(city, { x: city.x + sign * HEX_W * 3, z: city.z + 1 });
    assert.equal(south.x, city.x);
    assert.equal(east.z, city.z);
    assert.equal(Math.cos(south.yaw), sign);
    assert.equal(Math.sin(east.yaw), sign);
    const scene = new Scene3D(),
      portal = createPortal(scene, south);
    const root = scene.getObjectByName('battle-siege-gate');
    assert(root && root.children.length === 3);
    const [left, right, arch] = root.children;
    assert(left.position[0] < 0 && right.position[0] > 0);
    portal.pose(1, 0);
    assert(left.quaternion[0] > 0.66 && right.quaternion[0] > 0.66);
    assert.equal(arch.quaternion[0], 0);
    portal.destroy();
    assert.equal(scene.children.length, 0);
    assert(root.children.every((m) => m.geometry.isDisposed && m.material.isDisposed));
  }
});

test('every knee remains joined to its own moving thigh through stops, turns and full strides', async () => {
  const { HIP, KNEE } = await import('../src/view3d/figure-company.mjs');
  for (const quality of ['low', 'high']) {
    const { place } = company(quality);
    let min = Infinity,
      max = -Infinity;
    for (const travel of [0, 0.5, 1]) {
      for (let i = 0; i < 24; i++) {
        const active = place('spear', { phase: (i * Math.PI) / 12, yaw: 0.5 * i, travel, lean: 0.14 });
        const matrices = (name) => active.find((m) => m.name === 'troops-' + name + '-plain').instanceMatrices;
        const thigh = matrices('thigh'),
          boot = matrices('boot');
        for (const j of [0, 16]) {
          for (let axis = 0; axis < 3; axis++) {
            const knee = thigh[j + 12 + axis] + (KNEE - HIP) * thigh[j + 4 + axis];
            assert(Math.abs(knee - boot[j + 12 + axis]) < 2e-6, 'unbroken joint in world space');
          }
          const dot = [4, 5, 6].reduce((v, k) => v + thigh[j + k] * boot[j + k], 0);
          const norm = (a) => Math.hypot(...a.slice(j + 4, j + 7));
          const cosine = dot / (norm(boot) * norm(thigh));
          min = Math.min(min, cosine);
          max = Math.max(max, cosine);
        }
      }
    }
    assert(min < 0.5 && max > 0.94, 'a bent recovery knee and an extended support leg');
  }
});

test('officers retain distinct mantle dyes in a shared stream with local mipmapped fabric and metal', () => {
  const { scene, troops } = company('high');
  troops.begin();
  for (const [i, leader] of ['guanyu', 'huangzhong', 'yuanshao'].entries()) {
    troops.add(i ? 'bow' : 'spear', i, 0, 0, 0, [0.12, 0.6, 0.29], 0, 1, 0, 0, leader);
  }
  troops.end();
  const cape = scene.getObjectByName('troops-mantle-plain');
  assert.equal(cape.count, 3);
  assert.equal(new Set([0, 3, 6].map((i) => cape.instanceColors[i])).size, 3);
  const armour = scene.getObjectByName('troops-spear-plain').material;
  assert.equal(armour.map, cape.material.map);
  assert.equal(armour.metallicRoughnessMap, scene.getObjectByName('troops-huangzhong-plain').material.metallicRoughnessMap);
  for (const texture of [armour.map, armour.metallicRoughnessMap]) {
    assert.equal(texture.mipmaps, true);
    assert(texture.source.data.byteLength <= 65536);
  }
  for (const mesh of scene.children.filter((m) => m.material.map)) {
    const uv = mesh.geometry.getAttribute('uv');
    assert.equal(uv.count, mesh.geometry.getAttribute('position').count);
    assert(uv.data.every(Number.isFinite));
  }
});

test('formation slot defines complexion and headdress independently of stride and gaze', () => {
  const { scene, troops } = company('low');
  const uniform = (phase) => {
    troops.begin();
    for (const [i, seed] of [0, 1.75, 7.71].entries()) {
      troops.add('bow', i, 0, 0, 0, [0.12, 0.6, 0.29], 0, 1, phase, 1, null, 0, Math.sin(phase) * 0.15, seed);
    }
    troops.end();
    const helmets = scene.getObjectByName('troops-helm-plain').count;
    const knots = scene.getObjectByName('troops-topknot-plain').count;
    const tones = scene.getObjectByName('troops-bow-plain').instanceColors.slice(0, 9);
    assert.equal(helmets + knots, 3);
    assert(helmets && knots);
    assert.notEqual(tones[0], tones[3]);
    return { helmets, knots, tones };
  };
  assert.deepEqual(uniform(0), uniform(2.3));
});

test('The four wheels share the vehicle finish, roll about fixed centres and add no per-frame geometry',()=>{
  for(const q of ['high','low']){
    const {place}=company(q);
    const first=place('ram-frame'),wheel=first.find(m=>m.name==='troops-ram-wheel-plain');
    const frame=first.find(m=>m.name==='troops-ram-frame-plain');
    assert.equal(wheel.count,4);
    assert.ok(frame.material.map&&frame.material.metallicRoughnessMap);
    assert.equal(wheel.material,frame.material);
    for(const m of [frame,wheel]){
      const uv=m.geometry.getAttribute('uv').data;
      assert.ok(uv.every(Number.isFinite));
      assert.ok(uv.every((n,i)=>!(i%2)||n>0&&n<1));
    }
    const before=wheel.instanceMatrices.slice(0,64);
    place('ram-frame',{phase:1.1});
    for(let i=0;i<64;i+=16){
      assert.notDeepEqual(wheel.instanceMatrices.slice(i,i+12),before.slice(i,i+12));
      assert.deepEqual(wheel.instanceMatrices.slice(i+12,i+16),before.slice(i+12,i+16));
    }
    place('ram-frame');assert.deepEqual(wheel.instanceMatrices.slice(0,64),before);
  }
});
