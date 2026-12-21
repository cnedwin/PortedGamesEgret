import assert from 'node:assert/strict';
import test from 'node:test';
import { HEROINE_IDS, HEROINES } from '../src/data/cast.mjs';
import { DATE_SPOTS, DAYS_IN_TERM } from '../src/data/places.mjs';
import { beginFirstEvening, finishFirstEvening, firstEveningStatus, offerFirstEvening } from '../src/first-evening.mjs';
import { datePlan, finishReunion, inbox, nextMeeting, readMessage, reunion, sendReply } from '../src/messages.mjs';
import * as sim from '../src/sim.mjs';
import { AFTERGLOW } from '../src/story/afterglow-lines.mjs';
import { FIRST_NOTES } from '../src/story/first-notes.mjs';
import { completeDate, dateScript, KEEPSAKES } from '../src/story/keepsake-dates.mjs';

const reload = state => sim.deserialize(sim.serialize(state));
const row = (state, id) => inbox(state).find(item => item.id === id);

function bilingual(pair) {
  assert.equal(pair.length, 2);
  assert.match(pair[0], /\p{Script=Han}/u);
  assert.match(pair[1], /[a-z]/i);
  assert.doesNotMatch(pair[1], /\p{Script=Han}/u);
}

// A reply may change its own record, never the calendar, rewards, clothes,
// existing date answers or another senior's conversation.
function withoutReply(state, girl, kind) {
  const copy = JSON.parse(sim.serialize(state));
  const person = copy.girls[girl];
  const note = kind === 'hello' ? person.firstNote : person.keepsake.second;
  delete note.read;
  delete note.reply;
  delete note.reunited;
  return copy;
}

function visit(state, girl, meeting = nextMeeting(state, girl)) {
  assert.ok(meeting);
  assert.ok(meeting.day <= DAYS_IN_TERM);
  while (sim.clock(state).absolute < sim.clock(meeting).absolute) {
    assert.equal(state.finale, false);
    sim.advance(state);
  }
  assert.equal(sim.whereIs(state, girl), meeting.place);
  assert.ok(sim.placeOpen(state, meeting.place));
  sim.enter(state, meeting.place);
}

function checkReplies(original, id, lines) {
  const { girl, kind } = row(original, id);
  const expected = withoutReply(original, girl, kind);
  bilingual(lines.incoming);
  assert.equal(lines.choices.length, 2);
  for (const key of ['answer', 'reply', 'reunion']) {
    const [a, b] = lines.choices.map(option => option[key]);
    bilingual(a);
    bilingual(b);
    for (const language of [0, 1]) assert.notEqual(a[language], b[language]);
  }
  for (const choice of [0, 1]) {
    let state = reload(original);
    const unread = row(state, id);
    assert.equal(unread.read, false);
    assert.equal(unread.choice, null);
    assert.deepEqual(unread.lines, lines);
    assert.equal(sendReply(state, id, '0'), false);
    assert.equal(sendReply(state, id, 2), false);
    assert.equal(readMessage(state, id), true);
    state = reload(state);
    assert.equal(readMessage(state, id), false);
    assert.equal(reunion(state, girl), null);
    assert.equal(sendReply(state, id, choice), true);
    state = reload(state);
    assert.equal(row(state, id).choice, choice);
    assert.equal(row(state, id).read, true);
    assert.equal(sendReply(state, id, 1 - choice), false);
    assert.deepEqual(withoutReply(state, girl, kind), expected);

    sim.enter(state, 'dorm');
    assert.equal(reunion(state, girl), null);
    assert.equal(finishReunion(state, girl, id), false);
    visit(state, girl);
    const before = withoutReply(state, girl, kind);
    const callback = { id, line: lines.choices[choice].reunion };
    assert.deepEqual(reunion(state, girl), callback);
    assert.equal(finishReunion(state, girl, 'other-message'), false);
    state = reload(state);
    assert.deepEqual(reunion(state, girl), callback);
    assert.equal(finishReunion(state, girl, id), true);
    state = reload(state);
    assert.equal(row(state, id).reunited, true);
    assert.equal(finishReunion(state, girl, id), false);
    assert.equal(reunion(state, girl), null);
    assert.equal(sendReply(state, id, choice), false);
    assert.deepEqual(withoutReply(state, girl, kind), before);
  }
}

