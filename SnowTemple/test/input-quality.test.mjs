import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';
import '../vendor/node-register.mjs';
import { createGame, begin, quiet, step } from '../src/rules/game.mjs';

const { createInput, createPointerOwner, DEFAULT_KEYS } = await import('../src/input.mjs');
const hero = { x: 0, z: 0 };

test('analogue movement keeps thumb magnitude while diagonal keyboard movement stays capped', () => {
  function distance(mx, mz = 0) {
    const game = createGame();
    begin(game);
    game.cine = 0;
    const { x, z } = game.hero;
    step(game, { ...quiet(), mx, mz }, 1 / 60);
    return Math.hypot(game.hero.x - x, game.hero.z - z);
  }
  assert.ok(Math.abs(distance(.25) / distance(1) - .25) < 1e-8);
  assert.ok(Math.abs(distance(1, 1) - distance(1)) < 1e-8);
});

test('the Egret browser action adapter can clear the stick, held actions and pending taps together', () => {
  const input = createInput({ ...DEFAULT_KEYS });
  input.setStick(.5, -.3);
  input.hold('attack', true);
  input.hold('guard', true);
  input.keyboard.releaseAll();
  assert.deepEqual(input.sample(hero, null), quiet());
});

test('view receives the configured shadow map size rather than silently forcing high quality', () => {
  const source = readFileSync(new URL('../src/view/view.mjs', import.meta.url), 'utf8');
  assert.match(source, /shadowSize\s*=\s*2048/);
  assert.match(source, /mapSize:\s*shadowSize/);
});

test('settings input suppression drops taps and resumes cleanly, with ordinary rebinding still available', () => {
  const input = createInput({ ...DEFAULT_KEYS });
  input.hold('attack', true);
  input.setEnabled(false);
  input.hold('attack', true);
  input.setStick(1, 0);
  input.keyboard.press('Key:Space');
  assert.deepEqual(input.sample(hero, null), quiet());
  let rebound;
  input.ask(code => { rebound = code; });
  input.keyboard.press('Key:KeyR');
  assert.equal(rebound, 'KeyR');
  input.keys.attack = rebound;
  input.syncBindings();
  input.setEnabled(true);
  assert.deepEqual(input.sample(hero, null), quiet());
  input.keyboard.press('Key:KeyR');
  assert.equal(input.sample(hero, null).attack, true);
});

test('Tab stays unbound and Tab or Escape cancels the native rebind prompt', () => {
  const keys = { ...DEFAULT_KEYS, attack: 'Tab', guard: 'Mouse0', stars: 'KeyR' };
  const input = createInput(keys);
  assert.equal(keys.attack, 'Mouse2');
  assert.equal(keys.guard, 'Mouse0');
  assert.equal(keys.stars, 'KeyR');
  input.keyboard.press('Key:Tab');
  assert.equal(input.sample(hero, null).attack, false);
  const commits = [], cancels = [];
  const listen = () => input.ask(code => commits.push(code), reason => cancels.push(reason));
  listen();
  input.keyboard.press('Key:Tab');
  listen();
  input.keyboard.press('Key:Escape');
  assert.deepEqual(commits, []);
  assert.deepEqual(cancels, ['Tab', 'Escape']);
  listen();
  input.keyboard.press('Key:KeyT');
  assert.deepEqual(commits, ['KeyT']);
});

test('a touch control has one owner; another finger cannot steal or release it', () => {
  const owner = createPointerOwner();
  assert.equal(owner.claim(1), true);
  assert.equal(owner.claim(2), false);
  assert.equal(owner.owns(1), true);
  assert.equal(owner.release(2), false);
  assert.equal(owner.release(1), true);
  assert.equal(owner.claim(2), true);
  owner.reset();
  assert.equal(owner.claim(3), true);
});

test('losing page focus cancels the native settings rebind exactly once', () => {
  const input = createInput({ ...DEFAULT_KEYS });
  const cancelled = [];
  input.ask(() => assert.fail('interrupted rebind committed'), code => cancelled.push(code));
  input.keyboard.releaseAll();
  input.keyboard.releaseAll();
  assert.equal(input.asking, false);
  assert.deepEqual(cancelled, ['InputReset']);
});

test('a UI shortcut can consume a key before it reaches combat', () => {
  const input = createInput({ ...DEFAULT_KEYS });
  input.on('any', code => code === 'Space');
  input.keyboard.press('Key:Space');
  assert.equal(input.sample(hero, null).dodge, false);
  input.on('any', () => false);
  input.keyboard.press('Key:Space');
  assert.equal(input.sample(hero, null).dodge, true);
});

test('native contacts keep mouse and pen holds separate from touch and unrelated releases', () => {
  const input = createInput({ ...DEFAULT_KEYS });
  const sample = () => input.sample(hero, null);
  const mouse = { pointerType: 'mouse', pointerId: 1 };
  const pen = { pointerType: 'pen', pointerId: 3 };
  const emit = (kind, session, buttons) => input.contact({ kind, contact: { session, buttons, globalX: .5, globalY: .5 } });
  emit('begin', mouse, 2);
  emit('end', { pointerType: 'touch', pointerId: 1 }, 0);
  emit('end', { pointerType: 'mouse', pointerId: 2 }, 0);
  assert.equal(sample().guard, true);
  emit('move', mouse, 3);
  assert.equal(sample().charge, true);
  emit('move', mouse, 1);
  assert.equal(sample().guard, false);
  input.keyboard.press('Key:KeyW');
  input.hold('guard', true);
  emit('begin', pen, 1);
  emit('end', mouse, 0);
  assert.equal(sample().charge, true);
  emit('cancel', pen, 0);
  assert.deepEqual([sample().charge, sample().guard, sample().mz], [false, true, -1]);
});

test('R guards without a mouse chord and yields to custom bindings', () => {
  const keys = { ...DEFAULT_KEYS }, input = createInput(keys);
  input.keyboard.press('Key:KeyR');
  assert.ok(input.sample(hero, null).guard);
  input.keyboard.release('Key:KeyR');
  assert.equal(input.sample(hero, null).guard, false);
  keys.stars = 'KeyR';
  input.syncBindings();
  input.keyboard.press('Key:KeyR');
  const sample = input.sample(hero, null);
  assert.equal(sample.stars, true);
  assert.equal(sample.guard, false);
});
