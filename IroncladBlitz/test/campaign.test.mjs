import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createWorld, stepWorld } from '../src/sim/world.mjs';
import { earnedMedals, trackMission } from '../src/sim/campaign.mjs';
import '../vendor/node-register.mjs';

const { freshSave, medalTotal, openSave, recordBattleResult, SAVE_KEY, saveShape } = await import('../src/saves.mjs');
const { nearestTarget, focusAngle } = await import('../src/ui/targeting.mjs');

test('one carrier contact detonates once and cannot keep hitting after the blast', () => {
  const world = createWorld({ stage: 4 });
  const { hero } = world;
  const carrier = world.tanks.find(t => t.archetype === 'demo');
  Object.assign(carrier, { x: hero.x, z: hero.z - 1.2, shieldTimer: 0 });
  hero.shieldTimer = 0;
  world.chronoTimer = 2;
  const events = [];
  for (let i = 0; i < 12; i++) events.push(...stepWorld(world));
  assert.equal(events.filter(e => e.kind === 'explosion').length, 1);
  assert.equal(events.filter(e => e.kind === 'tankHit' && e.tankId === hero.id).length, 1);
  assert.equal(carrier.alive, false);
  assert.equal(world.playerLives, 2);
  assert.equal(world.kills, 1);
});

test('all 12 sectors and 36 medals are attainable from fresh starts with ordinary damage, ammo and spawns', () => {
  const save = freshSave();
  for (let stage = 1; stage <= 12; stage++) {
    assert.equal(save.unlockedStage, stage);
    // The tenth sector needs long lanes. Replay a second opening if necessary.
    for (const seed of stage === 10 ? [1, 6] : [1]) {
      const world = createWorld({ stage, seed: seed + 13*stage, chassis: 'mammoth', autoBot: true });
      for (let f = 0; f < 1800 && world.outcome === 'playing'; f++) stepWorld(world, 1/30);
      assert.equal(world.outcome, 'victory', 'sector ' + stage);
      recordBattleResult(save, { victory: true, stage, score: world.score, seconds: world.time, medals: earnedMedals(world) });
    }
    assert.equal(save.sectors[stage - 1].medals, 7, 'all medals in sector ' + stage);
  }
  assert.equal(medalTotal(save), 36);
  assert.equal(saveShape.validate(save), true);
});

test('old v1 profiles gain empty records, then keep independent medals and the fastest win across retries', () => {
  const old = { ...freshSave('en'), unlockedStage: 8, bestScore: 4400, plays: 29 };
  delete old.sectors;
  const items = new Map([[SAVE_KEY, JSON.stringify({ version: 1, savedAt: '', data: old })]]);
  const storage = { getItem: key => items.get(key) ?? null, setItem: (key, value) => items.set(key, value) };
  const save = openSave(storage);
  assert.equal(medalTotal(save.data), 0);
  assert.equal(save.data.unlockedStage, 8);
  assert.equal(save.data.bestScore, 4400);
  save.update(data => {
    recordBattleResult(data, { victory: true, stage: 3, medals: 3, seconds: 12.3 });
    recordBattleResult(data, { victory: false, stage: 3, medals: 7, seconds: 6 });
    recordBattleResult(data, { victory: true, mode: 'boss', stage: 12, medals: 7, seconds: 5 });
    assert.equal(medalTotal(data), 2);
    recordBattleResult(data, { victory: true, mode: 'coop', stage: 3, medals: 5, seconds: 15.6 });
    recordBattleResult(data, { victory: true, stage: 3, medals: 1, seconds: 11.79 });
  });
  const data = openSave(storage).data;
  assert.deepEqual(data.sectors[2], { medals: 7, best: 11.8 });
  assert.equal(medalTotal(data), 3);
  assert.equal(data.plays, 34);
  assert.equal(data.settings.language, 'en');
  data.sectors[2].medals = 8;
  assert.equal(saveShape.validate(data), false);
  assert.equal(saveShape.validate({ ...data, sectors: [] }), false);
});

test('defense remembers a breach even after repairs, and enemy blasts never grant a barrel medal', () => {
  const world = createWorld({ stage: 1 });
  world.events = [{ kind: 'barrelExplode', team: 'enemy' }, { kind: 'hqHit' }, { kind: 'powerupPickup', powerKind: 'repair' }];
  trackMission(world, 0);
  assert.equal(world.mission.intact, false);
  assert.equal(world.mission.progress, 0);
  world.events = [{ kind: 'barrelExplode', team: 'ally' }, { kind: 'barrelExplode', team: 'ally' }];
  trackMission(world, 0);
  assert.equal(earnedMedals(world), 0);
  world.outcome = 'defeat';
  assert.equal(earnedMedals(world), 0);
  world.outcome = 'victory';
  assert.equal(earnedMedals(world), 5);
  for (const mode of ['boss', 'trial', 'versus', 'endless']) assert.equal(createWorld({ mode }).mission, null);
});

test('a short salvo counts only allied kills inside the rolling window, without counting old events twice', () => {
  const world = createWorld({ stage: 7 });
  const kill = (time, byAlly = true) => {
    world.time = time;
    world.events.push({ kind: 'tankDestroy', team: 'enemy', byAlly });
    trackMission(world, world.events.length - 1);
  };
  kill(1);
  kill(4);
  kill(5, false);
  kill(5.1);
  assert.equal(world.mission.progress, 2);
  kill(8);
  assert.equal(world.mission.progress, 3);
});

test('automatic aim keeps nearest-object ties, a boss lock tracks an intact gun, then the exposed core', () => {
  const world = createWorld({ stage: 12 });
  const { hero } = world, boss = world.tanks.find(t => t.isBoss);
  Object.assign(hero, { x: 0, z: 0 });
  Object.assign(boss, { x: 0, z: -6, hullAngle: Math.PI/2 });
  world.barrels = [{ x: 6, z: 0, alive: true }];
  assert.equal(nearestTarget(world), boss);
  const wing = focusAngle(hero, boss);
  assert.ok(Math.abs(wing + Math.PI/2) > 0.1);
  (wing < -Math.PI/2 ? boss.sponsonR : boss.sponsonL).alive = false;
  assert.ok((wing + Math.PI/2) * (focusAngle(hero, boss) + Math.PI/2) < 0);
  boss.ventOpen = true;
  assert.equal(focusAngle(hero, boss), -Math.PI/2);
  boss.alive = false;
  assert.equal(nearestTarget(world), world.barrels[0]);
});

test('all four chassis retain the original three first-sector medals', () => {
  for (const chassis of ['bulldog','phantom','mammoth','badger']) {
    const w=createWorld({stage:1,seed:14,chassis,autoBot:true});
    for(let n=0;n<1800&&w.outcome==='playing';n++) stepWorld(w,1/30);
    assert.equal(w.outcome,'victory');
    assert.equal(earnedMedals(w),7,chassis);
  }
});
