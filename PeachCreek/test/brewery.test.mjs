import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { advance, brewerySite, createCounty, rates, upgrade } = await import('../src/sim/world.mjs');
const { SEASONS } = await import('../src/sim/data.mjs');

test('brewery comparison leaves the county untouched and matches both completed sites in each season', () => {
  const county = createCounty({ term: 2 });
  county.rank = 2;
  county.districts[0].zone = 'craft';
  county.plots[1] = { kind: 'paddy', level: 1 };
  Object.assign(county.res, { coin: 1200, wood: 200 });
  for (let season = 0; season < SEASONS.effects.length; season++) {
    county.time = season * SEASONS.length;
    const before = structuredClone(county);
    const near = brewerySite(county, 5), far = brewerySite(county, 22);
    assert.deepEqual(county, before);
    assert.deepEqual([near.paddy, near.home, near.haul], [1, 0, 1]);
    assert.ok(near.haul < far.haul && near.output > far.output && near.smoke > far.smoke);
    for (const site of [near, far]) {
      const copy = structuredClone(before);
      const { work } = upgrade(copy, { type: 'plot', kind: 'brewery', key: site.key });
      advance(copy, work.ends + 1);
      assert.equal(copy.plots[site.key].level, 1);
      const r = rates(copy);
      assert.equal(site.output, r.make.wine);
      assert.equal(site.smoke, r.smoke);
    }
  }
});

test('closed and occupied plots are excluded and missing or unfinished neighbours have no routes', () => {
  const s = createCounty();
  assert.equal(brewerySite(s, 2), null);
  s.rank = 2;
  assert.equal(brewerySite(s, 0), null);
  assert.equal(brewerySite(s, 120), null);
  s.plots[0].level = s.plots[27].level = 0;
  const site = brewerySite(s, 2);
  assert.deepEqual([site.paddy, site.home, site.haul], [null, null, null]);
  s.plots[3] = { kind: 'manor', level: 1 };
  assert.equal(brewerySite(s, 2).home, 3);
});
