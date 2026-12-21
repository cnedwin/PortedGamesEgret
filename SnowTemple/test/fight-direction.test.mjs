import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, createBoxGeometry3D, createPerspectiveCamera3D } = await import('@egret/engine/world3d');
const { createGame } = await import('../src/rules/game.mjs');
const { HERO } = await import('../src/rules/tune.mjs');
const { createEffects } = await import('../src/view/effects.mjs');
const { heroPose } = await import('../src/view/figures.mjs');
const { createView, rainLift } = await import('../src/view/view.mjs');

const sample = (state, t, clock = 0) => heroPose({ state, t }, HERO, clock, 0)[0];
const distance = (a, b) => Math.hypot(...a.map((v, i) => v - b[i]));

test('rain coils, lifts, turns and plants on the existing attack beats, even on a frozen clock', () => {
  const { from, to, burstAt, time } = HERO.rain;
  const pose = t => sample('rain', t);
  const up = pose(from), turn = pose((from + to) / 2), hit = pose(burstAt);
  assert.ok(pose(from / 3).lift < 0 && up.lift > 0 && pose(to).lift > up.lift);
  for (const joint of ['spine', 'armR', 'legL', 'cloak']) assert.ok(distance(up[joint], turn[joint]) > 0.25, joint);
  assert.deepEqual(sample('rain', 1.2, 230), sample('rain', 1.2, 3));
  assert.ok(hit.lift < -0.32 && hit.weapon[0] > 1);
  for (const t of [from, (from + to) / 2, to, burstAt, time]) {
    for (const key of ['armR', 'legL', 'cloak', 'spine', 'weapon']) {
      assert.ok(distance(pose(t - 0.001)[key], pose(t + 0.001)[key]) < 0.015, key);
    }
  }
  assert.equal(rainLift({state:'rain',t:0}), 0);
  assert.equal(rainLift({state:'rain',t:time}), 0);
  assert.equal(rainLift({state:'free',t:1}), 0);
  assert.equal(rainLift({state:'rain',t:1}), 1);
  assert.equal(pose(time).lift, 0);
});

test('stars draws the free hand in and opens it at release before recovering', () => {
  const { release, time } = HERO.stars;
  const back = sample('stars', release / 2), throwPose = sample('stars', release);
  assert.ok(distance(back.foreL, throwPose.foreL) > 1.5);
  assert.ok(throwPose.grip.strength < 0.01);
  assert.ok(distance(sample('stars',time).weapon, sample('stars',0).weapon) < 0.001);
});

test('falling spears follow hit-stop and leave the final shot immediately', () => {
  const scene = new Scene3D(), camera = createPerspectiveCamera3D({});
  const fx = createEffects(scene, camera, { particles: 0.1 });
  const rain = scene.children.find(m => m.material?.shader?.key === 'snow-spear-dissolve');
  fx.dropSpear(1, 2, HERO.rain.from, 0.04, 0.2);
  fx.update(0.01, 1, HERO.rain.from - 0.08);
  assert.equal(rain.count, 1);
  const high = rain.instanceMatrices[13];
  fx.update(0.12, 2, HERO.rain.from - 0.08);
  assert.equal(rain.instanceMatrices[13], high);
  fx.update(0.012, 3, HERO.rain.from);
  assert.ok(high > 0 && rain.instanceMatrices[13] < 0);
  fx.update(0.001, 4, null);
  assert.equal(rain.count, 0);
  fx.clear();
});

test('the closer camera preserves aiming, keeps the hero in frame and recycles the facing marks', t => {
  const scene = new Scene3D(), camera = createPerspectiveCamera3D({});
  const stock = createBoxGeometry3D({}), game = createGame(7);
  scene.addChild(camera);
  const view = createView(scene, camera, new Proxy({}, {get:()=>stock}), {detail:'low',density:0.01,particles:0.1});
  t.after(() => { view.disposeCharacters(); stock.dispose(); });
  game.stage = 'yard';
  Object.assign(game.hero, {state:'free', x:0, z:10, counter:0});
  view.snap(game);
  for (const aspect of [16/9, 411/757]) {
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    for (const state of ['free','rain','free']) {
      Object.assign(game.hero, {state, t:1});
      view.update(game, [], 1/60, 1);
      camera.updateViewMatrices();
      const [sx, sy] = view.screen(0, 0.9, 10);
      assert.ok(sx > 0.21 && sx < 0.79 && sy > 0.18 && sy < 0.79);
      const aimed = view.ground(...view.screen(1, 0.9, 9));
      assert.ok(distance(aimed, [1,9]) < 0.001);
      assert.equal(Boolean(view.facing), state === 'free');
    }
  }
  const mark = view.facing.mesh;
  game.hero.counter = 0.3;
  view.update(game, [], 1/60, 1);
  assert.ok(view.counterRing && !view.facing && !mark.visible);
  game.hero.counter = 0;
  view.update(game, [], 1/60, 1);
  assert.equal(view.facing.mesh, mark);
  view.resetRound(game);
  assert.ok(!view.facing && !view.counterRing && !mark.visible);
});
