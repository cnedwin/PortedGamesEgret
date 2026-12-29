import assert from 'node:assert/strict';
import test from 'node:test';
import { newLog, manifests, offer } from '../src/sim/career.mjs';
import { words } from '../src/i18n.mjs';
import { createWeather } from '../src/sim/weather.mjs';
import { createVoyage } from '../src/sim/naval.mjs';
import { setPassage } from '../src/sim/passage.mjs';
import { embark } from '../src/sim/crossing.mjs';

function atSea(c, battle) {
  const o = offer(c, 1, 1);
  const v = createVoyage(manifests(c, words(c.lang).ships), o.seed, 'explore');
  v.weather = createWeather(o.seed);
  setPassage(v, c.port, 1);
  embark(c, v, o);
  // Exercise the larger fleet layout and a nearby contact at a berth.
  if (battle) c.line.push(1);
  v.ships[0].x = v.goal.x;
  v.ships[0].z = v.goal.z;
  return {
    c,
    v,
    offer: o,
    page: 'sea',
    dest: 1,
    ammoIndex: 0,
    spotted: 0,
    list: 0,
    epoch: 1,
    visitor: v.roam.contacts.find((v) => v.merchant),
    heading: () => v.goal,
    nearby: () => v.roam.sites[0],
    nextTarget: () => (battle ? { ...v.ships[0], enemy: true } : null),
    canBoard: () => false,
  };
}

await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { paint, helmCaptions } = await import('../src/screens.mjs');

test('quay, viewpoint and sailing controls keep 44 CSS px and stay apart in both languages', () => {
  for (const [width, height, scale, inset] of [
    [1170, 540, 393 / 540, 0],
    [1450, 540, 325 / 540, 24],
    [1750, 540, 269.4 / 540, 0],
    [960, 540, 360 / 540, 12],
    [960, 540, 1, 14],
    [390, 845, 393 / 390, 26],
    [429, 760, 568 / 760, 16],
  ]) {
    const safe = { x: inset, y: inset, width: width - 2 * inset, height: height - 2 * inset };
    for (const lang of ['zh', 'en'])
      for (const page of ['home', 'market', 'chart', 'lookout', 'sea', 'engaged', 'course', 'redirect', 'parley', 'scope', 'pause', 'lost']) {
        const c = newLog();
        c.lang = lang;
        const buttons = [];
        const noop = () => {};
        const ui = {
          atlasView: { draw: noop },
          begin: noop,
          end: noop,
          text: noop,
          ornament: noop,
          masthead: () => false,
          block: noop,
          button(id, name, x, y, w, h) {
            buttons.push({ id, name, x, y, w, h });
          },
        };
        const afloat = page === 'sea' || page === 'engaged';
        const a = page === 'home' || page === 'lookout' ? { c, page, look: 0, panorama: true } : atSea(c, page === 'engaged');
        if (page === 'chart' || page === 'market')
          Object.assign(a, { stock: [...c.cargo.keys()], stockPage: 0, route: 0, companion: 0, forecast: () => 'fair' });
        if (!afloat) a.page = page;
        if (page === 'engaged') {
          a.v.wrecks.push({ id: 7, x: a.v.goal.x + 5, z: a.v.goal.z, readyAt: 0, expiresAt: 600, silver: 76 });
        }
        paint(ui, a, { width, height, scale, safe });
        const primary = { home: 'roam', market: 'buy0', chart: 'depart', lookout: 'changeHeight', course: 'resumeCourse', redirect: 'closeHelm',
          parley: 'farewell', scope: 'closeHelm', pause: 'resume', lost: 'resume' };
        assert.ok(buttons.some((b) => b.id === (primary[page] ?? 'anchor')));
        if (afloat) {
          const ids = new Set(buttons.map((b) => b.id));
          for (const id of ['dock', 'inspectSea', 'collect', 'course', 'pause', 'pilot', 'braceLeft', 'braceRight', 'braceMode']) assert.ok(ids.has(id), id);
          if (page === 'engaged') {
            assert.ok(ids.has('switch') && ids.has('starboard') && ids.has('salvage7'));
            const names = Object.fromEntries(buttons.map(b => [b.id, b.name]));
            const planned = helmCaptions(a, { width, height, scale, safe }).map(row => row[0]);
            assert.ok(planned.length <= 15);
            for (const id of ['braceLeft', 'braceRight', 'braceMode', 'port', 'starboard', 'up', 'down', 'course'])
              assert.ok(planned.includes(names[id]), id + ' ' + names[id]);
            assert.notEqual(names.port, names.braceLeft);
            assert.notEqual(names.starboard, names.braceRight);
          }
        }
        for (const b of buttons) {
          const note = [width, height, lang, page, b.id].join(' ');
          assert.ok(Math.min(b.w, b.h) * scale >= 43.99, note);
          assert.ok(
            b.x >= safe.x && b.y >= safe.y && b.x + b.w <= safe.x + safe.width && b.y + b.h <= safe.y + safe.height,
            note,
          );
          for (const other of buttons)
            if (b !== other)
              assert.ok(
                b.x + b.w <= other.x || other.x + other.w <= b.x || b.y + b.h <= other.y || other.y + other.h <= b.y,
                note + ' overlaps ' + other.id,
              );
        }
      }
  }
});
