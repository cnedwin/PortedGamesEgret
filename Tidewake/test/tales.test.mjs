import { test } from 'node:test';
import assert from 'node:assert/strict';
import { words } from '../src/i18n.mjs';
import { appoint } from '../src/sim/legacy.mjs';
import { aim, assistSail, createVoyage, stepVoyage } from '../src/sim/naval.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import {
  assign,
  build,
  commission,
  drydock,
  exchange,
  hire,
  hulls,
  manifests,
  newLog,
  offer,
  quote,
  refit,
  settle,
  validLog,
} from '../src/sim/career.mjs';
import {
  errand,
  freshTales,
  letter,
  reopenStory,
  resolveStory,
  storyLine,
  storyProgress,
  validTales,
} from '../src/sim/tales.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { openSave } = await import('../src/saves.mjs');

function fits(text, lang) {
  assert.ok(typeof text === 'string' && text.trim() && !text.includes('undefined'));
  assert.ok(text.length <= (lang === 'zh' ? 23 : 48), lang + ' ' + text.length + ' ' + text);
  assert.doesNotMatch(text, /\n/);
}
function preview(c, o) {
  const before = structuredClone(c);
  for (const lang of ['zh', 'en']) {
    const { id, headline, detail, left, right } = letter(c, o, lang);
    assert.ok(Number.isInteger(id) && id >= 0 && id < 8);
    for (const line of [headline, detail, left, right, storyLine(c, lang), storyProgress(c, lang)]) fits(line, lang);
    for (let i = 0; i < 8; i++) fits(errand(c, i, lang), lang);
    assert.match(left, /\+32/);
    assert.match(right, /\+1/);
    assert.equal(/入队|recruit/.test(right), c.xp[id] < 0);
  }
  assert.deepEqual(c, before);
  return letter(c, o);
}
function dock(c, dest, route = 0, pick = 0, atSea = {}) {
  const o = Object.assign(offer(c, dest, route), atSea);
  const msg = preview(c, o),
    gold = c.gold,
    trust = c.reputation[dest],
    cargo = [...c.cargo];
  const r = settle(c, o, pick);
  assert.ok(r);
  assert.equal(r.partner, pick ? msg.id : -1);
  if (pick) assert.ok(c.xp[msg.id] >= 0);
  assert.equal(c.gold, gold + r.purse);
  assert.equal(c.reputation[dest], trust + 1 + pick);
  assert.deepEqual(c.cargo, cargo);
  fits(r.result, c.lang);
  assert.ok(validLog(c));
  const saved = structuredClone(c);
  assert.equal(settle(c, o, 1 - pick), false);
  assert.equal(resolveStory(c, o, 1 - pick), '');
  assert.deepEqual(c, saved);
  return { msg, ...r };
}

test('port IDs pair the right goods and island landmarks in both languages', () => {
  const zh = words('zh'),
    en = words('en');
  assert.deepEqual(zh.ports.slice(0, 4), ['泉州', '马六甲', '长崎', '会安']);
  assert.deepEqual(en.ports.slice(0, 4), ['Quanzhou', 'Melaka', 'Nagasaki', 'Hội An']);
  assert.deepEqual(zh.goods.slice(0, 4), ['青瓷', '香料', '铜锭', '靛布']);
  assert.deepEqual(en.goods.slice(0, 4), ['Celadon', 'Spices', 'Copper bars', 'Indigo cloth']);
  assert.deepEqual(zh.wonders.slice(0, 4), ['双影灯塔', '玳瑁浅台', '回声石拱', '夜光水道']);
  assert.deepEqual(en.wonders.slice(0, 4), ['Twin Lights', 'Turtle Shelf', 'Echo Arch', 'Glow Channel']);
});

test('leads, commission destinations and return addresses use the same port names as the chart', () => {
  const destinations = [1, 0, 3, 2, 1, 2, 3, 0];
  const replies = [0, 1, 2, 3, 2, 3, 1, 3];
  for (const lang of ['zh', 'en']) {
    const c = newLog(),
      { ports } = words(lang);
    for (const port of [1, 2, 3, 0]) {
      assert.ok(storyLine(c, lang).includes(ports[port]));
      dock(c, port);
    }
    for (let id = 0; id < 8; id++) {
      assert.ok(errand(c, id, lang).includes(ports[destinations[id]]));
      c.tales.jobs[id] = 1;
      assert.ok(errand(c, id, lang).includes(ports[replies[id]]));
    }
  }
});