function outing(state, girl, spot, answer) {
  const { day, light } = sim.clock(state);
  assert.ok(sim.date(state, girl, spot));
  const options = dateScript(state, girl, spot).find(step => step[0] === 'pick')[1];
  sim.applyEffect(state, girl, options[answer].fx);
  return completeDate(state, girl, spot, light, day);
}

function startPromise(girl, side, day = 1) {
  const state = sim.newGame({ seed: 9 });
  while (state.day < day) sim.sleep(state);
  visit(state, girl);
  sim.finishChapter(state, girl, 1);
  sim.applyEffect(state, girl, { aff: sim.DATE_AFFECTION });
  assert.equal(outing(state, girl, 'gate', side).step, 'second');
  return reload(state);
}

test('all seven introductions and fourteen keepsakes have matching conversation records', () => {
  assert.equal(HEROINE_IDS.length, 7);
  assert.deepEqual(Object.keys(FIRST_NOTES).sort(), [...HEROINE_IDS].sort());
  assert.deepEqual(Object.keys(AFTERGLOW).sort(), [...HEROINE_IDS].sort());
  assert.equal(new Set(KEEPSAKES.map(scene => scene.id)).size, 14);
  for (const girl of HEROINE_IDS) assert.equal(AFTERGLOW[girl].length, 2);
});

for (const girl of HEROINE_IDS) {
  test(girl + ' · both first-note replies survive reloading and play once on a visit', () => {
    const state = sim.newGame();
    assert.deepEqual(inbox(state), []);
    visit(state, girl, nextMeeting(state, girl, { at: HEROINES[girl].home }));
    sim.finishChapter(state, girl, 1);
    const id = 'hello-' + girl;
    assert.deepEqual(inbox(state).map(item => item.id), [id]);
    assert.equal(row(state, id).kind, 'hello');
    assert.equal(row(state, id).day, state.day);
    checkReplies(state, id, FIRST_NOTES[girl]);
    assert.ok(sendReply(state, id, 0));
    const saved = structuredClone(state.girls[girl].firstNote);
    sim.sleep(state);
    sim.finishChapter(state, girl, 1);
    assert.deepEqual(state.girls[girl].firstNote, saved);
  });
}

for (const scene of KEEPSAKES) {
  test(scene.id + ' · promise points to the right place and both after-date replies persist', () => {
    const { girl, side, spot, id } = scene;
    const state = startPromise(girl, side);
    const promise = 'promise-' + girl;
    const item = row(state, promise);
    assert.equal(item.kind, 'promise');
    assert.equal(item.scene.id, id);
    bilingual(item.scene.promise);
    const plan = datePlan(state, girl);
    assert.equal(plan.spot.id, spot);
    assert.equal(plan.ready, false);
    assert.equal(plan.meeting.day, state.girls[girl].dateDay + sim.DATE_EVERY);
    assert.equal(sendReply(state, promise, 0), false);
    assert.ok(readMessage(state, promise));
    assert.equal(row(reload(state), promise).read, true);
    visit(state, girl, plan.meeting);
    assert.equal(datePlan(state, girl).ready, true);
    assert.equal(outing(state, girl, spot, 1 - side).step, 'complete');
    assert.equal(datePlan(state, girl), null);
    assert.equal(row(state, promise), undefined);
    assert.equal(row(state, id).kind, 'after');
    checkReplies(state, id, AFTERGLOW[girl][side]);
  });
}

