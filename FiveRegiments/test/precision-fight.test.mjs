import assert from 'node:assert/strict';
import { test } from 'node:test';
import { baseLine, OCTANTS } from '../src/precision-input.mjs';
import { createFight, recoveryGuardWindow, step, TICK } from '../src/sim/fight.mjs';
import { createReplay, drillCommand } from '../src/sim/sparring.mjs';

function drill(regiment = 'yulin', distance = 1.5, buffer = .1, sparring = true) {
  return createFight({
    hero: { regiment, at: [0, distance] },
    foes: [{ regiment: regiment === 'yulin' ? 'tiger' : 'yulin', at: [0, 0] }],
    precision: true, sparring, buffer
  });
}

function tap(direction, i) {
  const line = baseLine(direction);
  return { face: Math.PI, line, meleeLine: line, meleeDirection: direction,
    meleeRelease: true, meleeDown: i === 0, meleeUp: i === 1 };
}

function exchange(game, direction, guardDirection) {
  const events = [];
  for (let i = 0; i < 90; i++) {
    const foe0 = guardDirection && { face: 0, guard: i >= 21, guardDirection, guardLine: baseLine(guardDirection) };
    events.push(...step(game, { hero: tap(direction, i), foe0 }));
  }
  return events.filter(e => ['hit', 'whiff', 'deflect', 'block'].includes(e.type));
}

for (const regiment of ['yulin', 'tiger']) {
  test(regiment + ' registers one spatial contact at 1.5 m and one miss at 3 m in every sector', () => {
    for (const direction of OCTANTS) {
      const game = drill(regiment);
      const contacts = exchange(game, direction);
      assert.deepEqual(contacts.map(e => [e.type, e.actionId, e.direction]), [['hit', 1, direction]]);
      const { point, who } = contacts[0];
      assert.equal(who, 'foe0');
      assert.equal(point.length, 3);
      assert.ok(point.every(Number.isFinite));
      assert.ok(Math.hypot(point[0], point[2]) <= game.men[1].body + .04);
      assert.ok(point[1] >= .08 && point[1] <= 1.84);
      const misses = exchange(drill(regiment, 3), direction);
      assert.deepEqual(misses.map(e => [e.type, e.actionId, e.direction]), [['whiff', 1, direction]]);
    }
  });
}

test('diagonal guard must match the mirrored sector, including its vertical component', () => {
  for (const guard of ['UL', 'UR', 'L', 'DL']) {
    const events = exchange(drill(), 'UR', guard);
    assert.deepEqual(events.map(e => e.type), [guard === 'UL' ? 'deflect' : 'hit'], guard);
  }
});

test('withdrawing before release retires the action without contact, even with a simultaneous release edge', () => {
  const game = drill();
  step(game, { hero: tap('UR', 0) });
  const events = step(game, { hero: { ...tap('UR', 1), meleeCancel: true, manualCancel: true } });
  assert.deepEqual(events.map(e => [e.type, e.actionId]), [['feint', 1]]);
  assert.equal(game.hero.act, null);
  assert.equal(game.hero.queuedSwing, null);
  assert.deepEqual(exchange(game, 'DL').map(e => [e.actionId, e.direction]), [[2, 'DL']]);
});

test('the selected buffer admits a late tap exactly once and drops an earlier tap', () => {
  for (const buffer of [.08, .1, .12]) {
    for (const inside of [false, true]) {
      const game = drill('tiger', 3, buffer);
      let second = -1;
      const events = [];
      for (let i = 0; i < 120; i++) {
        const a = game.hero.act;
        if (second < 0 && a?.struck) {
          const remaining = a.recover - (a.t + TICK - a.strikeAt);
          if (remaining <= buffer + (inside ? 0 : 2 * TICK)) second = i;
        }
        events.push(...step(game, { hero: second < 0 ? tap('R', i) : tap('UL', i - second) }));
      }
      assert.ok(second > 0);
      assert.deepEqual(events.filter(e => e.type === 'whiff').map(e => e.direction), inside ? ['R', 'UL'] : ['R']);
    }
  }
});