test('Amani can lead the search in Melaka without being sent to find herself', () => {
  const c = newLog();
  assert.ok(appoint(c, 1));
  for (const lang of ['zh', 'en']) {
    const line = storyLine(c, lang);
    fits(line, lang);
    assert.ok(line.includes(words(lang).ports[1]));
    assert.ok(!line.includes(words(lang).names[1]));
  }
});

test('each order of testimony, both verdicts and both charters work even by trade alone', () => {
  const endings = new Set();
  for (const order of [
    [1, 2, 3],
    [1, 3, 2],
    [2, 1, 3],
    [2, 3, 1],
    [3, 1, 2],
    [3, 2, 1],
  ]) {
    for (let mask = 0; mask < 16; mask++) {
      const c = newLog();
      c.lang = mask & 2 ? 'en' : 'zh';
      order.forEach((port, n) => {
        const { msg } = dock(c, port, 0, (mask >> n) & 1);
        assert.equal(msg.id, [0, 1, 4, 3][port]);
        assert.equal(c.story, n + 1);
        assert.equal(c.pact, (mask & 1) + 1);
        assert.equal(c.tales.clues[port - 1], ((mask >> n) & 1) + 1);
        assert.equal(c.tales.ending, 0);
      });
      assert.match(storyLine(c, 'zh'), /回泉州/);
      const { msg } = dock(c, 0, 0, mask >> 3);
      assert.equal(c.story, 4);
      assert.equal(c.tales.ending, (mask >> 3) + 1);
      assert.equal(c.pact, c.tales.ending);
      assert.equal(/出庭|witnesses/.test(msg.detail), c.tales.clues.filter((n) => n === 2).length >= 2);
      endings.add(storyProgress(c, 'en'));
    }
  }
  assert.equal(endings.size, 4);
});

test('the draft changes the next lead and terms, while repeat runs do not manufacture proof', () => {
  const a = newLog(),
    b = newLog();
  const left = dock(a, 1),
    right = dock(b, 1, 0, 1);
  assert.equal(left.purse - right.purse, 32);
  assert.match(left.msg.left, /公开潮表.*−2/);
  assert.match(right.msg.right, /领港人.*探险\+20.*入队/);
  assert.equal(b.xp[1], 0);
  assert.equal(a.xp[1], -1);
  assert.equal(quote(b, 1, 0) - quote(a, 1, 0), 2);
  assert.match(storyLine(a), /长崎/);
  assert.match(storyLine(b), /会安/);
  assert.equal(dock(b, 0, 1).purse - dock(a, 0, 1).purse, 20);
  for (let i = 0; i < 6; i++) dock(a, 1 - a.port, 0, i % 2);
  assert.deepEqual(a.tales.clues, [1, 0, 0]);
  assert.equal(a.story, 1);
  assert.equal(reopenStory(a), false);
});

test('a cargo receipt, a survey, an escort and a shore report each supply a different account', () => {
  for (const port of [1, 2, 3]) {
    const c = newLog();
    const reports = new Set();
    reports.add(dock(structuredClone(c), port).msg.detail);
    const survey = dock(structuredClone(c), port, 1, 0, { discovery: true });
    reports.add(survey.msg.detail);
    for (const lang of ['zh', 'en']) {
      const o = { ...offer(c, port, 1), discovery: true };
      assert.ok(letter(c, o, lang).detail.includes(words(lang).wonders[port]));
    }
    reports.add(dock(structuredClone(c), port, 2, 0, { prizes: 1 }).msg.detail);
    assert.ok(exchange(c, 0, false));
    reports.add(dock(c, port).msg.detail);
    assert.equal(reports.size, 4);
  }
});

function gatherCrew(lang) {
  // Recruit with actual rewards and local contracts, earn the plans at sea.
  const c = newLog();
  c.lang = lang;
  dock(c, 1, 0, 1);
  dock(c, 2, 1, 1, { discovery: true });
  assert.ok(hire(c, 2));
  dock(c, 3, 2, 1, { prizes: 1 });
  assert.ok(hire(c, 5));
  dock(c, 0);
  assert.ok(hire(c, 7));
  return c;
}

