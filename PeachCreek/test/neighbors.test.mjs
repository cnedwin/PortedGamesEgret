import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { letterTarget } from '../src/letter-guide.mjs';
import { SEASONS } from '../src/sim/data.mjs';
import { chooseLetter, claimLetter, letters, restartLetter } from '../src/sim/governance.mjs';
import { carryNeighbors, neighbors, visitNeighbor } from '../src/sim/neighbors.mjs';
import {
  advance, collectTax, createCounty, demolish, post, promote, recruit, upgrade, zone
} from '../src/sim/world.mjs';
const { openSaveSlots } = await import('../src/saves.mjs');

function fulfil(s, id, index) {
  const pick = letters(s)[id].choices[index];
  assert.deepEqual(chooseLetter(s, id, index), {});
  const target = letterTarget(s, pick);
  if (pick.action === 'build') {
    const { work } = upgrade(s, { ...target, kind: pick.kind });
    advance(s, work.ends);
  } else if (pick.action === 'tax') {
    advance(s, s.time + 20);
    assert.ok(collectTax(s));
  } else if (pick.action === 'zone') {
    if (s.districts[target.key].zone === pick.kind) zone(s, target.key, null);
    zone(s, target.key, pick.kind);
  } else {
    const person = s.talents[0] ?? recruit(s).talent;
    if (person.post?.key === pick.kind) post(s, person.id, null);
    post(s, person.id, { type: 'office', key: pick.kind });
  }
  assert.deepEqual(claimLetter(s, id), { reward: pick.reward });
}

// A visit may edit only the optional social record, never advance time or spend county resources.
function choose(s, id, phase, index = 0) {
  const { neighbors: records, ...rest } = structuredClone(s);
  const before = neighbors(s)[id];
  assert.equal(before.phase, phase);
  assert.ok(before.choices[index]);
  assert.deepEqual(visitNeighbor(s, id, index), {});
  const { neighbors: next, ...actual } = s;
  assert.deepEqual(actual, rest);
  const card = neighbors(s)[id];
  assert.ok(card.bond >= before.bond);
  assert.equal(card.bond, neighbors(s, 'en')[id].bond);
  return card;
}

test('four neighbours remember the opening decision, invitation and season across all sixteen letter paths', () => {
  for (let id = 0; id < 4; id++) {
    const openings = new Set(), endings = new Set(), days = new Set();
    for (const first of [0, 1]) for (const second of [0, 1]) {
      const s = createCounty();
      const season = first * 2 + second;
      advance(s, season * SEASONS.length);
      assert.equal(choose(s, id, 'meet', first).phase, 'letter');
      assert.deepEqual(visitNeighbor(s, id), { why: 'letter' });
      fulfil(s, id, first);
      openings.add(neighbors(s)[id].body);
      assert.equal(choose(s, id, 'invite', second).phase, 'visit');
      const event = choose(s, id, 'visit');
      assert.equal(event.phase, 'season');
      assert.equal(event.season, season);
      days.add(event.title);
      advance(s, s.time + SEASONS.length, { active: false });
      assert.equal(neighbors(s)[id].title, event.title);
      const followup = choose(s, id, 'season', first);
      assert.equal(followup.phase, 'letter');
      assert.equal(followup.bond, 4);
      fulfil(s, id, second);
      const found = neighbors(s)[id];
      endings.add(found.body);
      const friend = choose(s, id, 'place', 1);
      assert.equal(friend.bond, 5);
      assert.equal(friend.token.tile, id * 6 + 2 + season);
      assert.equal(friend.notes.length, 5);
      assert.equal(friend.notes[0], followup.notes[0]);
      assert.ok(friend.notes[3].includes(event.title));
      const en = neighbors(JSON.parse(JSON.stringify(s)), 'en')[id];
      assert.equal(en.token.tile, friend.token.tile);
      assert.notEqual(en.token.gift, friend.token.gift);
      assert.doesNotMatch(JSON.stringify(en), /[\u4e00-\u9fff]/u);
      assert.deepEqual(letters(s)[id].album.map(({ tile, gift }) => ({ tile, gift })), friend.gifts);
    }
    assert.equal(days.size, 4);
    assert.equal(openings.size, 2);
    assert.equal(endings.size, 4);
  }
});

