import assert from 'node:assert/strict';
import { test } from 'node:test';
import { planExpedition, missionTarget, missionObjective } from '../src/sim/expedition.mjs';
import { createFight, step, TICK } from '../src/sim/fight.mjs';
import { REGIMENTS } from '../src/sim/regiments.mjs';

const route = (veteran = false) => planExpedition({ campaign: 'frontier', veteran });

test('Beacon Orders adds an independent serializable route and leaves the original journey intact', () => {
  const march = route(), veteran = route(true);
  assert.deepEqual(march.map(s => s.mission?.kind), ['relay', 'hold', 'hunt']);
  assert.deepEqual(march.map(s => s.place), ['pass', 'depot', 'citadel']);
  assert.deepEqual(planExpedition({ campaign: 'expedition' }), planExpedition());
  assert.ok(planExpedition().every(s => !s.mission));
  assert.equal(new Set(march.map(s => s.mission.commanderKey)).size, 3);
  for (const [i, stage] of march.entries()) {
    const boss = stage.units.find(u => u.rank === 'boss');
    assert.equal(stage.mission.commanderKey, boss.titleKey);
    assert.ok(boss.skills.concat(boss.phaseSkills).every(id => REGIMENTS[boss.regiment].skills.includes(id)));
    assert.notDeepEqual(boss.skills, boss.phaseSkills);
    assert.deepEqual(JSON.parse(JSON.stringify(stage.mission)), stage.mission);
    assert.ok(stage.level < veteran[i].level && stage.mission.limit > veteran[i].mission.limit);
  }
  march[0].mission.points[0].x = 500;
  assert.ok(Math.abs(route()[0].mission.points[0].x) < 23);
});

function start(stage) {
  return createFight({
    hero: { regiment: 'tiger', at: [0, 11] }, foes: stage.units, place: { radius: 23, posts: [] },
    exit: { x: 0, z: -18, r: 2.5 }, mission: stage.mission
  });
}

function enter(g, { x, z }) {
  g.hero.x = x;
  g.hero.z = z;
  return step(g, {});
}

test('the relay checks order, opens a guarded gate and cannot carry progress to a retry', () => {
  const first = route()[0], g = start(first);
  const [a, b, c] = first.mission.points;
  enter(g, c);
  assert.ok(g.mission);
  assert.deepEqual(missionTarget(g), a);
  assert.equal(enter(g, a).filter(e => e.type === 'missionProgress').length, 1);
  assert.deepEqual(missionTarget(g), b);
  assert.equal(enter(g, a).length, 0);
  enter(g, b);
  enter(g, g.exit);
  assert.equal(g.over, null);
  g.hero.st = 30;
  assert.equal(enter(g, c).filter(e => e.type === 'missionComplete').length, 1);
  assert.ok(g.hero.st > 60);
  assert.equal(g.over, null);
  assert.deepEqual(missionTarget(g), g.exit);
  enter(g, g.exit);
  assert.equal(g.over, 'won');
  assert.equal(missionObjective(g, s => s), '');
  assert.ok(g.men.every(m => m.alive));
  assert.deepEqual(missionTarget(start(first)), a);
});

test('entering an empty gate without lighting the beacons cannot win', () => {
  const g = start(route()[0]);
  for (const foe of g.men.slice(1)) foe.alive = false;
  enter(g, g.exit);
  assert.equal(g.over, null);
});

test('holding the depot is cumulative, including waves called only during the hold', () => {
  const g = start(route()[1]), events = [];
  const stay = duration => {
    for (let frame = 0; frame < Math.round(duration / TICK); frame++) events.push(...step(g, {}));
  };
  stay(12);
  assert.ok(g.men.filter(m => m.reserve).length === 2);
  assert.ok(g.men.filter(m => m.reserve).every(m => m.waiting));
  enter(g, missionTarget(g));
  stay(5);
  assert.equal(events.filter(e => e.type === 'missionWave').length, 1);
  assert.ok(g.men.find(m => m.rank === 'boss').waiting);
  const elapsed = g.mission.held;
  enter(g, g.exit);
  stay(8);
  assert.equal(g.mission.held, elapsed);
  enter(g, missionTarget(g));
  stay(8);
  assert.equal(g.mission.complete, false);
  assert.equal(events.filter(e => e.type === 'missionWave').length, 2);
  stay(1);
  assert.equal(events.filter(e => e.type === 'missionComplete').length, 1);
  assert.equal(g.mission.complete, true);
  enter(g, g.exit);
  assert.equal(g.over, 'won');
});

