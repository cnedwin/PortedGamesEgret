import assert from 'node:assert/strict';
import test from 'node:test';
import '../vendor/node-register.mjs';
import { CAMPAIGN_STAGES } from '../src/sim/arenas.mjs';
import {
  applyTurnCommand, createMatch, executeActiveAiTurn, getActiveActor, getAimPreviewPoints,
  predictTurnOrder, stepMatch, turnDelay
} from '../src/sim/match.mjs';
import { applyExplosion, FIXED_DT } from '../src/sim/ballistics.mjs';
const {
  campaignResult, captainBadge, earnedTactic, freshSave, openSave, recordMatchResult, SAVE_KEY, saveShape
} = await import('../src/saves.mjs');

function command(m, type, payload) {
  const result = applyTurnCommand(m, { actorId: m.activeUnitId, type, payload });
  assert.ok(result.ok, result.reason);
}

function fire(m, angle, power, ...mods) {
  for (const modId of mods) {
    command(m, modId === 'shield' ? 'USE_SUPPORT' : 'TOGGLE_MOD', { modId });
  }
  command(m, 'FIRE', { angle, power, facing: 1 });
}

function settle(m) {
  for (let i = 0; i < 400 && (m.phase === 'firing' || m.phase === 'settling'); i++) stepMatch(m, 0.1);
  assert.ok(m.phase === 'aim' || m.phase === 'ended', 'battle must settle');
}

// These are executable shot recipes, including opponents' actual turns and
// terrain damage. Nothing in a match is assigned or moved by the fixture.
const routes = [
  [['buck','vex'], [76,94,'overcharge'], [18,78,'plus2','overcharge']],
  [['fizz','buck'], [30,71,'trident','overcharge','shield'], [16,99,'plus2','overcharge']],
  [['rex','vex'], [66,66,'overcharge'], [42,75,'pow','plus2','overcharge'], [66,63,'plus2','overcharge']],
  [['buck','rex'], [34,80,'plus2','overcharge'], [19,90,'plus2','overcharge']],
  [['vex','buck'], [25,90,'overcharge'], [79,86,'pow','trident','overcharge']],
  [['rex','vex'], [80,99,'plus2','overcharge'], [61,83,'plus2','overcharge'], [36,67,'plus2','overcharge']]
];
for (const [i,{id, tactic}] of CAMPAIGN_STAGES.entries()) {
  test(id + ' · campaign badge via real shots and AI · ' + tactic, () => {
    const [playerHeroes, ...moves] = routes[i];
    const m = createMatch({ mode:'campaign', stageId:id, seed:37, playerHeroes });
    for (const move of moves) {
      for (let ai = 0; ai < 8 && getActiveActor(m)?.controller === 'ai'; ai++) {
        assert.ok(executeActiveAiTurn(m));
        settle(m);
      }
      assert.equal(getActiveActor(m)?.controller, 'human');
      fire(m, ...move);
      settle(m);
    }
    assert.equal(m.outcome, 'victory');
    assert.ok(earnedTactic(m));
    assert.equal(m.stats.shotsFired, moves.length);
    if (m.boss) assert.equal(m.stats.damageDealt, m.boss.maxHp, 'no overkill or missing turret bonus');
    const save = freshSave();
    assert.ok(campaignResult(save,m).newBadge);
    assert.ok(recordMatchResult(save,m));
    assert.deepEqual(save.stageRecords[id], {
      bestShots: moves.length, captain: playerHeroes[0], partner: playerHeroes[1], badges: captainBadge(playerHeroes[0])
    });
    assert.ok(!campaignResult(save,m).newBadge);
    assert.ok(!campaignResult(save,m).newBest);
  });
}

test('A direct single primes an ally. Fan sweeps trade impulse and initiative for width', () => {
  const options = { seed: 37, playerHeroes: ['buck','vex'] };
  const single = createMatch(options);
  fire(single,76,94,'overcharge');
  const ordinaryImpulse = single.projectiles[0].knockback;
  settle(single);
  assert.equal(single.actors[1].rage,100);
  assert.equal(single.actors[1].relayFrom,'p1');
  assert.equal(single.stats.precisionHits,1);
  const fan = createMatch(options);
  const before = predictTurnOrder(fan);
  command(fan, 'TOGGLE_MOD', { modId:'plus2' });
  command(fan, 'TOGGLE_MOD', { modId:'trident' });
  assert.notDeepEqual(before, predictTurnOrder(fan));
  fire(fan,76,94);
  assert.equal(fan.projectiles.length, 3);
  assert.equal(fan.pendingVolleys.length, 6);
  assert.ok(fan.pendingVolleys[1].spec.vx < fan.projectiles[1].vx);
  assert.ok(fan.pendingVolleys[4].spec.vx > fan.projectiles[1].vx);
  assert.ok(fan.projectiles[0].knockback < ordinaryImpulse);
  settle(fan);
  assert.equal(fan.stats.precisionHits,0);
  assert.equal(fan.actors[1].relayFrom,null);
});