test('replay keeps three seconds in order and its mutable pose data is isolated from the simulation', () => {
  const game = drill();
  const control = drill();
  const replay = createReplay();
  const capacity = Math.round(3 / TICK);
  for (let i = 0; i < capacity + 5; i++) {
    step(game, { hero: tap('UR', i) });
    step(control, { hero: tap('UR', i) });
    replay.capture(game, i, .2);
  }
  assert.equal(replay.length, capacity);
  assert.equal(replay.at(-1), null);
  assert.equal(replay.at(capacity), null);
  const frames = Array.from({ length: capacity }, (_, i) => replay.at(i));
  assert.ok(frames.every((frame, i) => frame.yaw === i + 5 && Math.abs(frame.time - (i + 6) * TICK) < 1e-8));
  assert.deepEqual(frames[0].men[0].act.contacts, []);
  const hit = frames.find(frame => frame.note === 'drill_landed');
  assert.deepEqual(hit.men[0].act.contacts, ['foe0']);
  assert.equal(JSON.stringify(game), JSON.stringify(control));
  const last = frames.at(-1).men[0];
  last.prev.attack = true;
  last.knock[0] = 99;
  last.origin.x = 99;
  assert.equal(JSON.stringify(game), JSON.stringify(control));
});

test('drill suppresses consumables and specials while allowing one complete jump and landing', () => {
  const game = drill();
  const events = [];
  let peak = 0;
  for (let i = 0; i < 60; i++) {
    const hero = drillCommand({ step: i === 0, skill: 0, art: true, offArt: true, kick: true, heal: true });
    assert.deepEqual([hero.skill, hero.art, hero.offArt, hero.kick, hero.heal], [-1, false, false, false, false]);
    events.push(...step(game, { hero }));
    peak = Math.max(peak, game.hero.act?.air ?? 0);
  }
  assert.deepEqual(events.map(e => e.type), ['step', 'land']);
  assert.ok(Math.abs(peak - .38) < 1e-6);
  assert.ok(Math.abs(game.hero.z - 1.5 - 2.7) < 1e-6);
  assert.equal(game.hero.act, null);
});

// Use the actual PC command shape. A held button keeps its gesture after the down edge.
// The first sample after release no longer carries any melee gesture.
function pc(i, direction = 'R', up = 1) {
  const input = { face: Math.PI, skillGuardCancel: true, recoveryHandoff: true };
  if (i < 0 || i > up) return input;
  return { ...input, ...tap(direction, i), direction, attack: i < up, meleeUp: i === up };
}

// Locate the boundaries from a free swing so tuning the two characters' speeds
// cannot silently turn a test of the preceding tick into a test of a legal press.
function windows(regiment, buffer = .1) {
  const game = drill(regiment, 3, buffer);
  let guard, queue, strike;
  for (let i = 0; i < 90; i++) {
    const a = game.hero.act;
    if (recoveryGuardWindow(game.hero)) guard ??= i;
    if (a?.struck && a.recover - (a.t + TICK - a.strikeAt) <= buffer + 1e-6) queue ??= i;
    step(game, { hero: pc(i) });
    if (game.hero.act?.struck) strike ??= i;
    if (!game.hero.act) {
      assert.ok(guard > strike && queue > guard);
      return { guard, queue, strike, recovered: i };
    }
  }
  assert.fail('swing failed to recover');
}

test('a PC press held across the buffer boundary prepares the next drill swing once, until release', () => {
  for (const role of ['yulin', 'tiger']) {
    const { queue, strike, recovered } = windows(role);
    for (const start of [queue - 1, strike]) {
      const game = drill(role, 3);
      const release = recovered + 12;
      const swings = [];
      for (let i = 0; i < 150; i++) {
        const hero = i < start ? pc(i) : pc(i - start, 'UL', release - start);
        for (const e of step(game, { hero })) if (e.type === 'swing') swings.push([i, e.line]);
        if (i > recovered && i < release) {
          assert.equal(game.hero.act?.awaitingRelease, true, role);
          assert.equal(game.hero.act.direction, 'UL');
        }
      }
      assert.deepEqual(swings, [[1, 'R'], [release, 'L']]);
    }
  }
});

