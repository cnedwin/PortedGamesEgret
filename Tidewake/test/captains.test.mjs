import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, makeShip, stepVoyage } from '../src/sim/naval.mjs';
import { muster } from '../src/sim/strait.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { obscured } from '../src/sim/seamanship.mjs';
import { enemyOrders } from '../src/sim/captains.mjs';

function engagement(kind = 'sloop', role = 'hunter') {
  const v = createVoyage([{ kind: 'brig' }], 7, 'trade');
  const ship = makeShip({ kind }, 1, 1);
  Object.assign(v, { wind: 0.5, t: 8, strait: true, reefs: [] });
  Object.assign(ship, { role, x: 20, z: 0, sail: 0.6, speed: 2, left: 0, right: 0 });
  v.ships.push(ship);
  const target = v.ships[0];
  target.speed = 2.8;
  return { v, ship, target };
}

test('captains issue deterministic helm orders, without reading controls or changing physics', () => {
  const { v, ship, target } = engagement();
  const before = structuredClone(v);
  const orders = enemyOrders(v, ship);
  assert.deepEqual(v, before);
  for (const key of ['input', 'pointer', 'rudder', 'left', 'right', 'fire', 'aim']) {
    Object.defineProperty(target, key, { get() { throw Error(key); } });
  }
  assert.deepEqual(enemyOrders(v, ship), orders);
  assert.equal(orders.mode, 'flank');
  assert.equal(orders.ammo, 'chain');
  assert.equal(orders.hold, false);
  target.sailHp = 0.2;
  assert.equal(enemyOrders(v, ship).ammo, 'solid');
});

test('only a visible hostile round on a crossing course triggers a dodge', () => {
  const { v, ship } = engagement();
  const shot = { enemy: false, yaw: Math.PI / 2, x: 2, z: 0, traveled: 2, range: 39, ammo: 'solid' };
  v.shots.push(shot);
  const normal = enemyOrders(v, ship);
  assert.notEqual(normal.mode, 'evade');
  Object.assign(shot, { x: 8, traveled: 8 });
  const dodge = enemyOrders(v, ship);
  assert.equal(dodge.mode, 'evade');
  assert.notEqual(dodge.steer, normal.steer);
  shot.z = -2;
  assert.ok(enemyOrders(v, ship).sail < 0, 'reef when the ball crosses the bow');
  shot.z = 2;
  assert.ok(enemyOrders(v, ship).sail > 0, 'accelerate past a shot astern');
  for (const miss of [{ enemy: true }, { z: 12 }, { yaw: -Math.PI / 2 }, { range: 11 }]) {
    v.shots[0] = { ...shot, ...miss };
    assert.notEqual(enemyOrders(v, ship).mode, 'evade');
  }
});

test('a committed lob can graze, miss after a dodge, or still hit amidships', () => {
  // Two copies of a real shot. Only the lookout's view differs.
  function replay(z, visible) {
    const { v, ship, target } = engagement();
    const sim = createVoyage([{ kind: 'sloop' }]);
    sim.wind = v.wind;
    const [helm, source] = sim.ships;
    Object.assign(helm, { x: 15, speed: 3.2, sail: 0.8 });
    Object.assign(source, { x: -18, z });
    Object.assign(target, { x: source.x, z });
    sim.shots.push({
      x: -16, z, y: 1.3, yaw: Math.PI / 2, traveled: 2, muzzle: 2, range: 35,
      ammo: 'solid', enemy: true, manual: true, side: 1, shipIndex: 1,
    });
    for (let i = 0; i < 120 && sim.shots.length; i++) {
      Object.assign(ship, helm, { index: 1, enemy: true, role: 'hunter' });
      if (visible) v.shots[0] = { ...sim.shots[0], enemy: false };
      stepVoyage(sim, enemyOrders(v, ship));
      v.wind = sim.wind;
    }
    return sim.events.find((e) => e.type === 'hit' || e.type === 'splash')?.type;
  }
  assert.equal(replay(-7.5, false), 'hit');
  assert.equal(replay(-7.5, true), 'splash');
  assert.equal(replay(-4, true), 'hit');
});

test('fast hulls vary speed between volleys and make room to recover without free repairs', () => {
  const { v, ship } = engagement();
  ship.left = 3.8;
  const feint = enemyOrders(v, ship);
  assert.equal(feint.mode, 'feint');
  assert.ok(feint.sail < 0);
  ship.left = 1.8;
  assert.ok(enemyOrders(v, ship).sail > feint.sail);
  ship.hp = 20;
  const retreat = enemyOrders(v, ship);
  assert.equal(retreat.mode, 'withdraw');
  assert.ok(retreat.steer > 0 && retreat.sail > 0);
  assert.equal(ship.hp, 20);
  ship.left = 0;
  assert.notEqual(enemyOrders(v, ship).mode, 'withdraw');
});

test('a guard staggers its shot, screens a wounded line ship and fights on after its loss', () => {
  const { v, ship: line } = engagement('galleon', 'line');
  line.mods.push('heavy');
  assert.equal(enemyOrders(v, line).ammo, 'heavy');
  const guard = makeShip({ kind: 'brig' }, 2, -1);
  Object.assign(guard, { role: 'guard', x: -20, z: 0, left: 0, right: 0 });
  v.ships.push(guard);
  const ready = enemyOrders(v, guard);
  assert.equal(ready.mode, 'screen');
  line.left = line.reload;
  assert.equal(enemyOrders(v, guard).hold, true);
  line.left -= 1.5;
  assert.equal(enemyOrders(v, guard).hold, false);
  guard.right = 1.8;
  const pinch = enemyOrders(v, guard);
  line.hp = 15;
  assert.ok(enemyOrders(v, guard).steer > pinch.steer);
  line.hp = 0;
  assert.notEqual(enemyOrders(v, guard).mode, 'screen');
});

