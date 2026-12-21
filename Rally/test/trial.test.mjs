import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
import { senseCourse } from './course-input.mjs';
const { Scene3D } = await import('@egret/engine/world3d');
const { RACERS } = await import('../src/data.mjs');
const { createTrack } = await import('../src/track.mjs');
const { createRace, idleControls } = await import('../src/sim.mjs');
const { setupTrial } = await import('../src/trial.mjs');
const { createTrialView } = await import('../src/trial-view.mjs');

function memory() {
  const items = new Map();
  return {
    items, writes: 0,
    getItem(key) { return items.get(key) ?? null; },
    setItem(key, value) { this.writes++; items.set(key, value); },
  };
}

function start(storage, { id = 'jiangnan', racer = 0, klass = 1, intro = 1, seed = 5 } = {}) {
  const track = createTrack(id);
  const race = createRace({ track, klass, seed, laps: 5, trial: true, entries: [{ racer, human: true }] });
  const data = setupTrial(race, storage, id, klass, racer);
  race.update(intro, idleControls());
  race.startCountdown();
  race.update(3, idleControls());
  data.update();
  assert.equal(race.state, 'race');
  assert.equal(race.time, 0);
  return race;
}

// Drive using the same read-only steering policy as the browser tests.
function finish(race, onFrame) {
  const data = race.trialData;
  for (let i = 0; i < 180 * 30 && race.state !== 'done'; i++) {
    const input = senseCourse({ race });
    race.update(1 / 30, { ...idleControls(), steer: input.turn, throttle: +input.throttle, brake: +input.brake });
    data.update();
    onFrame?.(race, data);
  }
  assert.equal(race.state, 'done');
  assert.equal(race.finishedCount, 1);
  assert.equal(race.human.finishTime, race.time);
  assert.equal(race.human.bestLap, race.time);
  assert.equal(data.valid, true);
  const crossings = race.events.filter(e => e.type === 'split');
  assert.deepEqual(crossings.map(e => e.sector), [1, 2, 3]);
  assert.deepEqual(crossings.map(e => e.time), data.splits);
  assert.equal(crossings.reduce((n, e) => n + e.apexes, 0), data.apexCount);
  assert.equal(data.lastSplit.elapsed, race.time);
  assert.equal(data.ghost, null);
  return data;
}

test('one driver, same back grid slot, no roulette and no automatic driving', () => {
  const storage = memory(), race = start(storage), track = race.track;
  const entries = RACERS.map((_, i) => ({ racer: (i + 1) % RACERS.length, human: i === RACERS.length - 1 }));
  const field = createRace({ track, entries });
  assert.equal(race.laps, 1);
  assert.equal(race.karts.length, 1);
  for (const key of ['x', 'y', 'z', 'heading', 'total']) assert.equal(race.human[key], field.human[key]);
  assert.ok(field.boxes.length > 0);
  assert.equal(race.boxes.length, 0);
  assert.equal(race.coins.length, field.coins.length);
  assert.throws(() => createRace({ track, trial: true, entries }), RangeError);
  assert.throws(() => createRace({ track, trial: true, entries: [entries[0]] }), RangeError);
  assert.throws(() => setupTrial(field, storage, track.id, 1, 0), RangeError);
  assert.throws(() => setupTrial(race, storage, 'longjing', 1, 0), RangeError);
  race.give(race.human, 'cloud');
  assert.equal(race.human.item, undefined);
  assert.equal(race.hit(race.human, 'spin'), false);
  race.update(10);
  race.trialData.update();
  assert.equal(race.human.speed, 0);
  assert.equal(race.trialData.splits.length, 0);
  assert.equal(storage.writes, 0);
});

for (const id of ['jiangnan', 'qiantang', 'longjing']) {
  test(id + ' saves only a full lap, then replays its three sectors independently of seed and intro', () => {
    const storage = memory(), a = start(storage, { id });
    const first = finish(a);
    assert.ok(first.saved && first.record);
    assert.equal(first.previousBest, null);
    assert.equal(first.delta, null);
    assert.equal(first.bestTime, a.time);
    assert.equal(storage.writes, 1);
    const b = start(storage, { id, seed: 227, intro: 4.5 });
    assert.equal(b.trialData.previousBest, a.time);
    assert.deepEqual(b.trialData.previousSplits, first.splits);
    let ghostFrames = 0;
    const second = finish(b, ({ human }, { ghost }) => {
      if (!ghost) return;
      ghostFrames++;
      assert.ok(Math.hypot(ghost.x - human.x, ghost.z - human.z) < 1);
    });
    assert.ok(ghostFrames > 900);
    assert.equal(b.time, a.time);
    assert.equal(second.record, false);
    assert.deepEqual(second.splits, first.splits);
    assert.equal(second.delta, 0);
    b.update(5);
    second.update();
    assert.equal(b.time, a.time);
    assert.equal(storage.writes, 1);
  });
}

