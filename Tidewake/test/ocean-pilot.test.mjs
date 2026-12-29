import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { oceanPilot } from '../src/sim/ocean-pilot.mjs';

function pilot({ kind = 'sloop', start, target, blocks = [], wind = 0, limit = 180 }) {
  const v = createVoyage([{ kind }], 3, 'trade');
  v.roam = { blocks };
  v.goal = { x: 0, z: -480, radius: 12 };
  const s = v.ships[0];
  Object.assign(s, start);
  const tracks = new Set();
  while (v.t < limit) {
    v.wind = wind;
    const order = oceanPilot(v, target);
    if (Math.hypot(s.x - target.x, s.z - target.z) <= 10) {
      assert.equal(order.sail, -1);
      return tracks;
    }
    stepVoyage(v, order);
    assert.equal(v.status, 'sailing');
    if (Math.abs(s.x) > 5) tracks.add(Math.sign(s.x));
    for (const b of blocks) {
      const x = Math.abs(s.x - b.x),
        z = Math.abs(s.z - b.z);
      const gap = b.radius
        ? Math.hypot(x, z) - b.radius
        : Math.hypot(Math.max(0, x - b.halfWidth), Math.max(0, z - b.halfDepth));
      assert.ok(gap > s.length / 2, 'keep the bow off the shore');
    }
  }
  assert.fail('pilot missed the anchorage');
}

test('sails back into a headwind on both tacks and reefs inside ten metres', () => {
  const tracks = pilot({ start: { z: -200 }, target: { x: 0, z: -100, radius: 10 } });
  assert.deepEqual(tracks, new Set([-1, 1]));
});

test('a treasure ship steers around an island in the direct path to a survey site', () => {
  pilot({ kind: 'treasure', target: { x: 0, z: -170, radius: 10 }, blocks: [{ x: 0, z: -78, radius: 12 }] });
});

test('rounds the back of a quay before returning to the gold beacon', () => {
  pilot({
    start: { x: 0, z: -650 },
    target: { x: 0, z: -480, radius: 12 },
    blocks: [{ x: 0, z: -537, halfWidth: 62, halfDepth: 35 }],
    wind: Math.PI,
  });
});

test('retargeting and taking another helm refresh the bearing immediately, without steering the ship directly', () => {
  const v = createVoyage([{ kind: 'sloop' }, { kind: 'brig' }], 3, 'trade');
  v.roam = { blocks: [] };
  v.wind = 0;
  v.weather = { reef: 0.5 };
  v.ships[1].x = -70;
  const before = structuredClone(v.ships);
  assert.deepEqual(oceanPilot(v, { x: 50, z: -30 }), { steer: 1, sail: -1 });
  assert.equal(oceanPilot(v, { x: -50, z: -30 }).steer, -1);
  v.active = 1;
  assert.equal(oceanPilot(v, { x: -50, z: -30 }).steer, 1);
  assert.deepEqual(v.ships, before);
});

test('follows a passing ship to hailing distance even when it crosses the original bearing', () => {
  const v = createVoyage([{ kind: 'sloop' }], 7, 'trade');
  v.roam = { blocks: [] };
  const s = v.ships[0],
    merchant = { x: -25, z: -110 };
  while (v.t < 55 && Math.hypot(s.x - merchant.x, s.z - merchant.z) > 20) {
    merchant.x += 1.7 / 60;
    stepVoyage(v, oceanPilot(v, merchant));
  }
  assert.ok(merchant.x > 0 && s.x > 0);
  assert.ok(Math.hypot(s.x - merchant.x, s.z - merchant.z) <= 20);
});

test('changing port on either side leaves an unobstructed return leg on its original bearing', () => {
  for (const x of [-500, 500]) {
    const tracks = pilot({
      start: { x: 0, z: -1180, yaw: Math.PI },
      target: { x: 0, z: -660, radius: 10 },
      blocks: [{ x, z: -760, halfWidth: 62, halfDepth: 35 }],
      wind: Math.PI,
      limit: 145,
    });
    assert.equal(tracks.size, 0);
  }
});

test('a diagonal leg turns only when the new quay crosses its path', () => {
  for (const side of [-1, 1]) {
    const v = createVoyage([{ kind: 'sloop' }], 3, 'trade');
    const s = v.ships[0];
    Object.assign(s, { x: -200 * side, z: -1000, yaw: Math.PI * 0.75 * side });
    v.roam = { blocks: [{ x: 0, z: -530, halfDepth: 35, halfWidth: 62 }] };
    v.wind = Math.PI;
    const target = { x: 400 * side, z: -400 };
    assert.equal(oceanPilot(v, target).steer, 0);
    // A change across our path must turn us toward a safe corner before
    // the next regular course check. Mirror both approaches to the port.
    v.roam.blocks[0].z = -800;
    target.x = 405 * side;
    assert.ok(oceanPilot(v, target).steer * side > 0.5);
    pilot({ start: s, target, blocks: v.roam.blocks, wind: Math.PI, limit: 240 });
  }
});