test('privateers, heavy ships, elites and Black Sail use different plans', () => {
  const { v, ship } = engagement('brig', undefined);
  Object.assign(ship, { role: undefined, privateer: true, x: 13 });
  assert.equal(enemyOrders(v, ship).ammo, 'grape');
  Object.assign(ship, { privateer: false, elite: true, x: 24 });
  assert.equal(enemyOrders(v, ship).ammo, 'chain');
  Object.assign(ship, { elite: false, kind: 'spanish', mods: ['heavy'] });
  assert.equal(enemyOrders(v, ship).mode, 'line');
  Object.assign(ship, { boss: true, salvos: 0 });
  assert.equal(enemyOrders(v, ship).ammo, 'chain');
  ship.salvos++;
  assert.equal(enemyOrders(v, ship).ammo, 'solid');
  ship.phase2 = true;
  const rage = enemyOrders(v, ship);
  assert.equal(rage.mode, 'rage');
  assert.equal(rage.ammo, 'heavy');
  assert.equal(ship.salvos, 1);
});

test('a disengaged roaming ship does not chase the player across the ocean', () => {
  const { v, ship } = engagement();
  Object.assign(v, { strait: false, roam: { blocks: [] } });
  ship.x = 81;
  const orders = enemyOrders(v, ship);
  assert.equal(orders.mode, 'break');
  assert.equal(orders.hold, true);
  assert.equal(orders.sail, -1);
});

// Feed the orders through the same stepVoyage helm as a human skipper.
function reach(kind, role, x, z, yaw, tx, tz, wind) {
  const { v, ship, target } = engagement(kind, role);
  v.wind = wind;
  Object.assign(ship, { x, z, yaw, flank: Math.sign(x), speed: yaw ? 0 : 2 });
  Object.assign(target, { x: tx, z: tz, speed: 0 });
  const rock = { x: -8, z: -31, r: 5 };
  v.reefs = [rock, { x: 20, z: -55, r: 6 }, { x: -23, z: -101, r: 6 }, { x: 8, z: -113, r: 4 }];
  const sim = createVoyage([{ kind }], 7, 'trade');
  sim.wind = v.wind;
  const helm = sim.ships[0];
  Object.assign(helm, { x, z, yaw, speed: ship.speed, sail: ship.sail });
  let avoided = false;
  for (let i = 0; i < 60 * 50; i++) {
    const orders = enemyOrders(v, ship);
    avoided ||= orders.mode === 'reef';
    assert.ok(Math.abs(orders.steer) <= 1 && Math.abs(orders.sail) <= 1);
    stepVoyage(sim, orders);
    v.wind = sim.wind;
    v.t = sim.t;
    for (const key of ['x', 'z', 'speed', 'sail', 'yaw', 'turnRate', 'windFactor']) ship[key] = helm[key];
    for (const reef of v.reefs) {
      assert.ok(Math.hypot(ship.x - reef.x, ship.z - reef.z) > reef.r + ship.length / 2, 'bow clearance');
    }
    const bearing = Math.atan2(tx - ship.x, ship.z - tz);
    const clear = !obscured(v, ship.x, ship.z, tx, tz);
    const across = Math.abs(Math.cos(bearing - ship.yaw)) < Math.sin(ship.assist);
    if (clear && across && Math.hypot(ship.x - tx, ship.z - tz) < 38) return avoided;
  }
  assert.fail('failed to bring guns to bear under sail');
}

test('a helm under sail steers around an intervening reef to reach cannon range', () => {
  assert.ok(reach('sloop', 'hunter', -8, -12, 0, -8, -80, 0.5));
});

test('a line ship tacks away from the wall and gets a broadside upwind', () => {
  for (const wind of [-0.87, -0.4, 0, 0.4, 0.87]) reach('galleon', 'line', -19, -65, Math.PI, 0, -22, wind);
});

test('a captain leaves a blocked firing lane even before coming close to the reef', () => {
  const { v, ship } = engagement();
  ship.x = 28;
  const open = enemyOrders(v, ship);
  v.reefs.push({ x: 7.5, z: 0, r: 2 });
  const blocked = enemyOrders(v, ship);
  assert.equal(blocked.mode, 'reef');
  assert.ok(blocked.steer < open.steer && blocked.sail > open.sail);
});

test('the strait hunter gives the player a first exchange before cutting sails', () => {
  const v = createVoyage([{ kind: 'sloop' }], 7, 'escort');
  v.weather = createWeather(7, 'fair');
  muster(v);
  const hunter = v.ships.find((s) => s.role === 'hunter');
  for (let i = 0; i < 7 * 60; i++) {
    stepVoyage(v, { sail: 1 });
    const fired = v.events.find((e) => e.type === 'fire' && e.shipIndex === hunter.index);
    if (fired) {
      assert.equal(fired.ammo, 'solid');
      return;
    }
  }
  assert.fail('the hunter missed its opening pass');
});
