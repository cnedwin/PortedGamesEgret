import assert from 'node:assert/strict';
import { test } from 'node:test';
import { newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import { createDuel, stepDuel } from '../src/sim/duel.mjs';
import { createVoyage } from '../src/sim/naval.mjs';
import { focus, rewardCaps, surveyRadius, surveySail, talentText, trigger } from '../src/sim/talents.mjs';

const ranks = [0, 1, 2, 3];
function signed(id, rank = 0) {
  const c = newLog();
  c.xp[id] = 0;
  c.training ??= { rank: Array(8).fill(0) };
  c.training.rank[id] = rank;
  return focus(c, id);
}
function once(t, event, obj) {
  assert.equal(trigger(t, event, obj), true);
  assert.equal(t.used, true);
  const after = structuredClone({ t, obj });
  for (const next of [event, 'depart', 'duel', 'damage', 'hurt', 'survey']) assert.equal(trigger(t, next, obj), false);
  assert.deepEqual({ t, obj }, after);
}

test('focus needs recruitment but no station, is per voyage and supports an old log', () => {
  const c = newLog();
  delete c.training;
  const before = structuredClone(c);
  for (const id of [0, 1, 7, -1, 8, NaN, '0', undefined, 1.5]) {
    assert.deepEqual(focus(c, id), { id: 0, rank: 0, used: false, silver: 0, trust: 0 });
  }
  const first = focus(c, 0);
  once(first, 'survey');
  assert.equal(first.silver, 18);
  assert.equal(focus(c, 0).used, false);
  assert.deepEqual(c, before);
  c.xp[7] = 0;
  assert.equal(focus(c, 7).id, 7);
  c.training = { rank: [2, 0, 0, 0, 0, 0, 0, 3] };
  assert.equal(focus(c, 4).rank, 2); // locked, falls back to Shen
  const saved = focus(c, 7);
  c.training.rank[7] = 0;
  assert.equal(saved.rank, 3);
  assert.equal(focus(c, 7).rank, 0);
  assert.equal(signed(0, 100).rank, 3);
  for (const rank of [-1, '3', 1.3, Infinity]) assert.equal(signed(0, rank).rank, 0);
});

test('an absent companion stays ashore and reward caps follow the active rank', () => {
  const c = newLog();
  c.xp[3] = 0;
  c.training = { rank: [1, 0, 0, 3, 0, 0, 0, 0], away: 3 };
  const fallback = focus(c, 3);
  assert.deepEqual(fallback, { id: 0, rank: 1, used: false, silver: 0, trust: 0 });
  assert.deepEqual(rewardCaps(fallback), { silver: 22, trust: 0 });
  c.training.away = -1;
  assert.deepEqual(rewardCaps(focus(c, 3)), { silver: 34, trust: 0 });
  for (const rank of ranks)
    for (let id = 0; id < 8; id++) {
      const silver = [18 + 4 * rank, 0, 0, 22 + 4 * rank, 0, 6 * rank, 0, 0][id];
      const trust = id === 5 ? (rank === 3 ? 2 : 1) : 0;
      assert.deepEqual(rewardCaps(signed(id, rank)), { silver, trust });
    }
  for (const t of [undefined, { id: 8 }, { id: '5' }]) assert.deepEqual(rewardCaps(t), { silver: 0, trust: 0 });
});

test('a chart accelerates all friendly vessels once or pays for a new survey', () => {
  for (const rank of ranks) {
    const voyage = createVoyage([{ kind: 'sloop' }, { kind: 'brig' }, { kind: 'fluyt' }], 77, 'escort');
    const old = voyage.ships.map((s) => s.topSpeed);
    const t = signed(0, rank);
    once(t, 'depart', { voyage, charted: true });
    for (const [i, ship] of voyage.ships.entries()) {
      const expected = old[i] * (ship.enemy ? 1 : 1 + (8 + 2 * rank) / 100);
      assert.equal(ship.topSpeed, expected);
    }
    assert.equal(t.silver, 0);
    const fresh = signed(0, rank);
    assert.equal(trigger(fresh, 'depart', { voyage, charted: false }), false);
    assert.equal(fresh.used, false);
    once(fresh, 'survey');
    assert.equal(fresh.silver, 18 + 4 * rank);
    assert.equal(fresh.trust, 0);
  }
});

test('a pilot widens the first survey window, and the painter earns a separate receipt', () => {
  assert.equal(surveyRadius(), 16);
  assert.equal(surveySail(), 0.51);
  for (const rank of ranks) {
    const pilot = signed(1, rank),
      painter = signed(5, rank);
    assert.equal(surveyRadius(pilot), 26 + 2 * rank);
    assert.equal(surveySail(pilot), 0.76);
    assert.equal(trigger(pilot, 'damage', { hp: 42 }), false);
    assert.equal(surveyRadius(pilot), 26 + 2 * rank);
    once(pilot, 'survey');
    assert.equal(surveyRadius(pilot), 16);
    assert.equal(surveySail(pilot), 0.51);
    assert.equal(surveyRadius(painter), 16);
    once(painter, 'survey');
    assert.equal(painter.trust, rank === 3 ? 2 : 1);
    assert.equal(painter.silver, 6 * rank);
  }
});

test('fencing opens the first actual duel with a timed heavy cut, never the next duel', () => {
  for (const rank of ranks) {
    const t = signed(2, rank),
      d = createDuel();
    once(t, 'duel', d);
    assert.equal(d.riposte, 2.5 + 0.5 * rank);
    for (let i = 0; i < 100 && !d.player.windup; i++) stepDuel(d, { attack: true });
    assert.equal(d.player.heavy, true);
    assert.ok(d.player.windup > 0);
    const next = createDuel();
    assert.equal(trigger(t, 'duel', next), false);
    assert.equal(next.riposte, 0);
  }
});

test('spice samples are worth silver without consuming stock or resetting a dodge', () => {
  for (const rank of ranks) {
    const t = signed(3, rank),
      c = newLog();
    c.cargo[1] = 1;
    const context = { spice: c.cargo[1] > 0, cargo: c.cargo };
    once(t, 'depart', context);
    assert.equal(c.cargo[1], 1);
    assert.equal(t.silver, 22 + 4 * rank);
    const d = createDuel();
    assert.equal(trigger(t, 'duel', d), false);
    stepDuel(d, { dodge: true });
    assert.equal(trigger(t, 'hurt', d), false);
    assert.ok(d.dodgeCd > 0);
  }
});

test('without spices the first dodge clears its cooldown once, only in the opening duel', () => {
  for (const rank of ranks) {
    const t = signed(3, rank),
      d = createDuel();
    assert.equal(trigger(t, 'depart', { spice: false }), false);
    assert.equal(trigger(t, 'duel', d), false);
    assert.equal(trigger(t, 'hurt', d), false);
    d.hp = 84;
    stepDuel(d, { dodge: true });
    assert.ok(d.dodgeCd > 0);
    once(t, 'hurt', d);
    assert.equal(d.dodgeCd, 0);
    assert.equal(d.hp, 84 + 2 * rank);
    assert.equal(t.silver, 0);
    for (let i = 0; i < 24; i++) stepDuel(d);
    stepDuel(d, { dodge: true });
    assert.ok(d.dodgeCd > 0);
    assert.equal(trigger(t, 'hurt', d), false);
    assert.ok(d.dodgeCd > 0);
  }
  const t = signed(3, 3),
    first = createDuel(),
    second = createDuel();
  assert.equal(trigger(t, 'duel', first), false);
  assert.equal(trigger(t, 'duel', second), false);
  stepDuel(second, { dodge: true });
  assert.equal(trigger(t, 'hurt', second), false);
  assert.ok(second.dodgeCd > 0);
  const full = { hp: 98, dodgeCd: 0.01 };
  once(signed(3, 3), 'hurt', full);
  assert.equal(full.hp, 100);
  assert.equal(trigger(signed(3, 3), 'hurt', { hp: 0, dodgeCd: 1 }), false);
});

test('shipwright uses a 70 percent threshold even on a 90 HP hull and caps repairs', () => {
  for (const rank of ranks) {
    const t = signed(4, rank);
    for (const ship of [
      { hp: 0, maxHp: 90 },
      { hp: 63.001, maxHp: 90 },
      { hp: 1, maxHp: 90, enemy: true },
    ]) {
      const before = structuredClone(ship);
      assert.equal(trigger(t, 'damage', ship), false);
      assert.deepEqual(ship, before);
    }
    const ship = { hp: 63, maxHp: 90 };
    once(t, 'damage', ship);
    assert.equal(ship.hp, Math.min(90, 63 + 18 + 4 * rank));
    const low = { hp: 1, maxHp: 100 };
    once(signed(4, rank), 'damage', low);
    assert.equal(low.hp, 19 + 4 * rank);
    assert.equal(trigger(t, 'damage', { hp: 1, maxHp: 100 }), false);
  }
});

test('medicine is applied at or below 35 HP and never revives a defeated captain', () => {
  for (const rank of ranks) {
    const t = signed(6, rank);
    for (const hp of [-1, 0, 35.01, 100]) assert.equal(trigger(t, 'hurt', { hp }), false);
    assert.equal(trigger(t, 'damage', { hp: 4, maxHp: 100 }), false);
    const d = { hp: 35 };
    once(t, 'hurt', d);
    assert.equal(d.hp, 62 + 4 * rank);
    const close = { hp: 1 };
    once(signed(6, rank), 'hurt', close);
    assert.equal(close.hp, 28 + 4 * rank);
  }
});

test('sewing only mends damaged sails on a live ally, up to the full sail', () => {
  for (const rank of ranks) {
    const t = signed(7, rank);
    for (const ship of [
      { hp: 0, sailHp: 0 },
      { hp: 4, sailHp: 1 },
      { hp: 4, sailHp: 0.5, enemy: true },
    ]) {
      assert.equal(trigger(t, 'damage', ship), false);
    }
    const ship = { hp: 1, sailHp: 0 };
    once(t, 'damage', ship);
    assert.equal(ship.sailHp, (30 + 10 * rank) / 100);
    const torn = { hp: 40, sailHp: 0.98 };
    once(signed(7, rank), 'damage', torn);
    assert.equal(torn.sailHp, 1);
  }
});

test('real receipts add the exact earned bonus once, and cancelled passages add nothing', () => {
  for (const id of [0, 3, 5])
    for (const rank of ranks) {
      const c = newLog();
      c.xp[id] = 2 * rank;
      c.training.rank[id] = rank;
      c.training.practice[id] = rank;
      if (rank >= 2) c.tales.jobs[id] = 1;
      if (rank === 3) c.tales.replies[id] = true;
      if (id === 3) c.cargo[1] = 1;
      assert.ok(validLog(c));
      const before = structuredClone(c),
        other = structuredClone(c);
      const o = offer(c, 1, id === 3 ? 0 : 1);
      o.discovery = id !== 3;
      const control = structuredClone(o);
      o.talent = focus(c, id);
      if (id === 3) once(o.talent, 'depart', { spice: true });
      else once(o.talent, 'survey', o);
      assert.deepEqual(c, before);
      const base = settle(other, control, 0),
        paid = settle(c, o, 0);
      assert.equal(paid.purse, base.purse + o.talent.silver);
      assert.equal(c.gold, other.gold + o.talent.silver);
      assert.equal(c.reputation[1], other.reputation[1] + o.talent.trust);
      assert.deepEqual(c.cargo, before.cargo);
      assert.equal(c.training.practice[id], rank + 1);
      assert.ok(validLog(c));
      const arrived = structuredClone(c);
      assert.equal(settle(c, o, 0), false);
      assert.deepEqual(c, arrived);
    }
});

test('both languages give a short, rank-sensitive description for all eight talents', () => {
  for (const lang of ['zh', 'en']) {
    const names = new Set();
    for (let id = 0; id < 8; id++) {
      const details = ranks.map((rank) => {
        const { name, detail, done } = talentText(id, lang, rank);
        names.add(name);
        assert.ok(name && done && detail);
        assert.ok(detail.length <= (lang === 'zh' ? 23 : 48), detail);
        assert.match(detail, /\d/);
        assert.doesNotMatch(detail, /undefined|NaN/);
        return detail;
      });
      assert.equal(new Set(details).size, 4);
      assert.equal(talentText(id, lang).detail, details[0]);
    }
    assert.equal(names.size, 8);
  }
});