test('the citadel commander calls his reserve on a stance change, then his fall opens the gate', () => {
  const g = start(route()[2]);
  const boss = g.men.find(m => m.rank === 'boss');
  const guard = g.men.find(m => m.reserve);
  enter(g, g.exit);
  assert.ok(guard?.waiting);
  assert.equal(missionTarget(g), boss);
  boss.hp = Math.round(boss.maxHp * .5);
  const events = step(g, {});
  assert.ok(events.some(e => e.type === 'bossPhase'));
  assert.ok(events.some(e => e.type === 'missionWave' && e.who === guard.id));
  assert.equal(guard.waiting, false);
  assert.equal(g.over, null);
  boss.alive = false;
  step(g, {});
  assert.equal(g.over, 'won');
  assert.ok(guard.alive);
});

test('all deadlines include the escape, still allow arrival at the deadline, and stop after failure', () => {
  for (const stage of route()) {
    const g = start(stage);
    g.time = stage.mission.limit - TICK;
    const events = step(g, {});
    assert.equal(g.over, 'lost');
    assert.equal(g.mission.failed, 'timeout');
    assert.equal(events.filter(e => e.type === 'lost').length, 1);
    assert.deepEqual(step(g, {}), []);
  }
  for (const delay of [0, TICK]) {
    const g = start(route()[0]);
    for (const point of g.mission.points) enter(g, point);
    g.time = g.mission.limit - TICK + delay;
    enter(g, g.exit);
    assert.equal(g.over, delay ? 'lost' : 'won');
  }
});

test('a fallen hero still loses on the same tick that the commander falls', () => {
  const g = start(route()[2]);
  g.hero.alive = g.men.find(m => m.rank === 'boss').alive = false;
  const events = enter(g, g.exit);
  assert.equal(g.over, 'lost');
  assert.ok(!events.some(e => e.type === 'missionComplete'));
});

test('both languages report the current objective and a ticking deadline, including the escape', async () => {
  const { setLanguage, t } = await import('../src/i18n.mjs');
  for (const lang of ['zh','en']) {
    setLanguage(lang);
    for (const stage of route()) {
      const g = start(stage), m = g.mission;
      assert.ok(t(m.titleKey));
      assert.ok(t(m.commanderKey));
      assert.ok(t(m.briefKey, m).includes(String(m.limit)));
      assert.ok(missionObjective(g, t).includes(String(m.limit)));
      g.time = m.limit - 7;
      m.complete = true;
      const escape = missionObjective(g, t);
      assert.ok(escape.includes('7') && escape.includes('29'), escape);
      step(g, {}, 7);
      assert.equal(missionObjective(g, t), t('frontierTimeout'));
    }
  }
  setLanguage('zh');
});

test('a direct hit pauses the depot clock briefly without erasing earned time', () => {
  const g = start(route()[1]);
  const guard = g.men[1];
  enter(g, g.mission.zone);
  for (let i = 0; i < 60; i++) step(g, {});
  Object.assign(guard, { x: 0, z: -2.8, face: 0 });
  let struck = false;
  for (let i = 0; i < 90; i++) {
    const before = g.mission.held;
    const events = step(g, { [guard.id]: { face: 0, line: 'R', attack: i === 0 } });
    if (events.some(e => e.type === 'hit' && e.who === g.hero.id)) {
      struck = true;
      assert.equal(g.mission.held, before);
      break;
    }
  }
  assert.ok(struck);
  const after = g.mission.held;
  for (let i = 0; i < 25; i++) step(g, {});
  assert.equal(g.mission.held, after);
  for (let i = 0; i < 40; i++) step(g, {});
  assert.ok(g.mission.held > after);
});

test('a commander falling at the deadline cannot grant an escape bonus away from the gate', () => {
  const g = start(route()[2]);
  g.men.find(m => m.rank === 'boss').alive = false;
  g.time = g.mission.limit - TICK;
  g.hero.st = 20;
  const events = step(g, {});
  assert.equal(g.over, 'lost');
  assert.equal(g.mission.failed, 'timeout');
  assert.ok(!events.some(e => e.type === 'missionComplete'));
  assert.ok(g.hero.st < 25);
});
