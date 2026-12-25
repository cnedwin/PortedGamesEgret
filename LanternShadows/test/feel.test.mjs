import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { createHero, hurtHero, stepHero } from '../src/rules/hero.mjs';
import { flatLevel } from '../src/rules/level.mjs';

const { createInput } = await import('../src/input.mjs');

// Drive the engine's real gamepad adapter and the game's pointer router at their browser boundaries.
function controls(t) {
  const target = new EventTarget(), ui = { touchTarget: node => node, rect: () => ({ x: 0, width: 100 }) };
  let samples = [], time = 0, playing = true;
  globalThis.document = new EventTarget();
  navigator.getGamepads = () => samples;
  const input = createInput({ target, active: () => playing });
  t.after(() => {
    input.gamepads?.dispose();
    delete navigator.getGamepads;
    delete globalThis.document;
  });
  return {
    input, target,
    key(type, code, repeat = false) { target.dispatchEvent(Object.assign(new Event(type), { code, repeat })); },
    touch(kind, session, name, globalX = 50) {
      input.contact({ kind, target: name, contact: { session, globalX, buttons: kind === 'begin' ? 1 : 0 } }, ui, playing);
    },
    pad(button) {
      samples = button === null ? [null] : [{ index: 0, id: 'Standard', mapping: 'standard', axes: [0, 0],
        buttons: ['a', 'b', 'x', 'y'].map(name => ({ pressed: name === button, value: Number(name === button) })) }];
      input.poll(time += 16);
    },
    pause(value) { playing = !value; input.clear(); }
  };
}

test('a cancelled touch withdraws only its own unread press, including during hit stop', t => {
  const { input, touch, key } = controls(t);
  touch('begin', 1, 'stick', 99);
  touch('begin', 2, 'jump');
  touch('begin', 3, 'attack');
  touch('end', 3);
  touch('cancel', 2);
  assert.deepEqual(input.read(), { move: 1, jump: false, jumpHeld: false, attack: true, dash: false, special: false });
  assert.equal(input.read().attack, false);
  touch('begin', 4, 'jump');
  key('keydown', 'Space');
  touch('cancel', 4);
  assert.equal(input.read().jump, true);
  key('keydown', 'Space', true);
  assert.equal(input.read().jump, false);
  key('keyup', 'Space');
  assert.equal(input.read().jumpHeld, false);
  touch('begin', 5, 'dodge');
  touch('end', 5);
  touch('begin', 6, 'dodge');
  touch('cancel', 6);
  assert.equal(input.read().dash, true);
});

test('leaving a page clears held keys, pointer sessions and unconsumed presses together', t => {
  const { input, target, touch, key } = controls(t);
  touch('begin', 1, 'stick', 1);
  touch('begin', 2, 'jump');
  key('keydown', 'KeyD');
  key('keydown', 'KeyJ');
  target.dispatchEvent(new Event('pagehide'));
  touch('move', 1, 'stick', 90);
  assert.equal(input.stickState().held, false);
  assert.deepEqual(input.read(), { move: 0, jump: false, jumpHeld: false, attack: false, dash: false, special: false });
});

test('a pad tap entirely inside hit stop is delivered once on the next step', t => {
  const { input, pad } = controls(t);
  pad('x');
  pad();
  assert.equal(input.read().attack, true);
  assert.equal(input.read().attack, false);
});

test('disconnect releases the pad jump and reconnecting can start a fresh jump', t => {
  const { input, pad } = controls(t);
  pad('a');
  assert.equal(input.read().jump, true);
  assert.equal(input.read().jumpHeld, true);
  pad(null);
  assert.equal(input.stickState().jumpHeld, false);
  pad('a');
  assert.equal(input.read().jump, true);
  pad('b');
  pad(null);
  assert.equal(input.read().dash, false, 'disconnect before the next step cancels an unread press');
});

test('a pad button held across pause cannot fire until released and pressed again', t => {
  const { input, pad, pause } = controls(t);
  pause(true);
  pad('b');
  pause(false);
  pad('b');
  assert.equal(input.read().dash, false);
  pad();
  pad('b');
  assert.equal(input.read().dash, true);
});

test('a browser blocking the gamepad API still accepts keyboard input', t => {
  const { input, key } = controls(t);
  navigator.getGamepads = () => { throw new DOMException('Blocked', 'SecurityError'); };
  key('keydown', 'KeyJ');
  assert.doesNotThrow(() => input.poll(0));
  assert.equal(input.read().attack, true);
});

test('unsupported pad dimensions release a held jump and leave touch available', t => {
  const { input, pad, touch } = controls(t);
  pad('a');
  assert.equal(input.read().jumpHeld, true);
  navigator.getGamepads = () => [{ index: 0, id: 'large', mapping: 'standard', axes: Array(18).fill(0), buttons: [] }];
  input.poll(32);
  assert.equal(input.read().jumpHeld, false);
  touch('begin', 2, 'attack');
  assert.equal(input.read().attack, true);
});

const yard = flatLevel(1920);
function steps(hero, count, press = {}) {
  const events = [];
  for (let i = 0; i < count; i++) {
    const input = { move: 0, jumpHeld: true, ...(i === 0 ? press : {}) };
    for (const event of stepHero(hero, input, 1 / 120, yard)) events.push(event.type);
  }
  return events;
}

test('jump and staff together launch the jump first and swing once in the air', t => {
  const { input, touch, key } = controls(t), hero = createHero(240, 432);
  touch('begin', 1, 'jump');
  key('keydown', 'KeyJ');
  key('keyup', 'KeyJ');
  assert.deepEqual(steps(hero, 1, input.read()), ['jump']);
  assert.ok(hero.y < 432);
  assert.deepEqual(steps(hero, 1, input.read()), ['swing']);
  assert.deepEqual(steps(hero, 42), ['strike']);
});

test('a late staff tap waits out the entire roll before swinging once', () => {
  const hero = createHero(240, 432), plain = createHero(240, 432);
  steps(plain, 33, { dash: true });
  assert.deepEqual(steps(hero, 24, { dash: true }), ['dash']);
  assert.deepEqual(steps(hero, 9, { attack: true }), []);
  assert.equal(hero.x, plain.x);
  assert.equal(hero.state, 'move');
  assert.deepEqual(steps(hero, 45), ['swing', 'strike']);
});

test('an early tap, a cancelled combination or an interruption cannot leave a swing pending', () => {
  const hero = createHero(240, 432);
  steps(hero, 4, { attack: true });
  steps(hero, 12, { attack: true });
  assert.deepEqual(steps(hero, 3, { dash: true }), ['dash']);
  assert.deepEqual(steps(hero, 60, { attack: true }), []);
  steps(hero, 24, { dash: true });
  steps(hero, 9, { attack: true });
  assert.equal(hurtHero(hero, 180)[0].type, 'hurt');
  assert.deepEqual(steps(hero, 75), ['land']);
});

test('an immediate air roll supersedes a staff tap made with the jump', () => {
  const hero = createHero(240, 432);
  assert.deepEqual(steps(hero, 1, { jump: true, attack: true }), ['jump']);
  assert.deepEqual(steps(hero, 75, { dash: true }), ['dash', 'land']);
});
