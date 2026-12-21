import test from 'node:test';
import assert from 'node:assert/strict';
import {createSession, createSaveSnapshot, dispatch, update} from '../src/sim/world.mjs';
import {oathBook, oathStatus} from '../src/sim/oaths.mjs';
import {ITEMS, MAPS} from '../src/sim/data.mjs';
import {equipmentStats, canEquip} from '../src/sim/arsenal.mjs';
import {forecastHits, insideSafeZone} from '../src/sim/campaign-ai.mjs';

const choose = (s, id) => dispatch(s, {type:'selectOath', id});
const row = (s, id) => oathBook(s).rows.find(entry => entry.id === id);
const reload = s => createSession(JSON.parse(JSON.stringify(createSaveSnapshot(s))));
const tick = (s, input) => update(s, 1 / 60, input);
const dist = (s, p) => Math.hypot(p.x - s.hero.x, p.y - s.hero.y);

function visit(s, id) {
  const map = MAPS[s.mapId];
  const point = [...map.portals, ...map.npcs].find(p => p.id === id);
  assert(dispatch(s, {type:'moveTo', x:point.x, y:point.y}));
  for (let frame = 0; frame < 1500 && dist(s, point) > 65; ++frame) tick(s);
  assert(dispatch(s, {type:'interact', id}));
  if (s.dialogue) assert(dispatch(s, {type:'closeDialogue'}));
}

test('orders unlock with their story gates, and a v1 slot without orders retains its hero and rooms', () => {
  let s = createSession(null, {profession:'ranger'});
  assert.equal(oathStatus(s), null);
  assert.equal(oathBook(s).total, 12);
  assert.equal(oathBook(s).rows.filter(o => o.selectable).length, 0);
  assert(!choose(s, 'trial-union'));
  visit(s, 'elder');
  const legacy = createSaveSnapshot(s);
  delete legacy.oaths;
  s = createSession(legacy);
  assert.equal(s.profession, 'ranger');
  assert.equal(s.quest.stage, 'hunt');
  assert.equal(s.flags.artifactOwned, true);
  assert.equal(s.worlds.trial.run, 1);
  assert.deepEqual(s.inventory, legacy.inventory);
  assert.equal(oathBook(s).rows.filter(o => o.selectable).length, 3);
  assert(!choose(s, '__proto__'));
  assert(!choose(s, 'ford-eye'));
  assert(choose(s, 'trial-union'));
  assert.equal(oathStatus(s).stage, 'ready');
  assert.equal(oathStatus(reload(s)).id, 'trial-union');
  assert(choose(s, null));
  assert.equal(oathStatus(s), null);
  assert(choose(s, 'trial-union'));
  visit(s, 'trial-gate');
  assert(!choose(s, null));
  assert(!choose(s, 'trial-steel'));
  assert.equal(oathBook(s).selected, 'trial-union');
});

test('walk and stick scaling keep normalized heading, original running speed and solid collision', () => {
  function stride(input) {
    const s = createSession();
    const origin = {...s.hero};
    for (let i = 0; i < 30; ++i) tick(s, input);
    return dist(s, origin) / (s.hero.speed * .5);
  }
  for (const [input, factor] of [
    [{moveX:1}, 1], [{moveX:1, moveY:1}, 1],
    [{moveX:1, walk:true}, .5], [{moveX:1, moveY:-1, walk:true}, .5],
    [{moveY:-1, moveScale:.25}, .25], [{moveX:1, walk:true, moveScale:.25}, .25],
    [{moveX:1, moveScale:0}, 0], [{moveX:1, moveScale:-1}, 0],
    [{moveX:1, moveScale:2}, 1], [{moveX:1, moveScale:NaN}, 1]
  ]) assert(Math.abs(stride(input) - factor) < 1e-9, JSON.stringify(input));
  const s = createSession();
  Object.assign(s.hero, {x:620, y:480});
  for (let i = 0; i < 60; ++i) tick(s, {moveX:1, walk:true});
  assert(s.hero.x <= 632);
});

