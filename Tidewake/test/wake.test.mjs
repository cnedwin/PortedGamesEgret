import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { createWakes } from '../src/view/wake.mjs';

const course = () => createVoyage([{ kind: 'sloop', mods: ['canvas'] }], 7, 'trade');
function rig() {
  const patches = [];
  const water = { heightAt: (x, z) => Math.sin(x * 0.2 + z * 0.1) * 0.12 };
  const draw = createWakes(water, (x, y, z, dx, dz, l, w, color, alpha, rise = 0, tilt = 0) => {
    patches.push({ x, y, z, dx, dz, l, w, color, alpha, rise, tilt });
  });
  return (voyage, harbor = false, port = 0) => {
    patches.length = 0;
    draw(voyage, harbor, port);
    return patches.filter((p) => p.color !== 3);
  };
}
function turn(step) {
  const v = course(),
    draw = rig();
  v.wind = 0.58;
  draw(v);
  for (let i = 0; i < 468; i++) {
    stepVoyage(v, { steer: i >= 312 && i < 435 ? 0.93 : 0, sail: 1 });
    if ((i + 1) % step === 0) draw(v);
  }
  return { v, draw };
}

test('a quarter turn leaves the old leg in world space at both 60 and 10 Hz', () => {
  const high = turn(1),
    low = turn(6);
  const a = high.draw(high.v),
    b = low.draw(low.v);
  assert.ok(high.v.ships[0].yaw > 1.5);
  assert.ok(a.some((p) => Math.abs(p.x) < 0.5 && p.z > -15 && p.dz < -0.99));
  assert.ok(a.some((p) => p.dx > 0.95 && p.z < -22));
  assert.equal(a.length, b.length);
  for (let i = 0; i < a.length; i++) {
    assert.ok(Math.hypot(a[i].x - b[i].x, a[i].z - b[i].z) < 0.025);
    assert.ok(Math.abs(a[i].alpha - b[i].alpha) < 0.01);
  }
  assert.deepEqual(high.draw(high.v), a, 'pause does not emit new particles');
});

test('wave fronts separate and fade after stopping, and sunk ships cannot restart them', () => {
  const v = course(),
    s = v.ships[0],
    draw = rig();
  s.speed = 4;
  draw(v);
  v.t = 0.125;
  s.z = -0.5;
  draw(v);
  s.speed = 0;
  const distance = (ps) => Math.max(...ps.map((p) => Math.abs(p.x)));
  const intensity = (ps) => ps.reduce((sum, p) => sum + p.alpha, 0);
  const first = draw(v);
  v.t = 1.125;
  const later = draw(v);
  assert.ok(distance(later) > distance(first) + 0.6);
  assert.ok(intensity(later) < intensity(first));
  s.hp = 0;
  v.t = 2;
  assert.ok(draw(v).length > 0);
  for (const t of [4, 10, 80]) {
    v.t = t;
    assert.deepEqual(draw(v), []);
  }
});

test('spray rises at the moving bow, but neither mooring nor a fresh ship inherits foam', () => {
  const { v, draw } = turn(4),
    ship = v.ships[0];
  const jets = draw(v).filter((p) => p.tilt !== 0);
  assert.ok(jets.length > 0 && jets.length <= 12);
  assert.ok(jets.some((p) => p.y > 0.24 && p.x > ship.x));
  assert.deepEqual(draw(v, true), []);
  ship.speed = 0;
  assert.deepEqual(draw(v), []);
  const fresh = course();
  fresh.t = 8;
  fresh.ships[0].speed = 0;
  assert.deepEqual(draw(fresh), []);
});

test('five histories remain bounded across transfers, survey resets and long hitches', () => {
  const v = createVoyage([{ kind: 'treasure' }, { kind: 'turtle' }, { kind: 'sloop' }], 7, 'escort');
  const draw = rig();
  assert.equal(v.ships.length, 5);
  for (let i = 0; i < 200; i++) {
    v.t = i * 0.1;
    v.active = i % 3;
    for (const s of v.ships) {
      s.speed = 4;
      s.z -= 0.4;
    }
    const bubbles = draw(v, false, 3);
    assert.ok((bubbles.length + 5 + 38) * 6 <= 5880);
    assert.ok(bubbles.every((p) => Object.values(p).every(Number.isFinite) && p.alpha <= 1 && p.alpha >= 0));
    if (i > 40) assert.ok(bubbles.length > 500);
  }
  for (const s of v.ships) s.speed = 0;
  v.t += 1;
  assert.ok(draw(v).length > 0);
  v.t += 400;
  assert.deepEqual(draw(v), []);
  v.t = 0;
  assert.deepEqual(draw(v), []);
});