test('existing chapters do not backfill a first message in a legacy save', () => {
  const old = sim.newGame();
  delete old.firstEvening;
  for (const girl of HEROINE_IDS) Object.assign(old.girls[girl], { met: true, chapter: 1 });
  const state = reload(old);
  assert.deepEqual(inbox(state), []);
  for (const girl of HEROINE_IDS) {
    sim.finishChapter(state, girl, 1);
    sim.finishChapter(state, girl, 2);
    assert.equal(sendReply(state, 'hello-' + girl, 1), false);
  }
  assert.deepEqual(inbox(reload(state)), []);
});

test('the evening invitation and first chapter stay separate even for the same senior', () => {
  const state = sim.newGame();
  assert.ok(offerFirstEvening(state));
  assert.equal(sendReply(state, 'first-evening', 1), false);
  assert.ok(readMessage(state, 'first-evening'));
  assert.equal(firstEveningStatus(state).read, true);
  sim.advance(state);
  sim.advance(state);
  assert.ok(beginFirstEvening(state));
  assert.ok(finishFirstEvening(state));
  sim.finishChapter(state, 'linxia', 0);
  assert.deepEqual(inbox(state).map(item => item.id), ['first-evening']);
  sim.finishChapter(state, 'linxia', 1);
  assert.deepEqual(inbox(state).map(item => item.id), ['hello-linxia', 'first-evening']);
  assert.ok(sendReply(state, 'hello-linxia', 1));
  const copy = reload(state);
  assert.equal(row(copy, 'first-evening').phase, 'completed');
  assert.equal(row(copy, 'hello-linxia').choice, 1);
  assert.equal(copy.girls.linxia.dates, 0);
});

test('the next opening respects the weekend, home location and night closures', () => {
  const friday = { day: 5, slot: 3 };
  assert.deepEqual(nextMeeting(friday, 'qingge'), { day: 6, slot: 0, place: 'library', now: false });
  assert.deepEqual(nextMeeting(friday, 'qingge', { at: 'classroom' }),
    { day: 8, slot: 0, place: 'classroom', now: false });
  assert.deepEqual(nextMeeting(friday, 'tangmi', { destination: 'field' }),
    { day: 6, slot: 0, place: 'street', now: false });
  assert.deepEqual(nextMeeting({ day: 6, slot: 2 }, 'linxia'),
    { day: 6, slot: 2, place: 'gate', now: true });
});

test('a Friday promise waits until Sunday and distinguishes finding her from the outing', () => {
  const state = startPromise('linxia', 0, 5);
  const plan = datePlan(state, 'linxia');
  assert.equal(plan.spot.id, 'gate');
  assert.deepEqual(plan.meeting, { day: 7, slot: 0, place: 'field', now: false });
  sim.sleep(state);
  assert.equal(datePlan(state, 'linxia').ready, false);
  sim.sleep(state);
  sim.enter(state, 'gate');
  assert.equal(sim.canDate(state, 'linxia'), false);
  assert.equal(datePlan(state, 'linxia').ready, true);
  visit(state, 'linxia', plan.meeting);
  assert.ok(sim.canDate(state, 'linxia'));
});

test('paid outings show shortfalls separately and accept exact energy, affection and money', () => {
  const state = startPromise('wanqing', 0);
  visit(state, 'wanqing', datePlan(state, 'wanqing').meeting);
  const price = DATE_SPOTS.find(spot => spot.id === 'street').cost;
  state.money = price - 9;
  state.energy = 19;
  state.girls.wanqing.aff = sim.DATE_AFFECTION - 1;
  const plan = datePlan(state, 'wanqing');
  assert.equal(plan.ready, false);
  assert.deepEqual(plan.needs.map(pair => pair[1]), ['35 affection', '20 energy', '¥9 more']);
  plan.needs.forEach(bilingual);
  state.energy = 20;
  state.girls.wanqing.aff = sim.DATE_AFFECTION;
  assert.equal(datePlan(state, 'wanqing').ready, false);
  state.money = price;
  assert.deepEqual(datePlan(state, 'wanqing').needs, []);
  assert.equal(datePlan(state, 'wanqing').ready, true);
  assert.ok(sim.date(state, 'wanqing', 'street'));
  assert.equal(state.money, 0);
  assert.equal(state.energy, 0);
});