function trial(s, events) {
  const frame = () => events.push(...tick(s));
  const heal = () => { if (s.hero.hp < s.hero.maxHp * .65) dispatch(s, {type:'potion'}); };
  const fight = foe => {
    if (foe.dead) return;
    assert(dispatch(s, {type:'target', id:foe.id}));
    for (let i = 0; i < 3000 && !foe.dead && s.phase === 'play'; ++i) {
      heal();
      const boss = s.enemies.find(entry => entry.boss && !entry.dead);
      if (boss) {
        const aim = {x:boss.x, y:boss.y};
        if (dist(s, boss) < 315) dispatch(s, {type:'artifact', ...aim});
        if (dist(s, boss) < Math.max(130, s.hero.reach)) dispatch(s, {type:'classSkill', ...aim});
      }
      frame();
    }
    assert.equal(s.phase, 'play', 'survived ' + foe.kind);
    assert(foe.dead, 'defeated ' + foe.kind);
  };
  visit(s, 'trial-gate');
  frame();
  for (const foe of s.enemies) fight(foe);
  assert(s.worlds.trial.cleared);
  return s;
}

function ordinarySave(s) {
  const snap = createSaveSnapshot(s);
  delete snap.oaths;
  return snap;
}

// Only normal input from a fresh slot. The same fights without a selected
// order must produce an identical save, including drops, seed and cooldowns.
for (const profession of ['guard', 'ritualist', 'ranger']) test(profession + ' earns all three ranks in repeatable trial runs', () => {
  let s = createSession(null, {profession}), control = createSession(null, {profession});
  visit(s, 'elder');
  visit(control, 'elder');
  assert(choose(s, 'trial-union'));
  const events = [];
  for (const [i, rank] of ['铜印', '银印', '金印', '金印'].entries()) {
    trial(s, events);
    trial(control, []);
    assert.equal(oathStatus(s).stage, 'won');
    assert.deepEqual(ordinarySave(s), ordinarySave(control));
    const wins = events.filter(e => e.type === 'oathWon');
    assert.equal(wins.length, i + 1);
    assert.equal(wins.at(-1).first, i === 0);
    assert.equal(wins.at(-1).rank, rank);
    assert.equal(wins.at(-1).bestTime, Math.min(...wins.map(e => e.time)));
    s = reload(s);
    control = reload(control);
    assert.equal(oathStatus(s).stage, 'won');
    assert(!tick(s).some(e => e.type === 'oathWon'));
    tick(control);
    assert.equal(new Set(row(s, 'trial-union').verses).size, Math.min(3, i + 1));
    assert.equal(oathBook(s).earned, 1);
    assert.equal(oathBook(s).mastered, i >= 2 ? 1 : 0);
    visit(s, 'portal');
    visit(control, 'portal');
    assert.equal(oathStatus(s).stage, 'ready');
  }
});

// Earn the checkpoint by ordinary play. Fork the same inventory and random
// sequence for each order so results cannot depend on other medals.
function autoEquip(s) {
  const power = item => {
    const stats = equipmentStats(ITEMS[item.itemId], item.affixes);
    return stats.attack + stats.maxHp * .08 + stats.defense * 2 + stats.speed * .08;
  };
  for (const slot of ['weapon', 'armor', 'offhand', 'boots', 'ring']) {
    const item = s.inventory.filter(i => ITEMS[i.itemId].slot === slot && canEquip(ITEMS[i.itemId], s.profession, s.hero.level))
      .sort((a,b) => power(b) - power(a))[0];
    if (item) dispatch(s, {type:'equip', uid:item.uid});
  }
}
function loot(s) {
  for (const d of [...s.drops]) {
    if (dist(s, d) < 100) dispatch(s, {type:'pickup', id:d.id});
  }
  autoEquip(s);
}
function heal(s) {
  if (s.hero.hp < s.hero.maxHp * .6) dispatch(s, {type:'potion'});
}
function battle(s, foe, basicOnly = false) {
  if (foe.dead) return;
  assert(dispatch(s, {type:'target', id:foe.id}));
  for (let frame = 0; frame < 3600 && !foe.dead && s.phase === 'play'; frame++) {
    heal(s);
    if (!basicOnly) {
      if (dist(s, foe) < 140) dispatch(s, {type:'classSkill'});
      if (dist(s, foe) < 315) dispatch(s, {type:'artifact'});
      if (dist(s, foe) < 165) dispatch(s, {type:'rage'});
    }
    tick(s);
  }
  assert.equal(s.phase, 'play', 'survived ' + foe.kind);
  assert(foe.dead, 'defeated ' + foe.kind);
  loot(s);
}
function campaign() {
  const s = createSession();
  visit(s, 'elder');
  for (const mapId of ['trail', 'pass', 'ford', 'siege']) {
    if (mapId !== 'trail') {
      assert(dispatch(s, {type:'interact',id:'elder'}));
      assert(dispatch(s, {type:'dialogueAction',id:'accept-' + mapId}));
      assert(dispatch(s, {type:'closeDialogue'}));
    }
    visit(s, mapId === 'trail' ? 'portal' : mapId + '-gate');
    for (const foe of s.enemies) battle(s, foe);
    visit(s, 'portal');
    visit(s, 'elder');
    autoEquip(s);
  }
  assert.equal(s.campaign.siege.stage, 'complete');
  return s;
}

