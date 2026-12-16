import assert from 'node:assert/strict';
import { test } from 'node:test';
import { letterTarget } from '../src/letter-guide.mjs';
import { chooseLetter, claimLetter, letters } from '../src/sim/governance.mjs';
import {
  advance, collectTax, createCounty, maxLevel, plotPosition, post, recruit,
  upgrade, wardIsOpen, zone, PLOTS_PER_DISTRICT
} from '../src/sim/world.mjs';

const build = (kind) => ({ action: 'build', kind });

function follow(county, id, index) {
  const choice = letters(county, 'en')[id].choices[index];
  assert.deepEqual(chooseLetter(county, id, index), {});
  const before = structuredClone(county);
  const target = letterTarget(county, choice);
  assert.deepEqual(county, before);
  assert.deepEqual(target, letterTarget(county, letters(county)[id].choices[index]));
  if (choice.action === 'build') {
    assert.equal(target.type, choice.kind === 'forest' ? 'node' : 'plot');
    const { work } = upgrade(county, { ...target, kind: choice.kind });
    assert.ok(work);
    advance(county, work.ends);
  } else if (choice.action === 'zone') {
    assert.equal(target.type, 'ward');
    assert.ok(wardIsOpen(county, target.key));
    assert.notEqual(county.districts[target.key].zone, choice.kind);
    assert.deepEqual(zone(county, target.key, choice.kind), {});
  } else if (choice.action === 'tax') {
    assert.deepEqual(target, { type: 'yamen', key: 0 });
    advance(county, county.time + 20);
    assert.ok(collectTax(county));
  } else {
    assert.deepEqual(target, { tab: 'talent' });
    const person = recruit(county).talent;
    assert.deepEqual(post(county, person.id, { type: 'office', key: choice.kind }), {});
  }
  assert.equal(letters(county)[id].phase, 'ready');
  assert.deepEqual(claimLetter(county, id), { reward: choice.reward });
}

test('every opening and follow-up can be fulfilled at the suggested destination in both languages', () => {
  for (let id = 0; id < 4; id++) {
    for (const first of [0, 1]) {
      for (const second of [0, 1]) {
        const county = createCounty();
        follow(county, id, first);
        follow(county, id, second);
        assert.equal(letters(county)[id].phase, 'done');
      }
    }
  }
});

test('vacant sites are close to related holdings, consider zoning and do not suggest occupied land', () => {
  const county = createCounty();
  for (const kind of ['house', 'paddy']) {
    const { key } = letterTarget(county, build(kind));
    assert.equal(county.plots[key].kind, null);
    const origin = plotPosition(county.plots.findIndex((p) => p.kind === kind));
    const site = plotPosition(key);
    assert.equal(Math.abs(origin.x - site.x) + Math.abs(origin.y - site.y), 1);
  }
  const market = letterTarget(county, build('market'));
  assert.equal(Math.floor(market.key / PLOTS_PER_DISTRICT), 1);
  zone(county, 0, 'farm');
  const farm = letterTarget(county, build('paddy'));
  assert.equal(Math.floor(farm.key / PLOTS_PER_DISTRICT), 0);
  upgrade(county, { ...farm, kind: 'paddy' });
  assert.notEqual(letterTarget(county, build('paddy')).key, farm.key);
});

test('full wards allow a genuine matching upgrade, but never another kind, a locked lot or an active job', () => {
  const county = createCounty();
  const field = county.plots.findIndex((p) => p.kind === 'paddy');
  for (let i = 0; i < county.plots.length; i++) {
    if (!county.plots[i].kind && wardIsOpen(county, Math.floor(i / PLOTS_PER_DISTRICT))) {
      county.plots[i] = { kind: 'house', level: 1 };
    }
  }
  assert.deepEqual(letterTarget(county, build('market')), { tab: 'build' });
  assert.deepEqual(letterTarget(county, build('paddy')), { type: 'plot', key: field });
  const { work } = upgrade(county, { type: 'plot', key: field });
  assert.deepEqual(letterTarget(county, build('paddy')), { tab: 'build' });
  advance(county, work.ends);
  county.plots[field].level = maxLevel(county);
  assert.deepEqual(letterTarget(county, build('paddy')), { tab: 'build' });
});

test('woodland guidance respects survey, level, ongoing works, affordability and the builder queue', () => {
  const county = createCounty(), forest = build('forest');
  county.nodes[0].level = maxLevel(county);
  assert.deepEqual(letterTarget(county, forest), { tab: 'build' });
  county.nodes[1].found = true;
  assert.deepEqual(letterTarget(county, forest), { type: 'node', key: 1 });
  county.nodes[0].level = 2;
  assert.deepEqual(letterTarget(county, forest), { type: 'node', key: 0 });
  upgrade(county, { type: 'node', key: 0 });
  assert.deepEqual(letterTarget(county, forest), { type: 'node', key: 1 });
  county.res.coin = 0;
  assert.deepEqual(letterTarget(county, forest), { tab: 'build' });
  assert.deepEqual(letterTarget(county, build('house')), { tab: 'build' });
  county.res.coin = 1000;
  for (let key = 1; key <= 7; key++) assert.ok(upgrade(county, { type: 'plot', key, kind: 'house' }).work);
  assert.deepEqual(letterTarget(county, forest), { tab: 'build' });
  assert.deepEqual(letterTarget(county, build('paddy')), { tab: 'build' });
});

test('when all wards match, the suggested ward can be restored via mixed use without disturbing a farm', () => {
  const county = createCounty();
  follow(county, 0, 0);
  for (const key of [0, 1, 2]) zone(county, key, 'farm');
  chooseLetter(county, 0, 0);
  const choice = letters(county)[0].choices[0];
  const { type, key } = letterTarget(county, choice);
  assert.equal(type, 'ward');
  assert.ok(wardIsOpen(county, key));
  assert.notEqual(key, 2);
  assert.equal(county.districts[key].zone, choice.kind);
  zone(county, key, null);
  assert.equal(letters(county)[0].phase, 'active');
  assert.deepEqual(letterTarget(county, choice), { type: 'ward', key });
  zone(county, key, choice.kind);
  assert.equal(letters(county)[0].phase, 'ready');
});
