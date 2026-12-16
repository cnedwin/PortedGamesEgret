import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { FOOTPRINTS, landAt } from '../src/sim/land.mjs';
import { HEX_H, HEX_W } from '../src/sim/hexgrid.mjs';
import { FAIR_DAYS, FAIR_KINDS, fairInvite, fairQuote, processFair, signFair } from '../src/sim/fair.mjs';

const { createGame } = await import('../src/sim/world.mjs');
const { Scene3D } = await import('@egret/engine/world3d');
const { createFairCaravan } = await import('../src/view3d/fair-caravan.mjs');
const start = () => createGame({ seed: 7, command: false });
const camera = (id = 'qiao', d = 30) => ({ x: FOOTPRINTS[id].x, z: FOOTPRINTS[id].z, d });
function setup(t, quality = 'low') {
  const scene = new Scene3D();
  const caravan = createFairCaravan({ scene, app: { quality } });
  t.after(() => caravan.dispose());
  return { scene, caravan };
}

test('an idle or distant fair has no draws, and the same unpickable mesh returns after a battle or tour', (t) => {
  const { scene, caravan } = setup(t);
  const s = start();
  caravan.update(null, camera());
  caravan.update(s, camera());
  assert(signFair(s, 'qiao', 'buy').ok);
  const before = structuredClone(s);
  caravan.update(s, camera(), true);
  caravan.update(s, camera('qiao', 155));
  caravan.update(s, camera('chen'));
  assert.equal(scene.children.length, 0);
  caravan.update(s, camera());
  const m = scene.children[0];
  assert(m.visible && !m.castShadow && !m.pickable);
  for (const [view, hidden] of [
    [camera(), true],
    [camera('qiao', 100), false],
    [camera('chen'), false]
  ]) {
    caravan.update(s, view, hidden);
    assert(!m.visible);
    caravan.update(s, camera());
    assert.equal(scene.children.length, 1);
    assert.equal(scene.children[0], m);
    assert(m.visible);
  }
  // Portrait City framing can exceed normal campaign detail distance.
  const tour = { kind: 'tour', id: 'qiao', frame: 0 };
  caravan.update(s, camera('qiao', 155), false, tour);
  assert(m.visible);
  caravan.update(s, camera(), false, { ...tour, frame: 2 });
  assert(!m.visible);
  caravan.update(s, camera(), false, { ...tour, id: 'chen' });
  assert(!m.visible);
  caravan.update(s, camera(), false, { ...tour, frame: 1 });
  assert(m.visible);
  caravan.update(s, camera(), true, tour);
  assert(!m.visible);
  assert.deepEqual(s, before);
  caravan.dispose();
  caravan.dispose();
  caravan.update(s, camera());
  assert.equal(scene.children.length, 0);
  assert(m.geometry.isDisposed && m.material.isDisposed);
});

test('the three local dyes and an invited guild have distinct colours, even across a same-town save switch', (t) => {
  const { scene, caravan } = setup(t, 'high');
  const palettes = [];
  let previous;
  function check(s, kind, guild) {
    caravan.update(s, camera());
    const mesh = scene.children[0];
    assert.equal(scene.children.length, 1);
    assert.deepEqual(mesh.userData, { landscape: 'fair-caravan', city: 'qiao', kind, guild });
    assert(mesh.visible && !mesh.pickable && mesh.castShadow);
    assert(mesh.geometry.drawCount / 3 < 2000);
    const colors = mesh.geometry.getAttribute('color').data;
    assert(colors.every(Number.isFinite));
    const pigments = new Set();
    for (let i = 0; i < colors.length; i += 3) pigments.add(colors.subarray(i, i + 3).join(','));
    for (const other of palettes) assert.notDeepEqual(pigments, other);
    palettes.push(pigments);
    if (previous) assert(previous.geometry.isDisposed && previous.material.isDisposed);
    previous = mesh;
  }
  for (const kind of FAIR_KINDS) {
    const s = start();
    assert(signFair(s, 'qiao', kind).ok);
    check(s, kind, false);
  }
  const s = start(),
    kind = FAIR_KINDS.at(-1);
  assert(signFair(s, 'qiao', fairQuote(s, 'qiao', 'buy').wanted).ok);
  s.day += FAIR_DAYS;
  processFair(s);
  s.day = fairInvite(s).start;
  assert(signFair(s, 'qiao', kind, 'pengcheng').ok);
  check(s, kind, true);
});

test('payment, a cut route, capture, player elimination and leaving a campaign reclaim hidden geometry', (t) => {
  const { scene, caravan } = setup(t);
  for (const ending of ['paid', 'half', 'lost', 'defeat', 'over', 'exit']) {
    const s = start();
    assert(signFair(s, 'qiao', 'sell').ok);
    caravan.update(s, camera());
    const m = scene.children[0];
    if (ending === 'lost') s.nodes.qiao.owner = null;
    if (ending === 'half') s.armies.fake = { besieging: 'qiao', troops: 1 };
    if (ending === 'paid' || ending === 'half') {
      s.day += FAIR_DAYS;
      processFair(s);
      assert.equal(s.fair.records[0].outcome, ending);
    }
    if (ending === 'defeat') s.factions[s.player].alive = false;
    if (ending === 'over') s.over = true;
    caravan.update(ending === 'exit' ? null : s, camera(), true);
    assert.equal(scene.children.length, 0, ending);
    assert(m.geometry.isDisposed && m.material.isDisposed, ending);
    if (ending === 'lost') {
      processFair(s);
      s.nodes.qiao.owner = s.player;
      caravan.update(s, camera());
      assert.equal(scene.children.length, 0);
    }
  }
});

test('all 76 south-gate stalls fit on dry ground outside the rampart and clear the gateway', (t) => {
  const { scene, caravan } = setup(t);
  const s = start();
  assert(signFair(s, 'qiao', 'buy').ok);
  const cities = Object.values(FOOTPRINTS).filter((f) => f.kind === 'city');
  assert.equal(cities.length, 76);
  for (const f of cities) {
    // Reuse the pending charter to test each physical footprint without taking cities in the campaign.
    s.nodes[f.id].owner = s.player;
    s.fair.records[0].place = f.id;
    caravan.update(s, camera(f.id));
    assert.equal(scene.children.length, 1);
    const m = scene.children[0];
    assert(m.visible && m.userData.city === f.id);
    const [x, y, z] = m.position,
      [sx, sy, sz] = m.scale;
    const [x0, y0, z0, x1, , z1] = m.geometry.boundingBox;
    const side = Math.sign(x - f.x);
    for (const end of [x0, x1]) {
      const clearance = (x + end * sx - f.x) * side;
      assert(clearance > 1.35 && clearance < (f.a - 0.25) * HEX_W - 1.2, f.id);
    }
    assert(z + z0 * sz > f.z + f.b * HEX_H + 0.62, f.id);
    for (const dx of [x0, 0, x1])
      for (const dz of [z0, 0, z1]) {
        const ground = landAt(x + dx * sx, z + dz * sz, {});
        assert(!ground.water && ground.height > y + y0 * sy && ground.height < y + 0.02 * sy, f.id);
      }
  }
});
