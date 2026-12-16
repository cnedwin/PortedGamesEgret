// Verify that the painted town and the selectable geometry still coincide.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { hit, LAYOUT, MAP } = await import('../src/paint.mjs');
const { createCounty, DISTRICTS, PLOTS_PER_DISTRICT, RIVERSIDE } = await import('../src/sim/world.mjs');

function atCenter(rect) {
  assert.ok(rect.x >= 0 && rect.y >= 0 && rect.x + rect.w <= MAP.width && rect.y + rect.h <= MAP.height);
  return hit(rect.x + rect.w / 2, rect.y + rect.h / 2);
}

test('all town lots, ward signs, gatehouses and survey badges keep their original targets', () => {
  assert.equal(LAYOUT.plots.length, DISTRICTS * PLOTS_PER_DISTRICT);
  assert.equal(LAYOUT.wards.length, DISTRICTS);
  for (const [type, rects] of [
    ['plot', LAYOUT.plots], ['ward', LAYOUT.wards.map(ward => ward.label)],
    ['node', LAYOUT.nodes], ['tower', LAYOUT.gates]
  ]) {
    for (const [key, rect] of rects.entries()) assert.deepEqual(atCenter(rect), { type, key });
  }
  for (const type of ['yamen', 'camp']) assert.deepEqual(atCenter(LAYOUT[type]), { type });
  assert.deepEqual(hit(0, 0), null);
});

test('the starting town and the southern waterfront preserve distinct construction sites', () => {
  const county = createCounty();
  const active = county.plots.flatMap((plot, i) =>
    county.districts[Math.floor(i / PLOTS_PER_DISTRICT)].open ? [plot] : []);
  assert.equal(active.filter(plot => !plot.kind).length, 34);
  assert.deepEqual(active.filter(plot => plot.kind).map(plot => plot.kind), ['house', 'paddy']);
  assert.equal(RIVERSIDE.size, 8);
  for (const index of RIVERSIDE) {
    const rect = LAYOUT.plots[index];
    assert.ok(rect.y > LAYOUT.river.y + LAYOUT.river.h);
    assert.deepEqual(hit(rect.x + rect.w / 2, rect.y + 4), { type: 'plot', key: index });
  }
});
