import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createFight, step } from '../src/sim/fight.mjs';
import { floorAt } from '../src/sim/terrain.mjs';
const { describePlace, EXPEDITION_ARENAS } = await import('../src/view/stage.mjs');

function rider(place, at, heading) {
  const game = createFight({ place, hero: { regiment: 'plume', at }, foes: [{ regiment: 'tiger', at: [-4, -13] }] });
  const m = game.hero,
    h = m.horse;
  h.face = m.face = heading;
  function move(throttle = 1, turn = 0) {
    step(game, { hero: { face: heading, reins: { throttle, turn }, sprint: true } });
    assert.equal(m.mounted, true);
    assert.equal(m.floor, 0);
    assert.equal(m.x, h.x);
    assert.equal(m.z, h.z);
  }
  return { game, m, h, move };
}

for (const name of Object.keys(EXPEDITION_ARENAS)) {
  test(name + ' preserves clearance for the full mount at the ramp and the deck', () => {
    const { place } = describePlace(name);
    const deck = place.platforms[0];
    const ramp = deck.ramp,
      x = (ramp.minX + ramp.maxX) / 2;
    for (const [z, face] of [
      [ramp.maxZ + 4, Math.PI],
      [deck.minZ - 4, 0]
    ]) {
      const { m, h, move } = rider(place, [x, z], face);
      for (let i = 0; i < 150; i++) {
        move();
        for (const extension of [-1.24, 0, 0.4, 1.22]) {
          assert.equal(floorAt(place, m.x, m.z + Math.cos(h.face) * extension), 0, 'ground support stays off the platform');
        }
      }
      assert.equal(h.speed, 0);
      assert.equal(m.moving, 0);
      assert.equal(h.galloping, false);
      const stopped = m.z;
      for (let i = 0; i < 30; i++) move(-1);
      assert.ok(Math.abs(m.z - stopped) > 0.3, 'the horse can back away');
    }
  });
}

test('riding straight at the field boundary or a post cannot keep the gallop alive', () => {
  for (const [name, at] of [
    ['county', [0, 10]],
    ['peach', [9.5, -13]]
  ]) {
    const { m, h, move } = rider(describePlace(name).place, at, 0);
    for (let i = 0; i < 180; i++) move();
    assert.equal(h.speed, 0);
    assert.equal(h.galloping, false);
    assert.equal(m.sprinting, false);
    assert.equal(m.moving, 0);
    assert.equal(Math.hypot(m.vx, m.vz), 0);
    const x = m.x;
    for (let i = 0; i < 60; i++) move(1, 1);
    assert.ok(Math.abs(m.x - x) > 0.4, 'steering out resumes motion');
  }
});

test('distant raised scenery has no effect on open-ground turns or acceleration', () => {
  const { place } = describePlace('pass');
  const a = rider(place, [0, 5], Math.PI),
    b = rider({ ...place, platforms: [] }, [0, 5], Math.PI);
  for (let i = 0; i < 110; i++) {
    a.move(1, 0.15);
    b.move(1, 0.15);
    assert.deepEqual(a.h, b.h);
  }
});

test('a glancing approach slides along the platform without dropping the gait', () => {
  const { place } = describePlace('citadel'),
    deck = place.platforms[0];
  const { h, move } = rider(place, [deck.minX + 0.7, deck.minZ - 2.4], 0.55);
  const initialX = h.x;
  for (let i = 0; i < 70; i++) {
    move(0.85);
    assert.ok(h.speed > 0, 'contact with a tangential component must preserve steering');
    assert.ok(h.z < deck.minZ - 1.2);
  }
  assert.ok(h.x > initialX + 1.4);
});
