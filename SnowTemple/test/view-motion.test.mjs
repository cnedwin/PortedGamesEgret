import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';

const { Scene3D, createBoxGeometry3D, createPerspectiveCamera3D } =
  await import('@egret/engine/world3d');
const { createGame } = await import('../src/rules/game.mjs');
const { createView } = await import('../src/view/view.mjs');

function fixture(t) {
  const scene = new Scene3D(), camera = createPerspectiveCamera3D({}),
    stock = createBoxGeometry3D({}), models = new Proxy({}, { get: () => stock });
  scene.addChild(camera);
  const view = createView(scene, camera, models, { detail: 'low', density: 0.01, particles: 0.2 });
  t.after(() => { view.disposeCharacters(); stock.dispose(); });
  return { scene, camera, view, game: createGame() };
}

function near(actual, expected) {
  assert.ok(Math.abs(actual - expected) < 1e-6, actual + ' versus ' + expected);
}

test('character motion fills the gap between rules ticks without delaying an action or restart', t => {
  const { scene, view, game } = fixture(t);
  const hero = game.hero, boss = game.boss;
  const start = hero.x;
  const bossStart = boss.z;
  hero.face = Math.PI - 0.04;
  view.captureMotion(game);
  hero.x += 0.12;
  hero.face = -Math.PI + 0.04;
  boss.z += 0.08;
  view.update(game, [], 1 / 120, 1, 0);
  const displayedHero = scene.children.find(node => node.name === 'hero');
  const displayedBoss = scene.children.find(node => node.name === 'lu');
  near(displayedHero.position[0], start);
  near(displayedBoss.position[2], bossStart);

  view.update(game, [], 1 / 120, 1 + 1 / 120, 0.5);
  near(displayedHero.position[0], start + 0.06);
  near(displayedBoss.position[2], bossStart + 0.04);
  near(Math.abs(displayedHero.quaternion[1]), 1);
  near(hero.x, start + 0.12);
  near(hero.face, -Math.PI + 0.04);

  view.captureMotion(game);
  hero.state = 'dodge';
  hero.x += 0.2;
  hero.face = 0;
  view.update(game, [], 1 / 120, 1.02, 0);
  near(displayedHero.position[0], hero.x);
  near(displayedHero.quaternion[1], 0);

  view.captureMotion(game);
  hero.x += 4;
  view.update(game, [], 1 / 120, 1.03, 0);
  near(displayedHero.position[0], hero.x);

  view.captureMotion(game);
  hero.x += 0.1;
  view.snap(game);
  view.update(game, [], 1 / 120, 1.04, 0);
  near(displayedHero.position[0], hero.x);
});

test('scenery fire density follows time across refresh rates and caps a long frame', t => {
  const { view, game } = fixture(t);
  game.hero.x = 7.2;
  game.hero.z = 9.8;
  game.bars.court = true;
  view.snap(game);
  const bursts = [0, 0];
  view.fx.burst = (_x, y, _z, options) => {
    if (options.power === 1.7) bursts[0]++;
    if (options.power === 2.6 && y === 0.2) bursts[1]++;
  };
  let clock = 1;
  function advance(frames, dt) {
    bursts[0] = bursts[1] = 0;
    for (let i = 0; i < frames; i++) {
      clock += dt;
      view.update(game, [], dt, clock);
    }
    return bursts;
  }
  assert.deepEqual(advance(6, 1 / 60), [12, 18]);
  assert.deepEqual(advance(12, 1 / 120), [12, 18]);
  assert.deepEqual(advance(4, 0), [0, 0]);
  assert.deepEqual(advance(1, 0.1), [4, 6]);
  assert.deepEqual(advance(1, 1 / 60), [2, 3]);
});