test('Blink preview follows the real reduced wind path and ignores actors', () => {
  const m = createMatch({ seed:1 });
  command(m, 'TOGGLE_MOD', { modId:'blink' });
  const pts = getAimPreviewPoints(m, { angleDeg:48, power:58 });
  fire(m,48,58);
  for (const pt of pts.slice(1)) {
    for (let i = 0; i < 3; i++) stepMatch(m, FIXED_DT);
    assert.ok(Math.abs(m.projectiles[0].x - pt.x) < 1e-10);
    assert.ok(Math.abs(m.projectiles[0].y - pt.y) < 1e-10);
  }
});

test('Shield resists blast push and enemy damage never counts towards player records', () => {
  const blast = shield => {
    const m = createMatch({ seed: 37 });
    const p = getActiveActor(m);
    if (shield) command(m,'USE_SUPPORT',{ modId:'shield' });
    applyExplosion(m, {
      x:p.x-1, y:p.y+0.85, ownerId:'e1', ownerTeam:1, damage:300, blastRadius:3, craterRx:0
    });
    assert.equal(m.stats.damageDealt,0);
    assert.equal(m.stats.shotsHit,0);
    return p;
  };
  const plain = blast(false), shielded = blast(true);
  assert.ok(shielded.hp > plain.hp);
  assert.ok(shielded.vx < plain.vx / 3);
});

test('Version 1 keeps stars, upgrades each captain separately and never loses a faster run', () => {
  let raw = JSON.stringify({version:1, data:{unlockedStage:4, campaignStars:{'stage-1':3}}});
  const storage = {
    getItem: k => k === SAVE_KEY ? raw : null,
    setItem(k,v) { if (k === SAVE_KEY) raw = v; }
  };
  const save = openSave(storage);
  const m = createMatch({ seed:37, playerHeroes:['buck','vex'] });
  const record = (heroId, outcome, shotsFired) => save.update(data => {
    recordMatchResult(data, {
      ...m, outcome, actors:[{...m.actors[0],heroId},m.actors[1]],
      stats:{...m.stats,shotsFired,precisionHits:1}
    });
  });
  assert.ok(record('buck','victory',3));
  assert.ok(record('rex','victory',5));
  assert.ok(record('fizz','defeat',2));
  const { data } = openSave(storage);
  assert.equal(data.unlockedStage,4);
  assert.equal(data.campaignStars['stage-1'],3);
  assert.deepEqual(data.stageRecords['stage-1'], {
    bestShots:3, captain:'buck', partner:'vex', badges:captainBadge('buck')|captainBadge('rex')
  });
  data.stageRecords['stage-1'].badges = 16;
  assert.ok(!saveShape.validate(data));
});

test('Walking over an edge cannot strand a surviving crew in aim or credit a self KO', () => {
  const m = createMatch({ seed: 37, playerHeroes:['buck','vex'] });
  command(m, 'MOVE', { dir:1, duration:1.5 });
  for (let i = 0; i < 40 && m.activeUnitId === 'p1'; i++) stepMatch(m, 0.1);
  assert.equal(m.actors[0].alive, false);
  assert.equal(m.stats.pitfallKos, 0);
  assert.equal(m.phase, 'aim');
  assert.equal(getActiveActor(m).id, 'e1');
  assert.ok(executeActiveAiTurn(m));
  settle(m);
  assert.equal(getActiveActor(m)?.id, 'p2');
});

test('Buck vs Rex · held and applied support, walking and unfired ammunition', () => {
  for (const [move, shield, ammo, pass, shot] of [
    [false,false,false,75,104], [false,true,false,99,128], [false,false,true,75,182], [true,true,true,113,220]
  ]) for (const action of ['SKIP','FIRE']) {
    const m = createMatch({mode:'skirmish', seed:88, playerHeroes:['buck'], enemyHeroes:['rex']});
    const a = getActiveActor(m);
    if (move) command(m,'MOVE',{dir:1,duration:1});
    for (const [modId,enabled] of [['shield',shield],['plus2',ammo]]) {
      if (!enabled) continue;
      const seq = m.commandSeq;
      const before = predictTurnOrder(m,6,action,modId);
      assert.equal(m.commandSeq,seq);
      assert.equal(a.ct,0);
      command(m,modId === 'shield' ? 'USE_SUPPORT' : 'TOGGLE_MOD',{modId});
      assert.deepEqual(before,predictTurnOrder(m,6,action));
    }
    const order = predictTurnOrder(m,6,action);
    const delay = action === 'SKIP' ? pass : shot;
    assert.equal(turnDelay(m,action),delay);
    command(m,action,{angle:42,power:65,facing:1});
    assert.equal(a.ct,delay);
    assert.deepEqual(predictTurnOrder(m,6),order);
    if (action === 'SKIP') {
      settle(m);
      assert.equal(m.activeUnitId,order[1].id);
      assert.deepEqual(a.activeMods,[]);
    }
  }
});