function commissions(pick) {
  const c = gatherCrew(pick ? 'en' : 'zh');
  function send(id, port, route, events = {}) {
    assert.ok(assign(c, 0, 0, id));
    const inactive = structuredClone(c);
    assert.ok(assign(inactive, 0, 0, -1));
    dock(inactive, port, route, pick, events);
    assert.equal(inactive.tales.jobs[id], 0);
    const { msg } = dock(c, port, route, pick, events);
    assert.equal(msg.id, id);
    assert.equal(c.tales.jobs[id], pick + 1);
    assert.equal(c.tales.replies[id], false);
  }
  assert.ok(exchange(c, 0, false));
  send(0, 1, 0);
  assert.ok(exchange(c, 0, true));
  assert.ok(hire(c, 6));
  assert.ok(exchange(c, 1, false));
  send(3, 2, 0);
  assert.ok(exchange(c, 1, true));
  send(2, 3, 2, pick ? { prizes: 1 } : { kills: 1 });
  assert.ok(exchange(c, 3, false));
  send(7, 0, 0);
  assert.ok(exchange(c, 3, true));
  assert.ok(refit(c, 0, 6));
  send(4, 1, 2);
  send(5, 2, 1, { discovery: true });
  assert.ok(refit(c, 0, 7));
  send(6, 3, 1, { discovery: true });
  send(1, 0, 1, { discovery: true });
  assert.deepEqual(c.tales.jobs, Array(8).fill(pick + 1));
  assert.deepEqual(c.tales.replies, Array(8).fill(false));
  return c;
}
test('all eight commissions and 16 distinct replies are reachable without editing the log', () => {
  const answers = new Set();
  for (const pick of [0, 1]) {
    const c = commissions(pick);
    for (const [dest, id] of [
      [1, 1],
      [2, 2],
      [3, 3],
      [0, 0],
      [1, 6],
      [2, 4],
      [3, 5],
      [0, -1],
      [3, 7],
    ]) {
      const { msg } = dock(c, dest, 0, pick);
      if (id < 0) continue;
      assert.equal(msg.id, id);
      assert.equal(c.tales.replies[id], true);
      for (const lang of ['zh', 'en']) fits(errand(c, id, lang), lang);
      assert.equal(errand(c, id), '✓ ' + msg.detail);
      answers.add(errand(c, id, 'zh'));
    }
    assert.deepEqual(c.tales.replies, Array(8).fill(true));
    assert.match(storyLine(c, 'zh'), /八封回信/);
    const done = structuredClone(c.tales);
    for (const dest of [0, 1, 2, 3]) dock(c, dest);
    assert.deepEqual(c.tales, done);
  }
  assert.equal(answers.size, 16);
});

test('a passenger, a moored ship or a missed objective cannot finish a commission', () => {
  const c = gatherCrew('zh');
  for (const [id, port, route, events] of [
    [0, 1, 0],
    [3, 2, 0],
    [2, 3, 2],
    [4, 1, 2],
    [5, 2, 1],
    [5, 2, 0, { discovery: true }],
  ]) {
    const run = structuredClone(c);
    assert.ok(assign(run, 0, 0, id));
    dock(run, port, route, 0, events);
    assert.deepEqual(run.tales.jobs, freshTales().jobs);
  }
  assert.ok(build(c, 1));
  assert.ok(assign(c, 1, 0, 0));
  assert.ok(drydock(c, 1));
  assert.ok(exchange(c, 0, false));
  dock(c, 1);
  assert.equal(c.tales.jobs[0], 0);
  assert.ok(hire(c, 6));
  assert.ok(assign(c, 0, 0, 6));
  dock(c, 3, 1, 1, { discovery: true });
  assert.equal(c.tales.jobs[6], 0);
});

test('reopening changes only the inquiry and lets the opposite charter replace the old one', () => {
  const c = commissions(0);
  const before = structuredClone(c);
  assert.ok(reopenStory(c));
  before.tales.clues.fill(0);
  before.tales.ending = before.story = 0;
  assert.deepEqual(c, before);
  for (const dest of [1, 2, 3]) dock(c, dest, 0, 1);
  assert.equal(c.pact, 1);
  dock(c, 0, 0, 1);
  assert.equal(c.pact, 2);
  assert.deepEqual(c.tales.jobs, before.tales.jobs);
  assert.deepEqual(c.tales.replies, before.tales.replies);
  dock(c, 1);
  assert.equal(c.tales.replies[1], true);
});

