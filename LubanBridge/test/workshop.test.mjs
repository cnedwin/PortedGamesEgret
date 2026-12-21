import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { compareTrial, trialOf, canBegin, convoyOf, crossingLog, snapPoint, targetsOf } from '../src/sim/workshop.mjs';
import { emptyDesign } from '../src/sim/design.mjs';
import { LEVELS, SANDBOX } from '../src/sim/levels.mjs';

const { createMemorySaveStorage } = await import('@egret/engine/kit');
const { openSave } = await import('../src/saves.mjs');
const { createRun } = await import('../src/sim/run.mjs');
test('sandbox keeps a custom convoy on reload and rejects empty, oversized or invalid old selections', () => {
  const storage = createMemorySaveStorage();
  const save = openSave(storage);
  for (const convoy of [null, [], ['x'], ['horse', 'ox', 'porter', 'stones']]) assert.deepEqual(convoyOf({ convoy }), SANDBOX.vehicles);
  const expected = ['stones', 'porter', 'stones'];
  save.update((s) => {
    s.convoy = expected;
  });
  const reloaded = openSave(storage);
  const vehicles = convoyOf(reloaded.data);
  const run = createRun(SANDBOX, emptyDesign(), { vehicles });
  try {
    assert.deepEqual(
      run.carts.map((c) => c.kind),
      expected
    );
    vehicles.pop();
    assert.deepEqual(convoyOf(reloaded.data), expected);
    assert.deepEqual(SANDBOX.vehicles, ['porter', 'barrow', 'ox']);
  } finally {
    run.dispose();
  }
});

test('touch hint magnetism has a bounded reach and does not interfere with free drawing or a zoomed cursor', () => {
  const targets = targetsOf(LEVELS[0], { kind: 'member', member: [0, 0, 4, 0, 'plank'] });
  assert.deepEqual(snapPoint({ x: 0.32, y: 0 }, targets, 42, 27), { gx: 0, gy: 0 });
  assert.deepEqual(snapPoint({ x: 0.32, y: 0 }, [], 42, 27), { gx: 1, gy: 0 });
  assert.deepEqual(snapPoint({ x: 0.32, y: 0 }, targets, 150, 27), { gx: 1, gy: 0 });
  assert.deepEqual(snapPoint({ x: 1.56, y: 0 }, targets, 42, 27), { gx: 4, gy: 0 });
  assert.deepEqual(targetsOf(SANDBOX, { kind: 'pier', index: 0 }), [[16, 0]]);
  assert.deepEqual(targetsOf(SANDBOX, { kind: 'pontoon', point: [6, 5] }), [[6, 5]]);
  assert.ok(canBegin(LEVELS[0], emptyDesign(), { gx: 0, gy: 3 }));
  assert.ok(!canBegin(LEVELS[0], emptyDesign(), { gx: -2, gy: 3 }));
  assert.ok(!canBegin(LEVELS[0], emptyDesign(), { gx: 0, gy: -30 }));
});

test('a collapse highlights the first failure, counts later breaks and resets the peak on replay', () => {
  const report = crossingLog();
  report.sample(-0.68);
  report.sample(0.2);
  assert.equal(report.peak, 0.68);
  assert.equal(report.diagnosis('fell', false), 'fixGap');
  assert.equal(report.diagnosis('stuck', true), 'fixSlope');
  assert.equal(report.diagnosis('fell', true), 'fixBrace');
  report.record({ type: 'arrive', vehicle: 0 });
  report.record({ type: 'break', member: 0, pull: false, material: 'wood' });
  report.record({ type: 'break', member: 1, pull: true, material: 'bamboo' });
  assert.deepEqual(report.first, { member: 0, pull: false, material: 'wood' });
  assert.equal(report.peak, 1);
  assert.equal(report.broken, 2);
  assert.equal(report.arrived, 1);
  assert.equal(report.diagnosis('fell', true), 'fixPush');
  assert.equal(report.diagnosis('boat', true), 'fixChannel');
  const fresh = crossingLog();
  fresh.record({ type: 'break', member: 4, pull: true, material: 'chain' });
  assert.equal(fresh.diagnosis('fell', true), 'fixPull');
  assert.equal(fresh.broken, 1);
});

test('pinned trial is independent of edits and only compares the same convoy',()=>{
  const fleet=['cart'],design={members:[[0,0,1,1,'wood'],[1,1,2,1,'wood']]};
  const old=trialOf(design,fleet,5,{arrived:1,peak:.78},true);
  design.members[0][3]=2;
  design.members[1]=[2,1,1,1,'wood'];
  const next=trialOf(design,fleet,6,{arrived:1,peak:.66},true);
  const d=compareTrial(old,next);
  assert.deepEqual(d.added, [design.members[0]]);
  assert.deepEqual(d.removed, [[0,0,1,1,'wood']]);
  assert.equal(d.peak,-12);
  assert.equal(d.cost,1);
  assert.equal(compareTrial(old,{...next,won:false}).peak,null);
  assert.deepEqual(compareTrial(old,{...next,fleet:'[]'}),{different:true});
});
