import test from 'node:test';
import assert from 'node:assert/strict';
import { newLog, offer } from '../src/sim/career.mjs';
import { createVoyage } from '../src/sim/naval.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { setPassage } from '../src/sim/passage.mjs';
import { embark, surveyMark } from '../src/sim/crossing.mjs';

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { paintHelm } = await import('../src/helm-ui.mjs');

function scene(lang = 'zh') {
  const c = newLog(),
    o = offer(c, 1, 1);
  c.lang = lang;
  const v = createVoyage([{ kind: 'sloop' }], o.seed, 'explore');
  v.weather = createWeather(o.seed);
  setPassage(v, 0, 1);
  embark(c, v, o);
  return {
    c,
    v,
    dest: 1,
    survey: surveyMark(v, 1),
    heading: () => v.roam.target,
    page: 'scope',
    epoch: 2,
    list: 0,
    visitor: v.roam.contacts[0],
  };
}
function paint(a, width = 390, height = 760) {
  const buttons = {};
  paintHelm(
    {
      text() {},
      block() {},
      button(id, name, x, y, w, h, press) {
        assert.ok(x >= 0 && y >= 0 && x + w <= width + 0.01 && y + h <= height + 0.01, id + ' outside screen');
        for (const b of Object.values(buttons))
          assert.ok(
            b.x + b.w <= x + 0.01 || b.y + b.h <= y + 0.01 || x + w <= b.x + 0.01 || y + h <= b.y + 0.01,
            id + ' overlaps ' + b.id,
          );
        assert.ok(!buttons[id], id);
        buttons[id] = { id, name, x, y, w, h, press };
      },
    },
    a,
    { width, height },
  );
  return buttons;
}
test('lookout filters and every diversion page fit both languages and orientations', () => {
  for (const lang of ['zh', 'en'])
    for (const [width, height] of [
      [390, 760],
      [960, 540],
      [375, 812],
    ]) {
      const a = scene(lang);
      a.v.ships[0].yaw = -Math.PI * 16;
      const draw = () => paint(a, width, height);
      for (const [filter, condition] of [
        ['Pirates', (t) => t.enemy],
        ['Traders', (t) => t.merchant],
        ['Islets', (t) => !t.patrol],
      ]) {
        draw()['filter' + filter].press();
        let picked;
        a.choose = (t) => (picked = t);
        draw().signal0.press();
        assert.ok(condition(picked));
      }
      a.page = 'redirect';
      a.list = 0;
      const ports = new Set();
      do {
        const controls = draw();
        for (const id of Object.keys(controls)) if (id.startsWith('toPort')) ports.add(id);
        controls.signalsNext.press();
      } while (a.list > 0 && a.list < 28);
      assert.equal(ports.size, 26);
      assert.ok(!ports.has('toPort0') && !ports.has('toPort1'));
      a.page = 'parley';
      draw();
    }
});
test('a first raid press is harmless, confirmation expires on leaving and applies to one vessel only', () => {
  const a = scene(),
    actions = [];
  a.page = 'parley';
  a.hail = (k) => actions.push(k);
  paint(a).raid.press();
  assert.deepEqual(actions, []);
  a.epoch++;
  paint(a).raid.press();
  assert.deepEqual(actions, []);
  a.visitor = a.v.roam.contacts.find((n) => n.merchant && n !== a.visitor);
  paint(a).raid.press();
  assert.deepEqual(actions, []);
  paint(a).raid.press();
  assert.deepEqual(actions, ['raid']);
});
