import assert from 'node:assert/strict';
import test from 'node:test';
import { createCounty } from '../src/sim/world.mjs';
import { chooseLetter, claimLetter, onCountyAction } from '../src/sim/governance.mjs';
import { atmosphere } from '../src/map-motion.mjs';
import { LAYOUT, MAP } from '../src/paint.mjs';
import { daylight, lifeContext, planDay } from '../src/folk-life.mjs';

function neighbor(state, id, hour, weather = 'clear') {
  return planDay({ id, role: 'resident' }, lifeContext(state, daylight(hour), weather), id);
}

test('the rounds change with light and weather, leaving the county and simulation stream untouched', () => {
  const state = createCounty(), original = structuredClone(state);
  assert.equal(neighbor(state, 0, 5).action, 'plant');
  assert.equal(neighbor(state, 1, 10).action, 'measure');
  assert.equal(neighbor(state, 2, 11).action, 'market');
  assert.equal(neighbor(state, 3, 17).action, 'teach');
  assert.equal(neighbor(state, 0, 20).action, 'home');
  assert.equal(neighbor(state, 2, 23).prop, 'lantern');
  assert.equal(neighbor(state, 3, 10, 'rain').prop, 'umbrella');
  assert.equal(neighbor(state, 1, 14, 'snow').prop, 'umbrella');
  assert.ok(neighbor(state, 2, 15, 'mist').pace < 1);
  assert.deepEqual(state, original);
});

test('a ruling leads to a site visit, a delivery at the yamen and an enduring red knot', () => {
  const state = createCounty();
  chooseLetter(state, 0, 0);
  state.works.push({});
  onCountyAction(state, 'start', 'paddy', 3);
  const visit = neighbor(state, 0, 10);
  assert.equal(visit.action, 'visit');
  assert.equal(visit.path[0][0], LAYOUT.plots[3].x + 13);
  onCountyAction(state, 'build', 'paddy', 3);
  const deliver = neighbor(state, 0, 10);
  assert.equal(deliver.action, 'deliver');
  assert.equal(deliver.badge, 'letter');
  claimLetter(state, 0);
  const greeted = neighbor(state, 0, 10);
  assert.equal(greeted.affinity, 1);
  assert.equal(greeted.badge, 'knot');
  assert.equal(greeted.action, 'plant');
});

test('opening a school and a market draws the tutor and peddler to new sites', () => {
  const state = createCounty();
  const before = [2, 3].map((id) => neighbor(state, id, 10));
  state.plots[1] = { kind: 'market', level: 1 };
  state.plots[2] = { kind: 'school', level: 1 };
  const after = [2, 3].map((id) => neighbor(state, id, 10));
  assert.notDeepEqual(after[0].path, before[0].path);
  assert.notDeepEqual(after[1].path, before[1].path);
  assert.equal(after[1].action, 'teach');
});

test('all circuits close and stay in bounds, including outlying wards and the quays', () => {
  const state = createCounty();
  for (const weather of ['clear', 'rain', 'snow', 'mist']) {
    for (const hour of [0, 6, 10, 12, 15, 18]) {
      const context = lifeContext(state, daylight(hour), weather);
      LAYOUT.plots.forEach((home, index) => {
        for (const role of ['farmer', 'artisan', 'resident', 'merchant']) {
          const { path } = planDay({ role, home }, context, index);
          assert.deepEqual(path[0], path.at(-1));
          for (const [x, y] of path) assert.ok(x > 0 && y > 0 && x < MAP.width && y < MAP.height);
        }
      });
    }
  }
});

test('even the last riverside home puts all four neighbors in camera range after dark', () => {
  const state = createCounty();
  state.plots[0] = { kind: null, level: 0 };
  state.plots[state.plots.length - 1] = { kind: 'house', level: 1 };
  for (let id = 0; id < 4; id++) {
    const plan = neighbor(state, id, 22);
    for (const [x, y] of plan.path) assert.ok(x > 0 && y > 0 && x < MAP.width && y < MAP.height);
  }
});

test('weather stamps are lazy, bounded, responsive to rotation and idle under reduced motion', () => {
  const stamps = [], layer = {};
  const sky = atmosphere(() => {
    const stamp = {};
    stamps.push(stamp);
    return stamp;
  }, layer);
  sky.select('rain', true);
  assert.deepEqual(sky.status(), { visible: false, count: 0, capacity: 0 });
  for (const [weather, count] of [['mist', 7], ['rain', 44], ['snow', 40], ['clear', 0], ['rain', 44]]) {
    sky.select(weather, false);
    assert.equal(sky.status().count, count);
    assert.equal(stamps.filter((s) => s.visible).length, count);
    for (const [width, height] of [[640, 1160], [1160, 640]]) {
      sky.advance(.08, { width, height });
      assert.ok(stamps.filter((s) => s.visible).every((s) => Number.isFinite(s.x + s.y + s.alpha)));
    }
  }
  assert.equal(stamps.length, 44);
  sky.select('rain', true);
  assert.equal(layer.visible, false);
  assert.equal(sky.status().count, 0);
  const old = structuredClone(stamps);
  sky.advance(.5, { width: 800, height: 600 });
  assert.deepEqual(stamps, old);
});

test('the pupil returns for evening lessons after the first keepsake', () => {
  const state = createCounty();
  const pupil = { role: 'resident', relative: 3 };
  const plan = () => planDay(pupil, lifeContext(state, 'evening', 'clear'), 4);
  assert.equal(plan().action, 'home');
  chooseLetter(state, 3, 0);
  onCountyAction(state, 'tax', null);
  claimLetter(state, 3);
  assert.equal(plan().action, 'listen');
  assert.equal(plan().prop, 'lantern');
  assert.ok(plan().scale < 1);
});
