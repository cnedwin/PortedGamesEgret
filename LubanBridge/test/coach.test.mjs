// 教学提示的顺序会改变求解器的杆件次序。按提示逐笔建桥，再实际试通。
// The order of suggested strokes changes the solver's member order. Build and test those exact drawings.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { deckStatus, suggestStep } from '../src/sim/coach.mjs';
import { copyDesign, costOf, emptyDesign, fixedPoints, key, pontoonAllowed, whyNot } from '../src/sim/design.mjs';
import { LEVELS, SANDBOX, levelById } from '../src/sim/levels.mjs';
import { MATERIALS } from '../src/sim/materials.mjs';

const { runToEnd } = await import('../src/sim/run.mjs');
const stream = levelById('1-1');

test('the first lesson lays three connected planks, then both bank braces, without placing a single piece for the player', () => {
  const drawing = emptyDesign();
  const original = copyDesign(stream.reference);
  for (const member of original.members) {
    const before = copyDesign(drawing);
    const step = suggestStep(stream, drawing);
    assert.deepEqual(step, { kind: 'member', member });
    assert.notEqual(step.member, stream.reference.members[drawing.members.length]);
    assert.deepEqual(drawing, before);
    drawing.members.push(member);
  }
  assert.equal(suggestStep(stream, drawing), null);
  assert.deepEqual(stream.reference, original);
});

test('a reference subset can be drawn in either direction or out of order, but a custom design stays custom', () => {
  const d = emptyDesign();
  d.members.push([12, 0, 8, 0, 'plank'], [4, 0, 0, 0, 'plank']);
  assert.deepEqual(suggestStep(stream, d), { kind: 'member', member: [4, 0, 8, 0, 'plank'] });
  d.members[1][4] = 'wood';
  assert.equal(suggestStep(stream, d), null);
  d.members[1] = [0, 0, 5, 0, 'plank'];
  assert.equal(suggestStep(stream, d), null);
  assert.equal(suggestStep(SANDBOX, emptyDesign()), null);
  assert.equal(suggestStep(levelById('4-1'), { ...emptyDesign(), pontoons: [[3, 2]] }), null);
  assert.equal(suggestStep(levelById('5-1'), { ...emptyDesign(), piers: [1] }), null);
});

test('only the farthest deck reachable from the left counts, without summing branches, duplicate or vertical pieces', () => {
  const d = emptyDesign();
  const check = (percent, connected = false) => assert.deepEqual(deckStatus(stream, d), { percent, connected });
  d.members.push([12, 0, 8, 0, 'plank'], [0, 0, 4, 0, 'wood']);
  check(0);
  d.members.push([0, 0, 4, -1, 'plank'], [4, -1, 0, 0, 'plank'], [4, -1, 4, 0, 'plank']);
  check(33);
  d.members.push([8, 0, 4, 0, 'plank']);
  check(33);
  d.members.push([4, -1, 8, -1, 'plank'], [12, -1, 8, -1, 'plank']);
  check(99);
  d.members.push([4, -1, 8, 0, 'plank']);
  check(100, true);
});

test('direction of drawing and disconnected stubs do not change the result, and invalid pieces do not count', () => {
  const d = emptyDesign();
  d.members.push([0, 0, 12, 0, 'plank'], [0, 0, 4, 0, 'unknown'], [0, 0, 4, 0, 'slab'], [0, 0, 3.5, 0, 'plank']);
  assert.deepEqual(deckStatus(stream, d), { connected: false, percent: 0 });
  const slope = levelById('3-4');
  const reverse = slope.reference.members.map(([a, b, c, e, m]) => [c, e, a, b, m]).reverse();
  assert.deepEqual(deckStatus(slope, { ...emptyDesign(), members: reverse }), { connected: true, percent: 100 });
  const sandbox = emptyDesign();
  for (let i = 0; i < 48; i += 4) sandbox.members.push([i, 0, i + 4, 0, i % 8 ? 'plank' : 'slab']);
  assert.deepEqual(deckStatus(SANDBOX, sandbox), { connected: true, percent: 100 });
});

test('all 25 guided builds progress from foundations through continuous decks to connected supports and survive the crossing', () => {
  assert.equal(LEVELS.length, 25);
  for (const level of LEVELS) {
    const d = emptyDesign();
    const { piers, pontoons, members } = level.reference;
    let last = 0;
    for (let i = 0; i < piers.length + pontoons.length + members.length; i++) {
      const tag = level.id + ' stroke ' + (i + 1);
      const step = suggestStep(level, d);
      assert.ok(step, tag);
      if (d.piers.length < piers.length) {
        assert.equal(step.kind, 'pier', tag);
        assert.ok(piers.includes(step.index) && !d.piers.includes(step.index), tag);
        d.piers.push(step.index);
      } else if (d.pontoons.length < pontoons.length) {
        assert.equal(step.kind, 'pontoon', tag);
        assert.ok(pontoonAllowed(level, ...step.point), tag);
        assert.ok(!pontoons.includes(step.point), tag);
        d.pontoons.push(step.point);
      } else {
        assert.equal(step.kind, 'member', tag);
        assert.equal(whyNot(level, d, ...step.member), null, tag);
        const [x, y, u, v, material] = step.member;
        const joints = new Set([...fixedPoints(level, d), ...d.pontoons].map(([a, b]) => key(a, b)));
        for (const [a, b, c, e] of d.members) joints.add(key(a, b)).add(key(c, e));
        assert.ok(joints.has(key(x, y)) || joints.has(key(u, v)), tag);
        assert.equal(!!MATERIALS[material].deck, last < 100, tag);
        d.members.push(step.member);
        const { percent } = deckStatus(level, d);
        if (last < 100) assert.ok(percent > last, tag);
        last = percent;
      }
    }
    assert.equal(suggestStep(level, d), null, level.id);
    assert.deepEqual(deckStatus(level, d), { percent: 100, connected: true }, level.id);
    assert.ok(costOf(d) <= level.budget, level.id);
    const result = runToEnd(level, d);
    assert.ok(result.won && result.broken === 0, level.id);
  }
});

test('after erasing any one member of a finished plan, the hint repairs that exact gap', () => {
  for (const level of LEVELS) {
    const d = copyDesign(level.reference);
    for (let i = 0; i < d.members.length; i++) {
      const [removed] = d.members.splice(i, 1);
      const step = suggestStep(level, d);
      assert.equal(step?.kind, 'member', level.id);
      assert.equal(whyNot(level, d, ...step.member), null, level.id);
      d.members.splice(i, 0, step.member);
      assert.equal(suggestStep(level, d), null, level.id);
      d.members[i] = removed;
    }
  }
});
