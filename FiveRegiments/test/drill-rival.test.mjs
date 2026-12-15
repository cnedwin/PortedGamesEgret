import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createBrain } from '../src/sim/brain.mjs';
import { createDrillRival } from '../src/sim/drill-rival.mjs';
import { createFight, TICK } from '../src/sim/fight.mjs';

const rival = { id: 'foe0' };
const contact = (actionId, direction) => ({
  type: 'hit', actionId, direction, by: 'hero', who: rival.id
});

function observe(memory, time, events = [], target = {}) {
  memory.observe({ time, events }, rival, { id: 'hero', ...target });
}

test('drill memory counts distinct contacts, recognises octants and expires between exchanges', () => {
  const m = createDrillRival();
  observe(m, 0, [{ ...contact(1, 'UR'), graze: true }, { ...contact(1, 'UR'), type: 'block' }]);
  assert.equal(m.expected, null);
  observe(m, 1, [contact(2, 'DR')]);
  assert.equal(m.expected, null);
  observe(m, 2, [contact(3, 'UR')]);
  assert.equal(m.expected, null);
  observe(m, 3, [contact(4, 'DR')]);
  assert.equal(m.expected, 'UR');
  observe(m, 4, [contact(5, 'T')]);
  assert.equal(m.expected, null);
  observe(m, 5, [contact(6, 'T')]);
  assert.equal(m.expected, 'T');
  observe(m, 8.3);
  assert.equal(m.expected, null);
});

test('a sustained guard invites a tempo change with a cooldown, a whiff opens only a short response', () => {
  const m = createDrillRival();
  const guard = { guard: true, guardDirection: 'DL' };
  observe(m, 0, [], guard);
  assert.ok(!m.cover && !m.probe);
  observe(m, .12, [], guard);
  assert.equal(m.cover, 'DL');
  assert.ok(!m.probe);
  observe(m, 1, [], guard);
  assert.ok(m.probe);
  m.bait(1);
  observe(m, 1.5, [], guard);
  assert.ok(!m.probe);
  observe(m, 3.5, [], guard);
  assert.ok(m.probe);
  observe(m, 4, [{ who: 'hero', type: 'whiff' }]);
  assert.ok(!m.press);
  observe(m, 4.15);
  assert.ok(m.press && !m.probe);
  observe(m, 4.6);
  assert.ok(!m.press && !m.probe);
});

test('a repeated direction can bait an actual wrong guard, and a long new pose permits correction', () => {
  const g = createFight({ hero: { regiment: 'tiger', at: [0, 1.5] },
    foes: [{ regiment: 'yulin', at: [0, 0] }], precision: true, sparring: true });
  const brain = createBrain(g.men[1], { level: .55, rng: () => .4 });
  const tick = (time, ...events) => {
    g.time = time;
    g.events = events;
    return brain.think(g, TICK);
  };
  tick(0, contact(1, 'UR'));
  tick(.8, contact(2, 'UR'));
  g.hero.act = { kind: 'swing', precision: true, direction: 'DL', line: 'L' };
  assert.ok(!tick(1.2).guard);
  assert.equal(tick(1.5).guardDirection, 'UL');
  assert.equal(brain.decision, 'predict');
  assert.equal(tick(2).guardDirection, 'DR');
  assert.equal(brain.decision, 'adjust');
});
