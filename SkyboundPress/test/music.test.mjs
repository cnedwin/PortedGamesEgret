import { test } from 'node:test';
import assert from 'node:assert/strict';
import '../vendor/node-register.mjs';
import { buildCourse, createRun, advance } from '../src/sim/world.mjs';
import { guide } from './pilot.mjs';
import { SOUNDS, RATE } from '../src/audio/instruments.mjs';
import { books, playStep } from '../src/audio/arrangement.mjs';
const { conduct } = await import('../src/audio/score.mjs');

const all = { music: true, sound: true };
const dry = { music: false, sound: true };
const onlyMusic = { music: true, sound: false };
const quiet = { music: false, sound: false };

function fixture(index = 0) {
  const s = createRun(buildCourse(index));
  s.started = true;
  const played = [], stopped = [], muted = {}, ducks = [];
  const synth = {
    ready: true, now: 0,
    play(bus, id, gain, rate = 1, pan = 0, delay = 0) {
      assert.ok(!muted[bus] && Object.hasOwn(SOUNDS, id), id);
      assert.ok(gain > 0 && gain <= 1 && rate >= .25 && rate <= 4 && Math.abs(pan) <= 1, id);
      assert.ok(delay >= 0 && delay * rate <= .32, 'fits inside lead-in for ' + id);
      played.push({bus, id, gain, rate, pan, at: synth.now + delay});
    },
    mute(bus, value) { muted[bus] = value; },
    stop(bus) { stopped.push(bus); },
    duck(value) { ducks.push(value); }
  };
  const score = conduct(synth);
  stopped.length = 0;
  return { s, synth, score, played, stopped, muted, ducks };
}

test('all original samples are repeatable, fade out and leave mix headroom', () => {
  let length = 0;
  for (const [id, build] of Object.entries(SOUNDS)) {
    const pcm = build();
    assert.deepEqual(build(), pcm, id);
    assert.ok(!pcm[0] && !pcm.at(-1), id);
    assert.ok(pcm.every(v => Math.abs(v) < .8), id);
    assert.ok(pcm.some(v => Math.abs(v) > .2), id);
    length += pcm.length / RATE + .32;
  }
  assert.ok(length * 48000 * 4 < 4 * 1024 * 1024, 'decoded at 48 kHz');
});

test('each book has four distinct phrases, a full-length loop and layers for running and boosts', () => {
  for (const [chapter, book] of books.entries()) {
    const {s} = fixture(chapter * 4);
    assert.equal(new Set(book.phrases.map(p => p.join())).size, 4);
    const bars = book.phrases.flat();
    assert.ok(bars.every(line => line.length === book.meter + 1 && /^[1-5][1-9.-]+$/.test(line)));
    const steps = bars.length * book.meter;
    const render = start => {
      const notes = [];
      let time = 0;
      for (let i = start; i < steps + start; i++) {
        time += playStep((...note) => notes.push([time, ...note]), i, s);
      }
      assert.ok(time > 70 && time < 90);
      return notes;
    };
    const idle = render(0);
    assert.deepEqual(render(steps), idle);
    s.speed = 8;
    const moving = render(0);
    assert.ok(moving.length > idle.length && moving.some(n => n[1] === 'drum'));
    s.draft = 2;
    s.combo = 7;
    assert.ok(render(0).length > moving.length);
  }
});

test('audio clock keeps its note times at 30/60/120 fps and does not pile up after a stall', () => {
  const logs = [30,60,120].map(hz => {
    const {score, s, synth, played} = fixture();
    for (let i = 0; i <= hz * 8; i++) {
      synth.now = i / hz;
      score.frame(1 / hz, s, onlyMusic);
    }
    const log = played.map(n => [n.id, n.at.toFixed(5), n.rate]);
    played.length = 0;
    synth.now += 5;
    for (let i = 0; i < 10; i++) score.frame(.12, s, onlyMusic);
    assert.ok(played.length <= 4);
    return log;
  });
  assert.deepEqual(logs[0], logs[1]);
  assert.deepEqual(logs[1], logs[2]);
});

test('a locked output, pause, toggles, a queued note and retry have independent lifecycles', () => {
  const {s, score, synth, played, stopped, muted} = fixture();
  s.speed = 8;
  s.combo = 5;
  synth.ready = false;
  score.frame(.016, s, all);
  score.tap(all);
  assert.equal(played.length, 0);
  synth.ready = true;
  score.frame(.016, s, all);
  const opening = played.splice(0);
  assert.ok(opening.length && opening.every(v => v.bus === 'music'));
  synth.now = .23;
  score.frame(.016, s, all);
  const queued = played.splice(0);
  assert.ok(queued.length && queued.every(v => v.at > synth.now));
  score.sync('pause', all);
  assert.deepEqual(stopped, ['music','effects']);
  synth.now = 1;
  score.frame(.016, s, all);
  assert.deepEqual(played.splice(0).map(v => v.id), queued.map(v => v.id));
  score.sync('pause', all);
  score.sync('settings', quiet);
  score.tap(quiet);
  assert.deepEqual(muted, {music:true, effects:true, ui:true});
  score.sync('play', dry);
  s.events = ['jump'];
  played.length = 0;
  score.frame(.016, s, dry);
  assert.deepEqual(played.map(n => n.bus), ['effects']);
  score.reset();
  synth.now = 0;
  played.length = 0;
  score.frame(.016, s, onlyMusic);
  assert.deepEqual(played, opening);
});

test('paper, pear wood, an ink wing and a full verse have distinct responses', () => {
  const {s, synth, score, played, ducks} = fixture();
  const trigger = (...events) => {
    s.events = events;
    score.frame(.016, s, all);
    return played.splice(0).filter(v => v.bus === 'effects').map(v => v.id);
  };
  assert.deepEqual(trigger('jump'), ['jump']);
  assert.deepEqual(trigger('land'), ['paw']);
  s.standing = s.tiles.find(t => t.kind === 'bridge').id;
  assert.deepEqual(trigger('land'), ['page']);
  assert.deepEqual(trigger('soar'), ['page','wind','silk']);
  assert.deepEqual(trigger('wind'), ['wind','bamboo']);
  assert.deepEqual(trigger('mountain'), ['drum','bass']);
  assert.deepEqual(trigger('perfect','snag'), ['snag']); // the same tick reset the chain
  s.glyphs = 1;
  assert.deepEqual(trigger('glyph'), ['paw','bronze']);
  s.glyphs = 7;
  assert.deepEqual(trigger('glyph','verse'), ['bronze','stamp','verse']);
  synth.now += 1;
  trigger();
  assert.deepEqual(ducks, [true,false]);
  s.standing = s.tiles.at(-1).id;
  s.mode = 'result';
  assert.deepEqual(trigger('land','perfect','finish'), ['paw','stamp','finish']);
});

test('all twelve pages on both routes stay within Egret playback ranges', () => {
  for (let index = 0; index < 12; index++) for (const lane of [-1,1]) {
    const {s, synth, score, played} = fixture(index);
    for (let i = 0; i < 9000 && s.mode === 'play'; i++) {
      synth.now = i / 60;
      advance(s, 1 / 60, guide(s, lane));
      score.frame(1 / 60, s, all);
    }
    assert.equal(played.at(-1).id, 'finish');
    assert.ok(played.some(v => v.id === 'drop') && played.some(v => v.id === 'stamp'));
  }
});
