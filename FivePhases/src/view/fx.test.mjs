import assert from 'node:assert/strict';
import test from 'node:test';
import { createFx } from './fx.mjs';

import { BOMB, COL, RAINBOW, ROW, WATER } from '../core/board.mjs';
import { BOARD, STAGE, cellCentre } from './layout.mjs';
import '../../vendor/node-register.mjs';

const { createEngine, createSharedMaterial2D, Sprite } = await import('@egret/engine');

test('受击的淡闪沿指定强度衰减，并在结束时隐藏', () => {
  const flashSprites = [];
  const fx = createFx({
    Sprite, createSharedMaterial2D,
    scope: { use: (item) => item },
    world: {},
    layer: { addChild() {} },
    flashLayer: { addChild: (sprite) => flashSprites.push(sprite) },
  });
  fx.flash(0.26, 0.16);
  const [flash] = flashSprites;
  assert.equal(flash.alpha, 0.26);
  fx.update(0.04);
  assert.equal(flash.alpha, 0.195);
  assert.equal(flash.visible, true);
  fx.update(0.12);
  assert.equal(flash.visible, false);
});

async function withEffects(run) {
  const engine = await createEngine({ host: {
    surface: {}, start() {}, stop() {}, close() {}, setTimeout() { return () => {}; },
  } });
  const scope = engine.createScope();
  try {
    const fx = createFx({ Sprite, createSharedMaterial2D, scope, world: {}, layer: engine.stage, flashLayer: engine.stage });
    const snapshot = dt => {
      fx.update(dt);
      return engine.captureSharedFrame(STAGE);
    };
    const strike = (event, indices, durationScale = 1) => {
      const marks = indices.map(index => ({ index, kind: WATER, ...cellCentre(index) }));
      fx.strike(event, marks, { ...BOARD, centre: cellCentre, durationScale });
    };
    await run({ fx, snapshot, strike, layer: engine.stage });
  } finally {
    scope.dispose();
    await engine.dispose();
  }
}

test('full-board strikes keep their colours, reuse bounded Egret geometry and drain on reset', () =>
  withEffects(({ fx, snapshot, strike, layer }) => {
    const nodes = layer.numChildren;
    const all = Array.from({ length: 49 }, (_, i) => i);
    strike({ combo: true }, all);
    const frame = snapshot(0.08);
    const water = frame.materials.findIndex(({ light }) => light[2] === 1 && light[0] < 0.1);
    assert.equal(frame.commands.filter(command => command.materialIndex === water).length, 49);
    assert(frame.materials.every(material => material.blend === 'add-accumulate'));
    assert(frame.geometries.length <= 4);
    assert(frame.geometries.reduce((total, geometry) => total + geometry.indexCount / 3, 0) < 256);
    for (let chain = 2; chain <= 42; chain++) {
      strike({ chain, triggered: [{ index: 24, effect: RAINBOW }] }, all, 0.16);
      const next = snapshot(0.016);
      assert(next.commands.length <= 129);
      assert.equal(layer.numChildren, nodes);
    }
    assert.equal(snapshot(0.6).commands.length, 0);
    strike({ spawned: [{ index: 2, kind: WATER, special: ROW }] }, [0, 1, 3]);
    assert(snapshot(0.04).commands.length > 0);
    fx.clear();
    assert.equal(snapshot(0.2).commands.length, 0, 'no pending seal may reappear after a battle reset');
  }));

test('the blade follows a row, column or actual match without wrapping over the board edge', () =>
  withEffects(({ fx, snapshot, strike }) => {
    const blades = (indices, effect) => {
      fx.clear();
      strike({ triggered: effect ? [{ index: 24, effect }] : [] }, indices);
      return snapshot(0.08).commands.map(command => command.matrix)
        .filter(({ a, b }) => Math.hypot(a, b) > 2);
    };
    assert.equal(blades([5, 6, 7]).length, 0);
    assert.equal(blades([7, 8, 9]).length, 1);
    const [horizontal] = blades([21, 22, 23, 24, 25, 26, 27], ROW);
    const [vertical] = blades([3, 10, 17, 24, 31, 38, 45], COL);
    assert(horizontal.a > 6 && Math.abs(horizontal.b) < 0.001);
    assert(vertical.b > 6 && Math.abs(vertical.a) < 0.001);
    assert.equal(horizontal.ty, cellCentre(24).y);
    assert.equal(vertical.tx, cellCentre(24).x);
    fx.clear();
    fx.configure({ burst: false });
    strike({ triggered: [{ index: 24, effect: BOMB }] }, [23, 24, 25]);
    assert.equal(snapshot(0.06).commands.length, 2);
    fx.clear();
    fx.configure({ ring: false });
    strike({ combo: true }, [23, 24, 25]);
    assert.equal(snapshot(0.06).commands.length, 0);
  }));