test('a promise too late for the term stays readable without offering an impossible meeting', () => {
  const state = startPromise('linxia', 0, DAYS_IN_TERM - 1);
  assert.equal(datePlan(state, 'linxia').meeting, null);
  assert.equal(datePlan(state, 'linxia').ready, false);
  sim.sleep(state);
  assert.equal(state.day, DAYS_IN_TERM);
  assert.equal(nextMeeting({ day: DAYS_IN_TERM, slot: 3 }, 'linxia'), null);
  sim.sleep(state);
  assert.equal(state.finale, true);
  assert.equal(nextMeeting(state, 'linxia'), null);
  assert.equal(sendReply(state, 'hello-linxia', 0), false);
  assert.equal(reunion(state, 'linxia'), null);
  assert.equal(row(reload(state), 'promise-linxia').kind, 'promise');
});

test('a detour keeps the original promise but observes the new cooldown', () => {
  const state = startPromise('linxia', 0);
  visit(state, 'linxia', datePlan(state, 'linxia').meeting);
  const before = structuredClone(state.girls.linxia.keepsake);
  assert.ok(sim.date(state, 'linxia', 'rooftop'));
  assert.deepEqual(dateScript(state, 'linxia', 'rooftop'), []);
  const copy = reload(state);
  assert.deepEqual(copy.girls.linxia.keepsake, before);
  assert.equal(row(copy, 'promise-linxia').scene.spot, 'gate');
  assert.equal(datePlan(copy, 'linxia').meeting.day, 5);
});

test('two pending conversations with one senior are recalled individually, newest first', () => {
  const state = startPromise('linxia', 1);
  assert.ok(sendReply(state, 'hello-linxia', 0));
  visit(state, 'linxia', datePlan(state, 'linxia').meeting);
  const { scene } = outing(state, 'linxia', 'rooftop', 0);
  assert.ok(sendReply(state, scene.id, 1));
  visit(state, 'linxia');
  assert.equal(reunion(state, 'linxia').id, scene.id);
  assert.equal(finishReunion(state, 'linxia', 'hello-linxia'), false);
  assert.ok(finishReunion(state, 'linxia', scene.id));
  const copy = reload(state);
  assert.equal(reunion(copy, 'linxia').id, 'hello-linxia');
  assert.ok(finishReunion(copy, 'linxia', 'hello-linxia'));
  assert.equal(reunion(reload(copy), 'linxia'), null);
});

test('missed lap has one next-morning reply and one in-person callback, no reward',()=>{
  for(const reply of [0,1,null]){
    const s=sim.newGame();
    offerFirstEvening(s);
    assert.ok(!row(s,'linxia-lap'));
    sim.sleep(s);
    const before=JSON.stringify([s.energy,s.money,s.girls,s.slot,s.day]);
    const lap=row(s,'linxia-lap');
    assert.ok(!lap.read);
    bilingual(lap.lines.incoming);
    if(reply!==null){
      assert.ok(sendReply(s,lap.id,reply));
      assert.equal(sendReply(s,lap.id,1-reply),false);
    }
    assert.equal(JSON.stringify([s.energy,s.money,s.girls,s.slot,s.day]),before);
    const copy=reload(s);
    const when=nextMeeting(copy,'linxia');
    Object.assign(copy,{day:when.day,slot:when.slot,place:when.place});
    if(reply===null)assert.equal(reunion(copy,'linxia'),null);
    else {
      assert.deepEqual(reunion(copy,'linxia').line,lap.lines.choices[reply].reunion);
      assert.ok(finishReunion(copy,'linxia',lap.id));
      assert.equal(reunion(copy,'linxia'),null);
    }
    sim.sleep(copy);
    assert.equal(row(copy,lap.id).day,lap.day);
  }
  const old=sim.newGame();
  offerFirstEvening(old);delete old.firstEvening.allowLapNote;sim.sleep(old);
  assert.equal(row(reload(old),'linxia-lap'),undefined);
});