function challenge(s, id) {
  const mapId = row(s, id).mapId;
  assert(choose(s, id));
  if (id === 'pass-banner') assert(dispatch(s, {type:'equip', uid:s.inventory.find(i => i.itemId === 'wind-banner').uid}));
  visit(s, mapId + '-gate');
  const boss = s.enemies.find(e => e.boss);
  for (const foe of s.enemies.filter(e => !e.boss)) battle(s, foe, true);
  return boss;
}

function duel(s, id) {
  const boss = challenge(s, id);
  const play = type => dispatch(s, {type});
  const go = p => dispatch(s, {type:'moveTo', x:p.x, y:p.y});
  const events = [];
  const has = key => s.oaths.attempt?.marks[key] > 0;
  const focus = () => dispatch(s, {type:'target', id:boss.id});
  const inRange = d => dist(s, boss) < d;
  focus();
  let seen = null;
  for (let frame = 0; frame < 3600 && !boss.dead && s.phase === 'play'; frame++) {
    const warning = boss.telegraph;
    if (id !== 'siege-unity') heal(s);
    if (id === 'trial-shadow' || id === 'pass-gust') {
      if (warning && seen !== warning) {
        seen = warning;
        go({x:s.hero.x, y:s.hero.y + (s.hero.y > 750 ? -150 : 150)});
      }
      if (!warning && !s.autoAttack) focus();
    } else if (id === 'pass-banner' && inRange(130)) play('artifact');
    else if (id === 'pass-fury' && boss.hp <= 145 && s.rage.phase === 'idle') {
      // Cancel the chase so the delayed rage strike lands before the next swing.
      go(s.hero);
      play('rage');
    } else if (id === 'ford-bank') {
      if (warning?.kind === 'tidal-fan' && !has('bank') && seen !== warning) {
        seen = warning;
        go({x:boss.x - 234, y:boss.y});
      }
      if (warning?.kind === 'undertow' && !has('bank') && seen !== warning) {
        seen = warning;
        go({x:boss.x - 410, y:boss.y});
      }
      if (has('bank') && !s.autoAttack) focus();
      if (inRange(125)) play('classSkill');
    } else if (id === 'siege-post') {
      if (warning?.kind === 'siege-cross' && !has('post') && seen !== warning) {
        seen = warning;
        go(warning.safeZones[0]);
      }
      if (has('post') && !s.autoAttack) focus();
    } else if (id === 'siege-unity' || id === 'trial-union' || (id.endsWith('-break') && warning?.channeling)) {
      if (inRange(135)) {
        play('artifact');
        play('classSkill');
        play('rage');
      }
    }
    events.push(...tick(s));
  }
  assert.equal(oathStatus(s).stage, 'won', id);
  assert.equal(events.filter(e => e.type === 'oathWon').length, 1);
}

test('all twelve orders can be earned from a legitimately completed four-chapter save', () => {
  const base = campaign();
  const legacy = createSession(ordinarySave(base));
  assert.equal(legacy.campaign.siege.stage, 'complete');
  assert.equal(oathBook(legacy).earned, 0);
  assert.equal(oathBook(legacy).rows.filter(r => r.selectable).length, 12);
  for (const order of oathBook(legacy).rows) {
    const s = reload(legacy);
    duel(s, order.id);
    assert.equal(row(reload(s), order.id).wins, 1, order.id);
    assert.equal(s.quest.stage, 'complete');
    assert.equal(s.chapter.stage, 'complete');
    assert.equal(s.campaign.ford.stage, 'complete');
    assert.equal(s.campaign.siege.stage, 'complete');
  }
});

