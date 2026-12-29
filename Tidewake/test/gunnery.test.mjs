import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { bindGunnery } from '../src/gunnery.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createPerspectiveCamera3D } = await import('@egret/engine/world3d');

function setup() {
  const camera = createPerspectiveCamera3D({ fov: 48, aspect: 16 / 9 });
  camera.setPosition(2, 40, 24);
  camera.lookAt(2, 0, 0);
  camera.updateViewMatrices();
  let emit;
  const game = { screen: { width: 960, height: 540 }, pointer: { observe(fn) { emit = fn; return () => { emit = null; }; } } };
  const v = createVoyage([{ kind: 'sloop' }]);
  const state = { v, page: 'sea', nextTarget: () => v.ships[1], ammo: 'solid' };
  const ui = { gunPlane: {}, hits: [{ x: 450, y: 0, w: 100, h: 100 }] };
  const guns = bindGunnery(game, camera, state, ui);
  const mouse = { pointerType: 'mouse' };
  const pointer = (kind, x, z, session = mouse, target = ui.gunPlane) => {
    const pos = camera.worldToScreenPoint(new Float32Array(3), [x, 0, z]);
    emit({ kind, target, contact: { session, buttons: kind === 'end' ? 0 : 1,
      globalX: (1 + pos[0]) * 480, globalY: (1 - pos[1]) * 270 } });
  };
  return { guns, pointer, state, camera, v };
}

test('the sight follows the live camera and ammo, releases once and allows no post-release steering', () => {
  const { guns, pointer, state, camera, v } = setup();
  pointer('begin', -16, 0);
  assert.equal(state.sight.side, -1);
  assert.ok(Math.abs(state.sight.distance - 16) < 0.002);
  state.ammo = 'grape';
  camera.setPosition(4, 40, 24);
  camera.lookAt(4, 0, 0);
  camera.updateViewMatrices();
  guns.refresh();
  assert.ok(Math.abs(state.sight.distance - 14) < 0.002);
  assert.ok(state.sight.spread > 0);
  pointer('move', 19, -3);
  assert.equal(state.sight.side, 1);
  assert.ok(state.sight.valid);
  const preview = state.sight;
  pointer('end', 19, -3);
  assert.equal(state.sight, null);
  assert.deepEqual(state.manualShot, { ...preview.point, shipIndex: 0, ammo: 'grape' });
  stepVoyage(v, { manualShot: state.manualShot });
  assert.equal(v.shots[2].yaw, preview.yaw);
  assert.equal(v.shots.length, 5);
  guns.dispose();
});

test('touch, buttons, cancellation, bow shots and escape on mouse-up cannot fire a broadside', () => {
  const { pointer, guns, state } = setup();
  pointer('begin', 16, 0, { pointerType: 'touch' });
  pointer('begin', 16, 0, undefined, {});
  assert.ok(!state.sight);
  pointer('begin', 16, 0);
  pointer('cancel', 16, 0);
  pointer('end', 16, 0);
  assert.ok(!state.manualShot);
  pointer('begin', 16, 0);
  pointer('end', 0, -16);
  assert.ok(!state.manualShot);
  pointer('begin', 16, 0);
  pointer('end', 16, 0);
  assert.ok(state.manualShot);
  assert.ok(guns.cancelOnEscape(true));
  assert.ok(!state.manualShot);
  assert.ok(!guns.cancelOnEscape(true));
  pointer('begin', 16, 0);
  state.page = 'pause';
  pointer('end', 16, 0);
  assert.ok(!state.sight && !state.manualShot);
  guns.dispose();
});

test('a deliberate touch drag aims once, without inheriting a tap or a second contact',()=>{
  const {pointer,guns,state}=setup();
  const touch={pointerType:'touch'}, helm={pointerType:'touch'};
  pointer('begin',11,0,touch);pointer('end',11,0,touch);
  assert.ok(!state.sight && !state.manualShot);
  pointer('begin',11,0,touch);pointer('move',16,0,touch);
  assert.equal(state.sight.valid,true);
  pointer('begin',10,0,helm,{});pointer('end',9,0,helm,{});
  assert.ok(state.sight && !state.manualShot);
  pointer('cancel',16,0,touch);
  assert.ok(!state.sight && !state.manualShot);
  pointer('begin',10,0,touch);pointer('move',17,0,touch);pointer('end',17,0,touch);
  assert.equal(state.manualShot.shipIndex,0);
  guns.dispose();
});

test('control hints follow the last pointer even on the wide deck', () => {
  const { pointer, state } = setup();
  state.mouseAim = true;
  pointer('begin', 10, 0, { pointerType: 'touch' }, {});
  assert.equal(state.mouseAim, false);
  assert.ok(!state.sight);
  pointer('begin', 10, 0, { pointerType: 'mouse' }, {});
  assert.equal(state.mouseAim, true);
  assert.ok(!state.sight);
});
