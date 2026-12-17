// Sample the authoring rig in design coordinates. No texture atlas or game runtime is needed here.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { poseOf } from '../tools/author.mjs';
import { TUNE } from '../src/rules/hero.mjs';
import { FOES } from '../src/rules/foes.mjs';
import * as wukong from '../tools/puppets/wukong.mjs';
import * as spearman from '../tools/puppets/spearman.mjs';
import * as guard from '../tools/puppets/guard.mjs';
import * as fanner from '../tools/puppets/fanner.mjs';
import * as nezha from '../tools/puppets/nezha.mjs';
import * as erlang from '../tools/puppets/erlang.mjs';
import * as laozi from '../tools/puppets/laozi.mjs';
import * as dummy from '../tools/puppets/dummy.mjs';
import * as hound from '../tools/puppets/hound.mjs';

function point(pose, part, x, y) {
  const [a, b, c, d, e, f] = pose[part].slice(7, -1).split(' ').map(Number);
  return [a * x + c * y + e, b * x + d * y + f];
}

// Move the origin at the authored speed and follow the ankle throughout the contact interval.
// Its position on the stage should barely change, even between the solved keys.
function contact(puppet, title, foot, start, length, speed) {
  const clip = puppet.animations[title];
  const [, , joint] = puppet.bones.find(([name]) => name === foot);
  const [mark] = point(poseOf(puppet, clip, start), foot, ...joint);
  for (let i = 0; i <= 48; i++) {
    const fraction = i * length / 48;
    const pose = poseOf(puppet, clip, start + fraction);
    const [x, y] = point(pose, foot, ...joint);
    const dx = x + speed * fraction * clip.seconds - mark;
    assert.ok(Math.abs(dx) < 0.3, `${title} ${foot} slipped by ${dx} at ${start + fraction}`);
    assert.ok(Math.abs(y - joint[1]) < 0.7, `${title} ${foot} left the ground at ${start + fraction}`);
  }
}

test('the support shoe stays put during a full-speed run and the four patrol cycles', () => {
  for (const [puppet, title, speed] of [
    [wukong, 'run', TUNE.run], [spearman, 'walk', FOES.spearman.walk], [guard, 'walk', FOES.guard.walk],
    [erlang, 'walk', 96 / 0.84], [laozi, 'walk', 108 / 1.1]
  ]) {
    const length = title === 'run' ? 0.25 : 0.5;
    contact(puppet, title, 'footF', 0, length, speed);
    contact(puppet, title, 'footB', 0.5, length, speed);
    for (const foot of ['footF', 'footB']) contact(puppet, 'idle', foot, 0, 1, 0);
  }
  for (const foot of ['footF', 'footB']) {
    contact(wukong, 'conjure', foot, 0, 1, 0);
    contact(erlang, 'crouch', foot, 0, 1, 0);
  }
});

test('the staff clears the face at rest, during the spell and while falling', () => {
  for (const title of ['idle', 'conjure', 'fall']) {
    for (let i = 0; i <= 60; i++) {
      const pose = poseOf(wukong, wukong.animations[title], i / 60);
      const [x, y] = point(pose, 'head', 124, 84);
      const [a, b] = point(pose, 'staff', 124, 75);
      const [c, d] = point(pose, 'staff', 124, 201);
      const u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2)));
      assert.ok(Math.hypot(a + u * (c - a) - x, b + u * (d - b) - y) > 8, title + ' at ' + i);
    }
  }
});

test('the broad fan clears the eye as the attendant winds up and recovers', () => {
  // In the drawing the fan leaf reaches 28 units from its centre. Follow the eye through the full sweep.
  for (const title of ['attack', 'windup', 'idle']) {
    for (let i = 0; i <= 120; i++) {
      const pose = poseOf(fanner, fanner.animations[title], i / 120);
      const [x, y] = point(pose, 'head', 108, 85.5);
      const [a, b] = point(pose, 'weapon', 120, 84);
      assert.ok(Math.hypot(x - a, y - b) > 28, title + ' at ' + i);
    }
  }
});

test('the feathers stay above the floor throughout a somersault and the final fall', () => {
  for (const title of ['dash', 'down']) {
    for (let i = 0; i <= 120; i++) {
      const pose = poseOf(wukong, wukong.animations[title], i / 120);
      for (const [name, , , tip] of wukong.bones.filter(([id]) => /^feather[FB]2$/.test(id))) {
        assert.ok(point(pose, name, ...tip)[1] <= 200, title + ' at ' + i);
      }
    }
  }
});

test('the ring can disappear without taking the hand, and the shield turns independently of the forearm', () => {
  assert.equal(nezha.parts.find(([part]) => part === 'handB')[1], 'armB2');
  assert.deepEqual(Object.keys(nezha.animations.bare.bones), ['ring']);
  for (const title of ['idle', 'walk', 'block']) {
    for (let i = 0; i <= 30; i++) {
      const pose = poseOf(guard, guard.animations[title], i / 30);
      const [, top] = point(pose, 'shield', 95, 104);
      const [, bottom] = point(pose, 'shield', 95, 166);
      assert.ok(bottom - top > 55, title + ' at ' + i);
    }
  }
});

test('the practice post stays in its socket and the crouching hound keeps its paws above the floor', () => {
  for (let i = 0; i <= 60; i++) {
    for (const title of ['hit', 'lift', 'slam']) {
      const pose = poseOf(dummy, dummy.animations[title], i / 60);
      const [x, y] = point(pose, 'post', 100, 196);
      assert.ok(Math.hypot(x - 100, y - 196) < 0.05);
    }
    const crouch = poseOf(hound, hound.animations.crouch, i / 60);
    for (const [name, , , end] of hound.bones.filter(([id]) => /^(fore|hind)[FB]2$/.test(id))) {
      assert.ok(point(crouch, name, ...end)[1] <= 200.5, name + ' at ' + i);
    }
  }
});
