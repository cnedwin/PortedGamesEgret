import '../vendor/node-register.mjs';
import { strict as assert } from 'node:assert';
import { test } from 'node:test';
const { createTrack } = await import('../src/track.mjs');
const { createRace } = await import('../src/sim.mjs');
import { CLASSES, RACERS } from '../src/data.mjs';

test('The original course is the default and has the same starting field and length', () => {
  const original = createTrack();
  assert.equal(original.id, 'jiangnan');
  assert.equal(createTrack('unknown').id, original.id);
  assert.ok(Math.abs(original.length - 1817.51) < 0.01);
  assert.equal(original.px[0], 13);
  assert.equal(original.pz[0], -195);
});

for (const id of ['qiantang', 'longjing']) {
  const track = createTrack(id);
  test(id + ' has a clear staggered grid, continuous bridge and driveable shoulders', () => {
    assert.equal(track.id, id);
    let spans = 0;
    for (let i = 0; i < track.count; i++) {
      const next = (i + 1) % track.count;
      if (track.bridge[i] && !track.bridge[next]) spans++;
      assert.ok(Math.abs(track.py[i] - track.py[next]) < track.step * 0.12);
      assert.ok(Math.abs(track.curvature[i]) * track.limit[i] < 0.8, 'inside wall must not fold over');
      for (const side of [-1, 1]) {
        const p = track.sample(i * track.step, side * track.limit[i], {});
        const at = track.locate(p.x, p.z, -1, {});
        assert.ok(Math.abs(track.delta(i * track.step, at.s)) < 0.05, 'same section must be nearest at both walls');
      }
    }
    assert.equal(spans, 1);
    for (let slot = 0; slot < 8; slot++) {
      const p = track.gridSlot(slot);
      assert.equal(track.locate(p.x, p.z, -1, {}).bridge, false);
      assert.ok(Math.abs(track.delta(0, p.s) + 9 + 5.2 * slot) < 0.01);
    }
    const climb = Math.max(...track.py) - Math.min(...track.py);
    if (id === 'qiantang') {
      assert.ok(climb < 6);
      assert.equal(track.bridge[track.sample(100, 0, {}).index], 1);
    } else assert.ok(climb > 39);
  });
  test(id + ' pickups and obstacles stay on the road with clear landings', () => {
    for (const list of ['pads', 'ramps', 'mud', 'lions', 'drums', 'gates', 'coins', 'boxes']) {
      for (const p of track[list]) {
        const at = track.locate(p.x, p.z, -1, {});
        assert.ok(p.s > 0 && p.s < track.length);
        assert.ok(Math.abs(p.lateral) + (p.radius ?? p.halfWidth ?? 0) <= at.halfWidth, list + ' at ' + p.s);
        assert.ok(Math.abs(at.y - p.y) < 0.09);
      }
    }
    for (const ramp of track.ramps) {
      assert.ok(Math.abs(track.locate(ramp.x, ramp.z, -1, {}).slope) < 0.012);
      for (const obstacle of [...track.lions, ...track.drums, ...track.mud]) {
        const clearance = track.delta(ramp.s, obstacle.s);
        assert.ok(clearance < 0 || clearance > 45, 'unsafe landing at ' + ramp.s);
      }
    }
  });
  test(id + ' full AI field finishes on all speed classes', () => {
    for (const [klass] of CLASSES.entries()) {
      const race = createRace({
        track,
        entries: RACERS.map((_, racer) => ({ racer, human: false })),
        klass,
        laps: 1,
        seed: 726,
      });
      race.startCountdown();
      for (let i = 0; i < 30 * 180 && race.state !== 'done'; i++) race.update(1 / 30);
      assert.equal(race.finishedCount, RACERS.length, 'class ' + klass);
    }
  });
}