test('early release and Q withdrawal drop pending swings, and ordinary duels retain their edge trigger', () => {
  const { queue } = windows('yulin');
  for (const scenario of ['release', 'withdraw', 'ordinary']) {
    const game = drill('yulin', 3, .1, scenario !== 'ordinary');
    const events = [];
    for (let i = 0; i < 140; i++) {
      const age = i - (queue - 2);
      let hero = age < 0 ? pc(i) : pc(age, 'UL', scenario === 'release' ? 1 : 30);
      if (scenario === 'withdraw' && age >= 3) hero = { ...pc(-1), meleeCancel: age === 3, manualCancel: age === 3 };
      events.push(...step(game, { hero }));
    }
    assert.deepEqual(events.filter(e => e.type === 'swing').map(e => e.line), ['R'], scenario);
    assert.equal(game.hero.queuedSwing, null);
    assert.equal(game.hero.act, null);
  }
});

test('PC guard held just before the recovery window raises on the first legal drill tick', () => {
  for (const role of ['yulin', 'tiger']) for (const buffer of [.08, .1, .12]) {
    const { guard, recovered } = windows(role, buffer);
    const last = Math.floor(buffer / TICK);
    for (const scenario of ['ordinary', 'release', 'hold', 'edge', 'early']) {
      const game = drill(role, 3, buffer, scenario !== 'ordinary');
      const start = guard - ({ edge: last, early: last + 1 }[scenario] ?? 1);
      let raised = null;
      for (let i = 0; i <= recovered; i++) {
        const held = i >= start && (scenario !== 'release' || i < guard);
        step(game, { hero: { ...pc(i), guard: held, guardDirection: 'UL', guardLine: 'L' } });
        if (game.hero.guard) raised ??= i;
      }
      const expected = { hold: guard, edge: guard, release: null, ordinary: recovered, early: recovered };
      assert.equal(raised, expected[scenario], [role, buffer, scenario].join(' '));
      if (raised !== null) assert.equal(game.hero.guardDirection, 'UL');
    }
  }
});

test('a valid early PC feint in the drill guards on the contact tick even after mouse release', () => {
  const [touch] = exchange(drill('tiger'), 'R');
  const contact = Math.round(touch.time / TICK) - 1;
  for (const sparring of [false, true]) {
    const game = drill('yulin', 1.5, .1, sparring);
    const hp = game.hero.hp;
    let events;
    for (let i = 0; i <= contact; i++) {
      const hero = { ...pc(i - contact + 6), guard: i === contact, guardDirection: 'L', guardLine: 'L' };
      events = step(game, { hero, foe0: { ...tap('R', i), face: 0 } });
    }
    assert.deepEqual(events.filter(e => e.who === 'hero').map(e => e.type), ['feint', sparring ? 'deflect' : 'hit']);
    assert.equal(game.hero.hp === hp, sparring);
  }
});

test('review records first person and manual zoom independently of the live settings',()=>{
  const game=drill(), replay=createReplay();
  replay.capture(game,.8,.12,'first',.81);
  replay.capture(game,.9,.16,'third',1.27);
  assert.deepEqual([0,1].map(i=>[replay.at(i).view,replay.at(i).zoom]),[['first',.81],['third',1.27]]);
});

test('passive tracking changes cover without refreshing timed defence in a drill',()=>{
  const game=drill('tiger',3);
  const guard=direction=>step(game,{hero:{face:Math.PI,guard:true,guardDirection:direction,guardLine:baseLine(direction),assistedGuard:true}});
  guard('R');
  const raised=game.hero.guardAt;
  for(let i=0;i<25;i++)guard('R');
  guard('UL');
  assert.equal(game.hero.guardDirection,'UL');
  assert.equal(game.hero.guardAt,raised);
  step(game,{hero:{}});
  guard('UL');
  assert.ok(game.hero.guardAt>raised+.3);
});

test('the shorter minimum opponent cue is local to paired practice and preserves player swing timings',()=>{
  for(const sparring of [true,false]){
    const game=drill('yulin',3,.1,sparring);
    step(game,{foe0:{attack:true,line:'R',face:0,readableAttack:true},hero:pc(0)});
    assert.equal(game.men[1].act.wind,sparring?.32:.4);
    assert.equal(game.hero.act.wind,game.hero.r.blows.R.wind);
  }
});