test('all six collected gifts can rotate without removing one, resetting the bond or replaying the visit', () => {
  for (let id = 0; id < 4; id++) {
    const s = createCounty();
    for (const first of [0, 1]) for (const second of [0, 1]) {
      fulfil(s, id, first);
      fulfil(s, id, second);
      restartLetter(s, id);
    }
    const album = letters(s)[id].album;
    assert.equal(album.length, 6);
    choose(s, id, 'meet', 1);
    choose(s, id, 'invite', 0);
    choose(s, id, 'visit');
    choose(s, id, 'season', 1);
    for (let i = 0; i < 6; i++) {
      const card = choose(s, id, 'place', i);
      assert.equal(card.token.tile, album[i].tile);
      assert.equal(card.phase, 'close');
      assert.equal(card.bond, 5);
      const chat = choose(s, id, 'close', 0);
      assert.notEqual(card.body, chat.body);
      const replacing = choose(s, id, 'close', 1);
      assert.deepEqual(replacing.token, card.token);
      assert.deepEqual(replacing.notes, card.notes);
      assert.deepEqual(letters(s)[id].album, album);
    }
  }
});

test('meeting places follow completed sites and upgrades, with a fallback when a building goes away', () => {
  const s = createCounty();
  const spots = () => neighbors(s).map((item) => item.spot.kind);
  assert.deepEqual(spots(), ['paddy', 'forest', 'yamen', 'house']);
  const old = neighbors(s)[0], field = upgrade(s, old.spot).work;
  const market = upgrade(s, { type: 'plot', key: 2, kind: 'market' }).work;
  assert.equal(neighbors(s)[2].spot.kind, 'yamen');
  advance(s, field.ends);
  assert.notEqual(neighbors(s)[0].growth, old.growth);
  advance(s, market.ends);
  assert.equal(neighbors(s)[2].spot.kind, 'market');
  demolish(s, old.spot.key);
  demolish(s, 2);
  assert.deepEqual(spots(), ['yamen', 'forest', 'yamen', 'house']);
  s.rank = 2;
  s.res.coin = 5000;
  s.res.wood = 500;
  advance(s, upgrade(s, { type: 'plot', key: 1, kind: 'school' }).work.ends);
  assert.equal(neighbors(s)[3].spot.kind, 'school');
});

test('old saves, isolated slots, resumable visits and promotion keep state separate', () => {
  const s = createCounty();
  const initial = JSON.stringify(s);
  assert.ok(neighbors(s).every((n) => n.phase === 'meet' && !n.token && n.bond === 0));
  assert.equal(JSON.stringify(s), initial);
  fulfil(s, 2, 0);
  fulfil(s, 2, 0);
  choose(s, 2, 'meet');
  choose(s, 2, 'invite', 1);
  const map = new Map(), storage = {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => map.set(k, v),
    removeItem: (k) => map.delete(k)
  };
  const { slots } = openSaveSlots(storage);
  slots[0].update((data) => { data.county = s; });
  slots[1].update((data) => { data.county = JSON.parse(initial); });
  const reopened = openSaveSlots(storage).slots;
  assert.equal(neighbors(reopened[1].data.county)[2].phase, 'meet');
  const loaded = structuredClone(reopened[0].data.county);
  assert.deepEqual(neighbors(loaded), neighbors(s));
  choose(loaded, 2, 'visit');
  choose(loaded, 2, 'season');
  const original = choose(loaded, 2, 'place');
  loaded.termDone = true;
  const next = promote(loaded, loaded.time);
  carryNeighbors(loaded, next);
  const nextCard = neighbors(next)[2];
  assert.equal(nextCard.spot.kind, 'yamen');
  assert.deepEqual(nextCard.token, original.token);
  assert.deepEqual(nextCard.notes, original.notes);
  choose(next, 2, 'close', 1);
  assert.equal(neighbors(loaded)[2].phase, 'close');
});

test('invalid choices, edited cards and corrupt optional state grant no gifts or friendships', () => {
  const s = createCounty();
  for (const bad of [-1, null, .5, 4, '0', false]) {
    assert.ok(visitNeighbor(s, bad, 0).why);
    assert.ok(visitNeighbor(s, 0, bad).why);
  }
  assert.deepEqual(s, createCounty());
  choose(s, 0, 'meet');
  s.neighbors[1] = { meet: 1, invitation: 1, first: 0, season: 3, tile: 12, event: 1 };
  s.neighbors[2] = { meet: -1 };
  const cards = neighbors(s);
  cards[1].choices.push('bad');
  cards[1].spot.key = 99;
  assert.equal(neighbors(s)[1].phase, 'letter');
  assert.equal(neighbors(s)[1].token, null);
  assert.equal(neighbors(s)[2].phase, 'meet');
  assert.equal(neighbors(s)[0].phase, 'letter');
  assert.deepEqual(neighbors(null), []);
});