function oldCamp(id) {
  const s = createSession();
  visit(s, 'elder');
  challenge(s, id);
  assert.equal(oathStatus(s).stage, 'active');
  return s;
}

test('real skill contact persists mid-duel; a ring hit can complete the order after a reload', () => {
  const s = oldCamp('trial-union');
  assert(dispatch(s, {type:'classSkill'}));
  assert.equal(oathStatus(s).title, '合锋 · 1/2');
  const inBattle = createSaveSnapshot(s);
  const continued = reload(s);
  assert.deepEqual(oathStatus(continued), oathStatus(s));
  assert.equal(continued.hero.classCooldown, 7);
  const boss = continued.enemies.find(e => e.boss);
  assert(dispatch(continued, {type:'artifact'}));
  assert.equal(oathStatus(continued).title, '合锋 · 1/2', 'casting is not contact');
  battle(continued, boss, true);
  assert.equal(oathStatus(continued).stage, 'won');
  assert.equal(reload(continued).oaths.records['trial-union'].wins, 1);
  for (const damage of [{run:99}, {bossId:'unrelated'}, {marks:{relic:1, skill:99}},
    {stage:'failed', reason:{toString:null}}]) {
    const invalid = structuredClone(inBattle);
    Object.assign(invalid.oaths.attempt, damage);
    invalid.oaths.records['trial-union'] = {wins:1, bestTime:-8};
    const restored = createSession(invalid);
    assert.equal(restored.hero.level, s.hero.level);
    assert.equal(restored.mapId, 'trial');
    assert.equal(restored.oaths.attempt, null);
    assert.equal(oathBook(restored).earned, 0);
    battle(restored, restored.enemies.find(e => e.boss));
    assert.equal(oathBook(restored).earned, 0, 'damaged boss cannot be rebound as a fresh duel');
  }
});

test('basic-only, hitless and combination orders fail independently without losing ordinary rewards', () => {
  for (const [id, reason] of [['trial-steel','skill'], ['trial-shadow','hit'], ['trial-union','short']]) {
    const s = id === 'trial-shadow' ? campaign() : oldCamp(id);
    if (id === 'trial-shadow') challenge(s, id);
    assert.equal(oathStatus(s).stage, 'active', id);
    if (id !== 'trial-shadow') assert(dispatch(s, {type:'classSkill'}));
    const boss = s.enemies.find(e => e.boss);
    assert(dispatch(s, {type:'target', id:boss.id}));
    const events = [];
    for (let f = 0; f < 1200 && !boss.dead; f++) events.push(...tick(s, {attack:true}));
    assert(boss.dead);
    assert(events.some(e => e.type === 'challengeComplete'));
    assert(events.some(e => e.type === 'loot' && e.itemId === 'vanguard-shield'));
    assert.equal(events.filter(e => e.type === 'oathFailed').length, 1);
    assert.equal(s.oaths.attempt.reason, reason);
    assert.equal(oathStatus(reload(s)).stage, 'failed');
    assert.equal(oathBook(s).earned, 0);
  }
});

test('Trinity checks actual medicine consumption, including explicit bag actions and the quick key', () => {
  const s = campaign();
  challenge(s, 'siege-unity');
  assert.equal(oathStatus(s).stage, 'active');
  assert(!dispatch(s, {type:'potion', itemId:'recovery-pill'}));
  assert.equal(oathStatus(s).stage, 'active');
  const other = reload(s);
  assert(dispatch(s, {type:'potion', itemId:'potion'}));
  assert(dispatch(other, {type:'potion'}));
  for (const run of [s, other]) {
    assert.equal(oathStatus(run).stage, 'failed');
    assert.equal(run.oaths.attempt.reason, 'medicine');
    assert.equal(oathBook(run).earned, 0);
  }
});

