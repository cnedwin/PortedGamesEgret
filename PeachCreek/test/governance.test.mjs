// Play letters through the same actions, offline clock and save store as the county.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { letters, chooseLetter, claimLetter, restartLetter } from '../src/sim/governance.mjs';
import { advance, collectTax, createCounty, post, promote, recruit, upgrade, zone } from '../src/sim/world.mjs';

const { openSaveSlots, countyLooksRight } = await import('../src/saves.mjs');

function act(county, { action, kind }) {
  if (action === 'build') {
    const key = county.plots.findIndex((plot) => !plot.kind);
    const target = kind === 'forest' ? { type: 'node', key: 0 } : { type: 'plot', key, kind };
    const { work } = upgrade(county, target);
    assert.ok(work);
    advance(county, work.ends);
  } else if (action === 'zone') {
    const key = county.districts.findIndex((ward) => ward.open && ward.zone !== kind);
    assert.deepEqual(zone(county, key, kind), {});
  } else if (action === 'tax') {
    advance(county, county.time + 20);
    assert.ok(collectTax(county) > 0);
  } else {
    assert.equal(action, 'post');
    const person = county.talents[0] ?? recruit(county).talent;
    assert.ok(person);
    if (person.post?.key === kind) post(county, person.id, { type: 'office', key: 'deputy' });
    assert.deepEqual(post(county, person.id, { type: 'office', key: kind }), {});
  }
}

function complete(county, id, choice) {
  const letter = letters(county)[id];
  assert.equal(letter.phase, 'new');
  const selected = letter.choices[choice];
  assert.deepEqual(chooseLetter(county, id, choice), {});
  assert.equal(letters(county)[id].phase, 'active');
  assert.ok(claimLetter(county, id).why);
  act(county, selected);
  assert.equal(letters(county)[id].phase, 'ready');
  assert.ok(chooseLetter(county, id, 1 - choice).why);
  const before = { ...county.res, fame: county.fame };
  assert.deepEqual(claimLetter(county, id), { reward: selected.reward });
  for (const [key, amount] of Object.entries(selected.reward)) before[key] += amount;
  assert.ok(claimLetter(county, id).why);
  assert.deepEqual({ ...county.res, fame: county.fame }, before);
  assert.equal(letters(county)[id].album.length, letter.album.length + (selected.repeat ? 0 : 1));
  return selected;
}

test('all four stories branch, all 24 keepsakes are reachable at rank zero and repeat visits pay only once', () => {
  const zhGifts = new Set(), enGifts = new Set();
  for (let id = 0; id < 4; id++) {
    const county = createCounty();
    const followups = new Set();
    for (const first of [0, 1]) {
      for (const second of [0, 1]) {
        const opening = complete(county, id, first);
        assert.equal(opening.repeat, second === 1);
        if (opening.repeat) assert.deepEqual(opening.reward, {});
        const followup = letters(county)[id];
        assert.equal(followup.chapter, 2);
        followups.add(followup.title);
        assert.ok(restartLetter(county, id).why);
        assert.equal(complete(county, id, second).repeat, false);
        assert.equal(letters(county)[id].phase, 'done');
        assert.equal(letters(county)[id].choice, second);
        assert.ok(chooseLetter(county, id, first).why);
        assert.deepEqual(restartLetter(county, id), {});
      }
    }
    assert.equal(followups.size, 2);
    assert.equal(county.rank, 0);
    const zh = letters(county)[id].album, en = letters(county, 'en')[id].album;
    assert.equal(zh.length, 6);
    for (let i = 0; i < zh.length; i++) {
      for (const key of ['label', 'title', 'gift', 'result']) {
        assert.match(zh[i][key], /[\u4e00-\u9fff]/);
        assert.match(en[i][key], /[A-Za-z]/);
        assert.doesNotMatch(en[i][key], /[\u4e00-\u9fff]/);
      }
      zhGifts.add(zh[i].gift);
      enGifts.add(en[i].gift);
    }
    assert.deepEqual(complete(county, id, 1).reward, {});
    assert.deepEqual(complete(county, id, 1).reward, {});
  }
  assert.equal(zhGifts.size, 24);
  assert.equal(enGifts.size, 24);
});

test('only new work counts, including upgrades, completed after the ruling and never merely started', () => {
  const county = createCounty();
  const old = upgrade(county, { type: 'plot', key: 1, kind: 'paddy' }).work;
  assert.deepEqual(chooseLetter(county, 0, 0), {});
  assert.equal(letters(county)[0].working, false);
  advance(county, old.ends);
  assert.equal(letters(county)[0].phase, 'active');
  const work = upgrade(county, { type: 'plot', key: 1, kind: 'house' }).work;
  assert.equal(letters(county)[0].working, true);
  advance(county, work.ends - 1);
  assert.ok(claimLetter(county, 0).why);
  advance(county, work.ends);
  assert.deepEqual(claimLetter(county, 0), { reward: { grain: 45 } });
  assert.ok(county.time < 60);
  assert.equal(county.petition, null);
  assert.deepEqual(zone(county, 1, 'farm'), {});
  assert.deepEqual(chooseLetter(county, 0, 0), {});
  assert.ok(zone(county, 4, 'farm').why);
  assert.deepEqual(zone(county, 1, 'farm'), {});
  assert.ok(claimLetter(county, 0).why);
  assert.deepEqual(zone(county, 2, 'farm'), {});
  assert.deepEqual(claimLetter(county, 0), { reward: { wood: 14 } });
});

