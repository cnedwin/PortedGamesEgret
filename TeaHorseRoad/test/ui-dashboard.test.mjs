import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Sprite } = await import('@egret/engine');
const { glyph, ridge } = await import('../src/ui/engraving.mjs');
const { remainingClock, surfaceNotice, trailPace, paintPaceLamp } = await import('../src/ui/hud.mjs');
const { nearStation } = await import('../src/ui/markers.mjs');

test('a rush order counts down to zero with no missing second or negative time', () => {
  assert.equal(remainingClock(null), '');
  assert.equal(remainingClock(undefined), '');
  assert.equal(remainingClock(153), '2:33');
  assert.equal(remainingClock(60), '1:00');
  assert.equal(remainingClock(0.3), '0:01');
  assert.equal(remainingClock(-1), '0:00');
});

test('depth, sliding and braking take precedence over the normal surface reading', () => {
  assert.equal(surfaceNotice({ surface: 'ford', depth: 0.56, braking: true, slip: 1 }), '涉水 0.6m');
  assert.equal(surfaceNotice({ surface: 'snow', slip: 0.8, braking: true }), '打滑');
  assert.equal(surfaceNotice({ surface: 'dirt', braking: true }), '制动');
  assert.equal(surfaceNotice({ surface: 'bridge' }), '吊桥');
  assert.equal(surfaceNotice({ surface: 'gravel' }), '碎石');
  assert.equal(surfaceNotice({ surface: 'verge' }), '软肩');
});

test('the station pin only occupies the approach and disappears after passing the stop', () => {
  for (const [distance, show] of [[1650, false], [131, false], [130, true], [0, true], [-10, true], [-11, false]]) {
    assert.equal(nearStation(distance), show);
  }
});

test('each dashboard mark is drawn by Egret within the 40-unit engraving area', () => {
  const sprite = new Sprite();
  for (const icon of ['settings', 'arrow', 'horn', 'view', 'pause', 'wheel', 'recover', 'tyre', 'crate', 'pass']) {
    sprite.graphics.clear();
    glyph(sprite.graphics, icon, 20, 20, 0xffffff);
    const b = sprite.getBounds();
    assert.ok(b.width >= 17 && b.height >= 17, icon);
    assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= 40 && b.y + b.height <= 40, icon);
  }
  sprite.graphics.clear();
  ridge(sprite.graphics, 0, 0, 0xffffff);
  assert.ok(sprite.width >= 75 && sprite.width <= 80);
  sprite.dispose();
});

test('the trail lamp reacts at the exact seal thresholds and clears off the detour', () => {
  const lamp = new Sprite();
  for (const [speed, expected] of [[11.99,'slow'], [12,'steady'], [48,'steady'], [48.01,'fast']]) {
    const state = trailPace(true, speed);
    assert.equal(state, expected);
    paintPaceLamp(lamp.graphics, state);
    assert.ok(lamp.width > 20 && lamp.width < 29 && lamp.height < 23);
  }
  paintPaceLamp(lamp.graphics, trailPace(false, 36));
  assert.equal(lamp.width, 0);
});

test('removing the dashboard releases cruise, pedals and steering without resuming a paused drive', async t => {
  const {createEngine}=await import('@egret/engine');
  const {driveGate}=await import('../src/ui/hud.mjs');
  const engine=await createEngine({host:{surface:{},start(){},stop(){},async close(){},setTimeout(){return()=>{};}}});
  t.after(()=>engine.dispose());
  const root = engine.stage.addChild(new Sprite());
  const controls = { steer: 0, brake: 0, throttle: 0, holdSpeed: false };
  const pedal = { setEnabled(value) { this.enabled = value; } };
  const gate = driveGate(root,[pedal],controls);
  gate.setDriving(true);
  Object.assign(controls,{ steer: -.5, throttle: 1, holdSpeed: true });
  engine.stage.removeChild(root);
  assert.deepEqual(controls,{steer:0,brake:0,throttle:0,holdSpeed:false});
  assert.equal(pedal.enabled,false);
  gate.setDriving(false);
  engine.stage.addChild(root);
  assert.equal(pedal.enabled,false);
  gate.setDriving(true);
  assert.equal(pedal.enabled,true);
  gate.dispose();
});
