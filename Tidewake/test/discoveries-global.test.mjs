import test from 'node:test';
import assert from 'node:assert/strict';
import { newLog, offer, settle, validLog } from '../src/sim/career.mjs';
import { culture } from '../src/sim/cultures.mjs';
import {
  claimFind,
  describeFind,
  findModel,
  freshDiscoveries,
  planFinds,
  settleFinds,
  updateFinds,
  validDiscoveries,
} from '../src/sim/discoveries.mjs';
import { lanes, locate, route } from '../src/sim/routes.mjs';
import { distanceNM } from '../src/sim/world.mjs';

test('all 82 finds have distinct names, souvenirs, stories and usable models in both languages', () => {
  const d = freshDiscoveries();
  assert.equal(d.found.length, 82);
  assert.ok(validDiscoveries(d));
  for (const bad of [-1, 0.2, 82, 100, '16', undefined, null, NaN]) {
    assert.equal(describeFind(bad), null);
    assert.equal(findModel(bad), -1);
  }
  for (const lang of ['zh', 'en']) {
    const all = d.found.map((_, id) => describeFind(id, lang));
    for (const key of ['name', 'story', 'treasure']) {
      const fields = all.map((f) => f[key]);
      assert.ok(fields.every(Boolean));
      assert.equal(new Set(fields).size, all.length);
    }
    for (const [id, f] of all.entries()) {
      const model = findModel(id);
      if (id < 16) assert.equal(model, id);
      assert.ok(Number.isInteger(model) && model >= 0 && model <= 15);
      assert.equal(f.type, model < 8 ? 'wonder' : model < 12 ? 'wreck' : 'ruin');
      assert.ok(f.area && f.kind);
      if (lang === 'en') assert.doesNotMatch(Object.values(f).join(' '), /\p{Script=Han}/u);
      if (id >= 16 && id < 40) {
        const local = culture(id - 12, lang);
        assert.equal(f.type, 'ruin');
        assert.equal(f.area, local.port);
        assert.ok(f.story.includes(local.name));
      }
    }
  }
});

test('every new lane has its own fixed discovery, every region offers ruins, wonders and salvage', () => {
  const regions = new Map(),
    seen = new Set(),
    c = newLog();
  for (const [i, [a, b]] of lanes.slice(6).entries()) {
    const expected = 40 + i;
    const tracks = [];
    for (const [from, to] of [
      [a, b],
      [b, a],
    ]) {
      c.port = from;
      const path = route(from, to),
        found = new Map();
      let land = false;
      for (c.day = 0; c.day < 180; c.day++) {
        const f = planFinds(c, to, 1, 0);
        if (f.land >= 0) {
          assert.equal(f.land, 12 + to);
          seen.add(f.land);
          land = true;
        }
        if (f.sea < 0) continue;
        assert.ok(f.sea >= 40 && f.seaAt > 0.08 && f.seaAt < 0.92);
        seen.add(f.sea);
        found.set(f.sea, locate(path, f.seaAt));
      }
      assert.ok(land);
      assert.ok(found.has(expected), 'missing site on ' + from + ' → ' + to);
      tracks.push(found);
      if (to >= 4) {
        const region = culture(to).region;
        if (!regions.has(region)) regions.set(region, new Set(['ruin']));
        regions.get(region).add(describeFind(expected).type);
      }
    }
    const [out, back] = tracks;
    assert.deepEqual(new Set(out.keys()), new Set(back.keys()));
    for (const [id, point] of out) assert.ok(distanceNM(point, back.get(id)) < 0.001);
  }
  assert.equal(regions.size, 12);
  for (const [region, types] of regions) assert.deepEqual(types, new Set(['ruin', 'wonder', 'wreck']), region);
  assert.equal([...seen].filter((id) => id >= 16).length, 66);
});

test('expedition to Manila can collect both a site and the shore record before docking, once', () => {
  const c = newLog();
  let f;
  while (c.day < 100) {
    f = planFinds(c, 4, 1, 0);
    if (f.sea === 40 && f.land === 16) break;
    c.day++;
  }
  assert.equal(f.sea, 40);
  assert.equal(f.land, 16);
  assert.deepEqual(planFinds(structuredClone(c), 4, 1, 0), f);
  const o = offer(c, 4, 1);
  o.finds = f;
  assert.equal(updateFinds(f, f.seaAt), 40);
  assert.equal(claimFind(f), 40);
  assert.equal(updateFinds(f, f.seaAt), -1);
  assert.equal(updateFinds(f, 0.44, true), 16);
  assert.equal(claimFind(f), 16);
  assert.equal(c.discoveries.found.some(Boolean), false);
  assert.equal(settle(c, o, 0), false, 'landing receipt alone is insufficient');
  o.discovery = o.island = true;
  const report = settle(c, o, 0);
  assert.deepEqual(report.finds.ids, [40, 16]);
  assert.ok(report.finds.silver >= 26);
  assert.equal(c.discoveries.found.filter(Boolean).length, 2);
  assert.equal(c.discoveries.found[40] && c.discoveries.found[16], true);
  assert.equal(validLog(JSON.parse(JSON.stringify(c))), true);
  assert.deepEqual(settleFinds(c, f).ids, []);
});

test('Pacific wrecks can yield plans but sea marvels award only silver', () => {
  const c = newLog();
  let wrecks = 0,
    plans = 0,
    wonders = 0;
  for (c.day = 0; c.day < 160; c.day++) {
    const a = c.day % 2 ? 4 : 26,
      b = c.day % 2 ? 24 : 27;
    c.port = a;
    c.discoveries = freshDiscoveries();
    c.learned.fill(false);
    const f = planFinds(c, b, 1, 0);
    if (f.sea < 0) continue;
    updateFinds(f, f.seaAt);
    assert.equal(claimFind(f), f.sea);
    const wrong = { ...f, claimed: [f.sea === 78 ? 79 : 78] };
    assert.deepEqual(settleFinds(c, wrong).ids, []);
    const r = settleFinds(c, f);
    assert.deepEqual(r.ids, [f.sea]);
    if (describeFind(f.sea).type === 'wreck') {
      wrecks++;
      plans += r.blueprints.length;
      if (r.blueprints.length) assert.equal(c.learned[r.blueprints[0]], true);
    } else {
      wonders++;
      assert.equal(r.silver, 26);
      assert.deepEqual(r.blueprints, []);
    }
  }
  assert.ok(wrecks > 0 && plans > 0 && plans < wrecks && wonders > 0);
});