test('old saves read without a rewrite, and queued jobs complete offline in just their own slot', () => {
  const cache = new Map();
  const storage = {
    getItem: (key) => cache.get(key) ?? null,
    setItem: (key, value) => cache.set(key, value),
    removeItem: (key) => cache.delete(key)
  };
  const { slots } = openSaveSlots(storage);
  const county = createCounty();
  const original = JSON.stringify(county);
  assert.ok(letters(county).every((item) => item.phase === 'new'));
  assert.equal(JSON.stringify(county), original);
  slots[1].update((data) => { data.county = JSON.parse(original); });
  chooseLetter(county, 0, 1);
  chooseLetter(county, 3, 1);
  upgrade(county, { type: 'plot', key: 1, kind: 'market' });
  upgrade(county, { type: 'plot', key: 2, kind: 'paddy' });
  const queued = upgrade(county, { type: 'plot', key: 3, kind: 'house' }).work;
  assert.equal(queued.ends, null);
  assert.equal(letters(county)[0].working, true);
  slots[0].update((data) => { data.county = county; });
  const saves = openSaveSlots(storage);
  const loaded = structuredClone(saves.slots[0].data.county);
  assert.ok(countyLooksRight(loaded));
  const ordinary = structuredClone(loaded);
  delete ordinary.mail;
  const until = 24 * 3600;
  assert.deepEqual(advance(loaded, until, { active: false }), advance(ordinary, until, { active: false }));
  const { mail, ...simulation } = loaded;
  assert.deepEqual(simulation, ordinary);
  assert.equal(loaded.petition.id, 'seedFair');
  assert.equal(letters(loaded)[0].phase, 'ready');
  assert.equal(letters(loaded)[3].phase, 'ready');
  claimLetter(loaded, 0);
  saves.slots[0].update((data) => { data.county = loaded; });
  const [one, two, three] = openSaveSlots(storage).slots;
  assert.deepEqual(letters(one.data.county, 'en')[0].album, letters(loaded, 'en')[0].album);
  assert.equal(letters(one.data.county)[3].phase, 'ready');
  assert.equal(JSON.stringify(two.data.county), original);
  assert.equal(three.data.county, null);
});

test('empty tax taps, a non-existent official, the wrong office and reappointing the same clerk do not count', () => {
  const county = createCounty();
  chooseLetter(county, 3, 0);
  assert.equal(collectTax(county), 0);
  assert.ok(claimLetter(county, 3).why);
  advance(county, 20);
  assert.ok(collectTax(county) > 0);
  assert.deepEqual(claimLetter(county, 3), { reward: { fame: 60 } });
  const { talent } = recruit(county);
  const office = { type: 'office', key: 'registrar' };
  post(county, talent.id, office);
  chooseLetter(county, 3, 0);
  assert.ok(post(county, 'absent', office).why);
  post(county, talent.id, office);
  post(county, talent.id, { type: 'office', key: 'deputy' });
  assert.ok(claimLetter(county, 3).why);
  post(county, talent.id, office);
  assert.deepEqual(claimLetter(county, 3), { reward: { coin: 45 } });
});

test('a changed ruling drops prior work, and promotion carries only the album', () => {
  const county = createCounty();
  chooseLetter(county, 0, 0);
  const { work } = upgrade(county, { type: 'plot', key: 1, kind: 'paddy' });
  chooseLetter(county, 0, 1);
  chooseLetter(county, 0, 0);
  advance(county, work.ends);
  assert.ok(claimLetter(county, 0).why);
  act(county, letters(county)[0].choices[0]);
  claimLetter(county, 0);
  chooseLetter(county, 0, 1);
  county.termDone = true;
  const next = promote(county, 100);
  assert.deepEqual(letters(next)[0].album, letters(county)[0].album);
  assert.equal(letters(next)[0].phase, 'new');
  assert.equal(letters(county)[0].phase, 'active');
  assert.deepEqual(complete(next, 0, 0).reward, {});
  complete(next, 0, 1);
  assert.equal(letters(county)[0].album.length, 1);
});

test('invalid inputs, damaged optional entries and changes to a preview cannot change the reward table', () => {
  const county = createCounty();
  for (const bad of [-1, 0.5, 4, '0', null, undefined]) {
    assert.ok(chooseLetter(county, bad, 0).why);
    assert.ok(chooseLetter(county, 0, bad).why);
    assert.ok(claimLetter(county, bad).why);
    assert.ok(restartLetter(county, bad).why);
  }
  assert.deepEqual(county, createCounty());
  county.mail = [{ path: [10], album: [200], choice: 1, ready: true }];
  letters(county)[0].choices[0].reward.grain = 9999;
  assert.ok(claimLetter(county, 0).why);
  assert.deepEqual(complete(county, 0, 0).reward, { grain: 45 });
  assert.ok(countyLooksRight(county));
});