test('retreat cannot transfer marks to an injured boss; death allows a new duel against the restored boss', () => {
  const s = oldCamp('trial-union');
  assert(dispatch(s, {type:'classSkill'}));
  visit(s, 'portal');
  assert.equal(oathStatus(s).stage, 'ready');
  assert.match(oathStatus(s).text, /清场/);
  visit(s, 'trial-gate');
  battle(s, s.enemies.find(e => e.boss));
  assert.equal(s.oaths.attempt.reason, 'wounds');
  assert.equal(oathBook(s).earned, 0);
  visit(s, 'portal');
  visit(s, 'trial-gate');
  assert.equal(s.worlds.trial.run, 2);
  assert.equal(oathStatus(s).stage, 'ready');

  const fallen = oldCamp('trial-union');
  assert(dispatch(fallen, {type:'classSkill'}));
  for (let i = 0; i < 3000 && fallen.phase === 'play'; i++) tick(fallen);
  assert.equal(fallen.phase, 'dead');
  assert.equal(fallen.oaths.attempt.reason, 'death');
  const retry = reload(fallen);
  assert(dispatch(retry, {type:'retry'}));
  assert.equal(oathStatus(retry).stage, 'ready');
  assert.equal(retry.oaths.attempt, null);
  visit(retry, 'trial-gate');
  const boss = retry.enemies.find(e => e.boss);
  assert.equal(boss.hp, boss.maxHp);
  battle(retry, boss);
  assert.equal(oathStatus(retry).stage, 'won');
});

test('a safe center is not the outer bank, and merely avoiding a cross does not hold a blue post', () => {
  const center = {x:0, y:0};
  const tide = {...center, shape:'ring', radius:330, innerRadius:92, safeZones:[{...center, radius:92}]};
  for (const [x, safe, hit] of [[74,true,false], [74.01,false,true], [348,false,true], [348.01,false,false]]) {
    assert.equal(insideSafeZone({x, y:0}, tide), safe);
    assert.equal(forecastHits({x, y:0}, tide), hit);
  }
  const cross = {...center, shape:'cross', radius:310, width:74, safeZones:[{x:145, y:145, radius:64}]};
  assert(!forecastHits({x:90, y:90}, cross));
  assert(!insideSafeZone({x:90, y:90}, cross));
  assert(insideSafeZone({x:145, y:191}, cross));
  assert(!insideSafeZone({x:145, y:191.01}, cross));

  const base = campaign();
  for (const id of ['ford-bank', 'siege-post', 'pass-gust', 'pass-fury', 'pass-banner']) {
    const s = reload(base), boss = challenge(s, id);
    battle(s, boss, true);
    assert.equal(s.oaths.attempt.reason, 'short', id);
    assert.equal(oathBook(s).earned, 0);
    assert.deepEqual(s.oaths.attempt.marks, {}, 'a basic-attack victory does not satisfy ' + id);
  }
});

test('a single slot earns all twelve gold seals across 36 duels, a full inventory and reloads', () => {
  let s = campaign();
  const sequence = [
    'trial-shadow', 'trial-steel', 'trial-union',
    'pass-gust', 'pass-fury', 'pass-banner',
    'ford-eye', 'ford-break', 'ford-bank',
    'siege-post', 'siege-break', 'siege-unity'
  ];
  for (let pass = 1; pass <= 3; pass++) {
    for (const [index, id] of sequence.entries()) {
      duel(s, id);
      assert.equal(s.worlds[s.mapId].cleared, true);
      visit(s, 'portal');
      s = reload(s);
      assert.equal(oathBook(s).earned, pass === 1 ? index + 1 : 12);
      assert.equal(oathBook(s).mastered, pass === 3 ? index + 1 : 0);
      assert.equal(row(s, id).wins, pass);
    }
  }
  assert.equal(s.inventory.filter(entry => ITEMS[entry.itemId].slot !== 'skill').length, 30);
  assert(choose(s, null));
  const complete = oathBook(reload(s));
  assert.equal(complete.selected, null);
  assert.equal(complete.earned, complete.total);
  assert.equal(complete.mastered, 12);
  assert(complete.rows.every(r => r.wins === 3 && r.rank === '金印'));
  assert.equal(new Set(complete.rows.map(r => r.seal)).size, 12);
  assert.equal(new Set(complete.rows.flatMap(r => r.verses)).size, 36);
});