test('saves preserve a pending reply and migrate an old captain without inventing evidence', () => {
  const map = new Map(),
    errors = [];
  const storage = { getItem: (k) => map.get(k) ?? null, setItem: (k, v) => map.set(k, v), removeItem: (k) => map.delete(k) };
  const open = () => openSave(storage, (e) => errors.push(e.kind));
  const a = open(),
    c = commissions(1);
  Object.assign(a.data, c);
  assert.ok(a.save());
  const b = open();
  assert.deepEqual(b.data, JSON.parse(JSON.stringify(c)));
  dock(b.data, 1);
  assert.ok(b.save());
  const d = open();
  assert.deepEqual(d.data, JSON.parse(JSON.stringify(b.data)));
  const old = JSON.parse(d.export());
  old.version = 1;
  delete old.data.tales;
  delete old.data.training;
  delete old.data.world;
  delete old.data.rig;
  delete old.data.times;
  delete old.data.discoveries;
  storage.setItem('tidewake-logbook', JSON.stringify(old));
  const migrated = open();
  assert.deepEqual(migrated.data, { ...newLog(), ...old.data, story: 0, tales: freshTales(), training: newLog().training });
  assert.doesNotMatch(storyLine(migrated.data, 'zh'), /去马六甲/);
  assert.deepEqual(errors, []);
});

test('reject impossible verdicts, replies with no job and damaged progress arrays', () => {
  for (const bad of [null, [], {}, false]) assert.equal(validTales(bad), false);
  for (const damage of [
    (t) => (t.ending = 1),
    (t) => (t.ending = -1),
    (t) => (t.clues.length = 2),
    (t) => (t.clues[0] = '2'),
    (t) => (t.jobs[1] = 3),
    (t) => delete t.jobs[2],
    (t) => (t.replies[0] = true),
    (t) => (t.replies[3] = 1),
    (t) => t.replies.pop(),
  ]) {
    const c = newLog();
    damage(c.tales);
    assert.equal(validLog(c), false);
  }
});

test('the signed charter still changes what crews say after returning to sea', () => {
  const lines = [];
  for (const pick of [0, 1]) {
    const c = newLog();
    for (const port of [1, 2, 3]) dock(c, port, 0, 1);
    dock(c, 0, 0, pick);
    assert.ok(exchange(c, 0, false));
    assert.ok(assign(c, 0, 0, 0));
    const shen = dock(c, 1).msg;
    assert.ok(assign(c, 0, 0, 1));
    const amani = dock(c, 0, 1, 0, { discovery: true }).msg;
    lines.push([shen.headline, amani.headline]);
  }
  assert.notEqual(lines[0][0], lines[1][0]);
  assert.notEqual(lines[0][1], lines[1][1]);
});

test('both four-leg endings sail under live weather, with real surveys and escort combat', () => {
  for (const side of [0, 1]) {
    const c = newLog();
    assert.ok(exchange(c, 0, false));
    for (const port of side ? [1, 3, 2, 0] : [1, 2, 3, 0]) {
      const route = [0, 0, 1, 2][port],
        o = offer(c, port, route);
      const v = createVoyage(manifests(c, hulls), o.seed, ['trade', 'explore', 'escort'][route]);
      v.weather = createWeather(o.seed, ['fair', 'rain', 'typhoon', 'spout'][(port - c.port + 3 + c.day) % 4]);
      v.requireClear = false;
      commission(c, v.ships);
      const marker = { x: port % 2 ? 14 : -14, z: -79 };
      for (let frame = 0; frame < 7200 && v.status === 'sailing'; frame++) {
        const ship = v.ships[v.active],
          survey = route === 1 && !o.discovery;
        const target = survey ? marker : v.goal;
        const distance = Math.hypot(target.x - ship.x, ship.z - target.z);
        if (survey && distance <= 16 && ship.sail <= 0.51) o.discovery = true;
        const angle = Math.atan2(target.x - ship.x, ship.z - target.z) - ship.yaw;
        const steer = 2.3 * Math.atan2(Math.sin(angle), Math.cos(angle)) - 0.75 * ship.turnRate;
        stepVoyage(
          v,
          {
            steer: Math.max(-1, Math.min(1, steer)),
            sail: assistSail(ship, survey ? 'survey' : 'sailing', distance, v.weather.reef),
            fire: aim(v, 1).target ? 1 : aim(v, -1).target ? -1 : 0,
          },
          1 / 60,
        );
        o.kills += v.events.filter((event) => event.type === 'sink' && event.enemy).length;
      }
      assert.equal(v.status, 'won');
      if (route === 1) assert.ok(o.discovery);
      if (route === 2) assert.ok(o.kills > 0);
      assert.ok(settle(c, o, side));
      if (port === 1) assert.ok(exchange(c, 0, true));
    }
    assert.ok(validLog(c));
    assert.equal(c.day, 4);
    assert.equal(c.tales.ending, side + 1);
  }
});