test('a long first run can be replayed and improved, slower runs cannot erase the new best', () => {
  const storage = memory(), slow = start(storage);
  slow.update(155, idleControls());
  finish(slow);
  const fast = start(storage);
  assert.equal(fast.trialData.previousBest, slow.time);
  assert.ok(fast.trialData.ghost);
  const best = finish(fast);
  assert.ok(best.record && best.saved);
  assert.ok(best.delta < 0);
  assert.equal(best.bestTime, fast.time);
  const next = start(storage);
  next.update(20, idleControls());
  const last = finish(next);
  assert.equal(last.record, false);
  assert.equal(last.bestTime, fast.time);
  assert.ok(last.delta > 0);
  assert.equal(storage.writes, 2);
  for (const variant of [{ id: 'qiantang' }, { klass: 2 }, { racer: 1 }])
    assert.equal(start(storage, variant).trialData.previousBest, null);
});

test('invalid progress, partial runs, malformed saves and unavailable storage are handled safely', () => {
  const storage = memory(), invalid = start(storage);
  invalid.human.total = invalid.track.length + 1;
  invalid.update(1 / 30, idleControls());
  invalid.trialData.update();
  assert.equal(invalid.trialData.valid, false);
  assert.equal(invalid.trialData.record, false);
  assert.equal(storage.writes, 0);
  const partial = start(storage);
  partial.update(2, { ...idleControls(), throttle: 1 });
  partial.trialData.update();
  assert.equal(storage.writes, 0);
  finish(start(storage));
  const [[key, value]] = storage.items;
  const bad = JSON.parse(value);
  bad.poses.length -= 6;
  for (const raw of ['{', 'null', JSON.stringify(bad)]) {
    storage.items.set(key, raw);
    const clean = start(storage).trialData;
    assert.equal(clean.ghost, null);
    assert.equal(clean.previousBest, null);
  }
  const blocked = () => { throw new Error('Storage unavailable'); };
  const data = finish(start({ getItem: blocked, setItem: blocked }));
  assert.ok(data.record && !data.saved);
});

test('overlap hides the ghost, a visible ghost has no shadows or depth writes, disposal leaves the scene intact', () => {
  const storage = memory(), scene = new Scene3D(), view = createTrialView(scene);
  const a = start(storage);
  finish(a);
  const b = start(storage);
  view.update(b, 1 / 30);
  assert.equal(scene.children.length, 0);
  b.update(1.5, idleControls());
  b.trialData.update();
  view.update(b, 1 / 30);
  const node = scene.children.find(n => n.name === 'Personal best');
  assert.ok(node?.visible);
  assert.ok(node.children.every(m => !m.castShadow && !m.material.depthWrite && m.material.opacity > 0 && m.material.opacity < 1));
  assert.equal(b.karts.length, 1);
  const c = start(storage);
  view.update(c, 1 / 30);
  assert.ok(scene.children.every(n => !n.visible));
  view.dispose();
  view.dispose();
  assert.equal(scene.children.length, 0);
});

test('a driven lap reviews one bend with its matching previous ghost, including legacy poses',()=>{
 const storage=memory();
 const first=finish(start(storage));
 assert.ok(first.review.current.speed>0);
 assert.equal(first.review.best,null);
 const next=finish(start(storage));
 assert.deepEqual(next.review.current.line,next.review.best.line);
 const [[key,value]]=storage.items;
 const legacy=JSON.parse(value);delete legacy.turns;
 storage.items.set(key,JSON.stringify(legacy));
 assert.ok(finish(start(storage)).review.best.estimated);
});

test('wide entries, held drifts and clean exits get distinct coaching',async()=>{
 const {trackCorners,reviewTurn}=await import('../src/trial-corners.mjs');
 for(const [lateral,drifting,reason] of [[-2,false,'wide'],[3,true,'late'],[3,false,'clean']]){
   const trace=trackCorners([{s:20,direction:1}]);
   for(let total=0;total<=52;total++) trace.sample({total,lateral,drifting,heading:0,speed:18,slip:0,steer:0},
     {halfWidth:8,heading:0},{steer:0},reason==='clean'&&total===27);
   const result=reviewTurn(trace.turns);
   assert.equal(result.advice,reason);
   assert.equal(result.current.exit,drifting?null:7);
 }
});
