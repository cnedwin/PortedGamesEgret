// The complete backing follows the chart clock, quoted melodies stay on the score,
// and every instrument and the fixed calibration click stays finite and below full scale.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  RATE, SCALE, STROKE_SOUND, backingOf, ban, cai, cang, clicksOf, drum, effectsOf,
  fiddle, ling, mix, peakOf, renderTracks, tai
} from '../src/audio/synth.mjs';
import { LEAD, buildChart, timeAt, timelineOf } from '../src/sim/chart.mjs';
import { ENCORE_SONG } from '../src/sim/encore.mjs';
import { SONGS } from '../src/sim/songs.mjs';

const finite = (samples) => samples.every((v) => Number.isFinite(v));

test('each instrument is short, below full scale and made of real numbers', () => {
  for (const [name, make, longest] of [
    ['drum', drum, 0.3],
    ['tai', tai, 1],
    ['ling', ling, 1],
    ['cai', cai, 0.8],
    ['cang', cang, 1.8],
    ['ban', ban, 0.1]
  ]) {
    const samples = make();
    assert.ok(samples.length > 0 && samples.length <= longest * RATE, `${name}: ${samples.length}`);
    assert.ok(finite(samples), name);
    assert.ok(peakOf(samples) > 0.1 && peakOf(samples) <= 1, `${name}: ${peakOf(samples)}`);
  }
  assert.ok(finite(fiddle(74, 0.5)) && peakOf(fiddle(74, 0.5)) <= 1);
});

test('the backing of each song lasts the song, stays below full scale and reprises its motif across percussion sections and bridges', () => {
  for (const song of [...SONGS, ENCORE_SONG]) {
    const { samples, tune } = backingOf(song);
    const { sections, beats } = timelineOf(song);
    assert.ok(samples.length / RATE >= buildChart(song).end + 0.49, song.id);
    const close = Math.round(timeAt(song, beats) * RATE);
    assert.ok(peakOf(samples.slice(close, close + RATE / 2)) > 0.13, song.id + ': closing accent');
    assert.ok(finite(samples) && peakOf(samples) < 1, `${song.id}: ${peakOf(samples)}`);
    assert.ok(tune.length > 10, song.id);
    const firstBridge = sections.find((section) => section.cell === 'guomen');
    const firstPhrase = tune.filter((note) => note.beat >= LEAD.beats && note.beat < LEAD.beats + 4);
    const bridgePhrase = tune.filter((note) => note.beat >= firstBridge.beat && note.beat < firstBridge.beat + 4);
    assert.ok(firstPhrase.length >= 3 && bridgePhrase.length >= 3);
    assert.deepEqual(bridgePhrase.map((note) => note.midi), firstPhrase.map((note) => note.midi), song.id + ': opening motif returns');
    assert.ok(tune.some((note) => !note.bridge && note.beat >= beats - 8), song.id + ': ending reprise');
    for (const note of tune) {
      assert.ok(SCALE.includes(note.midi), `${song.id}: ${note.midi}`);
      assert.equal((note.beat * 2) % 1, 0, 'on a half beat');
      const section = sections.find(({ beat, beats }) => note.beat >= beat && note.beat < beat + beats);
      assert.ok(section);
      assert.equal(note.bridge, section.cell === 'guomen');
      assert.ok(note.beat + note.beats <= beats, song.id + ': no motif crosses the ending');
    }
  }
});

test('the clapper sounds on every beat from the count-in on', () => {
  const song = SONGS[0];
  const { samples } = backingOf(song);
  for (let beat = 0; beat < LEAD.beats + 8; beat++) {
    const at = Math.round(timeAt(song, beat) * RATE);
    const window = samples.slice(at, at + Math.round(0.01 * RATE));
    assert.ok(peakOf(window) > 0.1, `beat ${beat}`);
    const before = samples.slice(at - Math.round(0.03 * RATE), at - Math.round(0.02 * RATE));
    assert.ok(peakOf(before) < peakOf(window), `beat ${beat} starts on time`);
  }
});

test('the clicks for setting the delay fall where they are said to', () => {
  const samples = clicksOf(8, 0.6, 1);
  for (let i = 0; i < 8; i++) {
    const at = Math.round((1 + i * 0.6) * RATE);
    assert.ok(peakOf(samples.slice(at, at + 200)) > 0.3, `click ${i}`);
    assert.ok(peakOf(samples.slice(at - 600, at - 200)) < 0.05, `quiet before click ${i}`);
  }
});

test('a roll has a distinct tight attack, and menu and result cues have different envelopes', () => {
  const effects = effectsOf();
  assert.ok(effects.roll.length < effects.drum.length);
  assert.notDeepEqual(effects.da, effects.drum);
  assert.ok(effects.clear.length > effects.retry.length && effects.retry.length > effects.open.length);
  assert.ok(effects.rally.length / RATE < 0.4 && peakOf(effects.rally) < 0.28);
  for (const [name, samples] of Object.entries(effects)) {
    assert.ok(finite(samples) && peakOf(samples) <= 0.85, name);
    assert.ok(peakOf(samples.slice(0, Math.round(RATE * 0.008))) > 0.07, `${name}: audible attack`);
  }
});

test('a light gong and a rally still cut through the first phrase', () => {
  const { ling, tai, rally } = effectsOf();
  const attack = (samples) => {
    const window = samples.subarray(0, Math.round(0.028 * RATE));
    return Math.sqrt(window.reduce((square, value) => square + value * value, 0) / window.length);
  };
  // Keep the light gong below the ordinary one, with enough body against the accompaniment.
  assert.ok(attack(ling) >= 0.148 && attack(ling) <= 0.76 * attack(tai));
  // The rally's two notes can be heard after the activating gong's onset.
  const afterStrike = rally.subarray(Math.round(0.080 * RATE), Math.round(0.220 * RATE));
  assert.ok(peakOf(afterStrike) >= 0.196 && peakOf(rally) < 0.28);
});

test('corresponding encore cues have quiet, distinct envelopes and fast gongs retain their full attack', () => {
  const effects = effectsOf();
  const offsets = [['rally-ready', 0.31], ['rally-end', 0.27], ['rally-break', 0.17]];
  for (const [name, seconds] of offsets) {
    assert.equal(effects[name]?.length / RATE, seconds);
    assert.ok(peakOf(effects[name]) >= 0.12 && peakOf(effects[name]) < 0.28, name);
  }
  const full = effects.cang, rapid = effects.cangRapid;
  assert.ok(rapid.length < full.length * 0.3);
  assert.deepEqual(rapid.subarray(0, 0.11 * RATE), full.subarray(0, 0.11 * RATE));
  assert.equal(rapid.at(-1), 0);
});

test('each act quotes its own opening and every drum and gong has one centred attack and two reflections', () => {
  const tracks = renderTracks();
  const quotes = SONGS.map(({ id }) => tracks['select-' + id][0]);
  for (const [index, samples] of quotes.entries()) {
    assert.ok(samples.length > RATE && samples.length < 2 * RATE);
    assert.ok(finite(samples) && peakOf(samples) < 0.5);
    assert.ok(peakOf(samples.subarray(0, RATE * 0.05)) > 0.05);
    assert.equal(samples.at(-1), 0);
    for (const previous of quotes.slice(0, index)) {
      assert.notDeepEqual(samples.subarray(0, RATE), previous.subarray(0, RATE));
    }
  }
  const dry = effectsOf(), attack = Math.round(RATE * 0.012);
  for (const name of [...Object.values(STROKE_SOUND), 'double', 'cangRapid']) {
    const [left, right] = tracks[name];
    for (const side of [left, right]) {
      assert.equal(side.length, dry[name].length);
      assert.ok(finite(side) && peakOf(side) <= 0.85, name);
      assert.deepEqual(side.subarray(0, attack), dry[name].subarray(0, attack));
    }
    assert.notDeepEqual(left.subarray(attack), right.subarray(attack));
  }
});

test('full backing with hard charts, ten roll taps a second and double gongs leaves room below full scale', () => {
  const tracks = renderTracks();
  const energy = (samples, start) => {
    let sum = 0;
    for (let i = start; i < start + RATE * 0.02; i++) sum += samples[i] ** 2;
    return sum;
  };
  // Offline unity-gain stress pass, including unchoked previous gong tails.
  // Fixed rates and fixed second-hand delay make the pre-limiter peaks repeatable.
  for (const song of [...SONGS, ENCORE_SONG]) {
    const [score] = renderTracks(song).score;
    const chart = buildChart(song, 'hard');
    for (const side of [0, 1]) {
      const out = score.slice();
      let lastGong = -Infinity;
      for (const note of chart.notes) {
        const { t, big, roll, syllable } = note;
        const name = big && t - lastGong < 0.34 ? 'cangRapid' : STROKE_SOUND[syllable];
        const effect = tracks[name][side];
        // At least 3 dB above the accompaniment during the first 20 ms.
        assert.ok(energy(effect, 0) > 2 * energy(score, Math.round(t * RATE)), song.id + ': ' + name);
        mix(out, effect, t);
        if (big) {
          lastGong = t;
          mix(out, tracks.double[side], t + 0.01);
        }
        for (let dt = 0.1; dt < roll; dt += 0.1) mix(out, tracks.roll[side], t + dt);
      }
      assert.ok(peakOf(out) < 1, song.id + ' side ' + side);
    }
  }
});

test('a pause keeps a gong ringing but leaving the stage silences every strike', async (t) => {
  await import('../vendor/node-register.mjs');
  const { createSound } = await import('../src/audio/sound.mjs');
  // An inert Web Audio output lets the real mixer count voices at a fixed instant.
  // It never claims to measure sound or to exercise a device's audio driver.
  class Output extends EventTarget {
    currentTime = 0;
    sampleRate = 48000;
    state = 'running';
    destination = {};
    async suspend() { this.state = 'suspended'; }
    async resume() { this.state = 'running'; }
    async close() { this.state = 'closed'; }
    createDynamicsCompressor() {
      return { threshold: {}, knee: {}, ratio: {}, attack: {}, release: {}, connect() {}, disconnect() {} };
    }
    createGain() {
      const gain = { cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {} };
      return { gain, connect() {}, disconnect() {} };
    }
    createBufferSource() { return { playbackRate: {}, connect() {}, disconnect() {}, start() {}, stop() {} }; }
    async decodeAudioData(bytes) {
      const wav = new DataView(bytes);
      return {
        duration: wav.getUint32(40, true) / wav.getUint32(28, true),
        numberOfChannels: wav.getUint16(22, true),
        sampleRate: wav.getUint32(24, true)
      };
    }
  }
  const original = Object.getOwnPropertyDescriptor(globalThis, 'AudioContext');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'AudioContext', original);
    else delete globalThis.AudioContext;
  });
  globalThis.AudioContext = Output;
  const scope = { signal: new AbortController().signal, use(value) { t.after(() => value.dispose()); return value; } };
  const sound = createSound(scope);
  const voices = () => ['music', 'effects'].map(name => sound.mixer.bus(name).voices);
  await sound.start(ENCORE_SONG);
  sound.context.currentTime = 4.78;
  sound.strike('cang');
  sound.context.currentTime += 0.012;
  sound.strike('double');
  sound.context.currentTime += 0.008;
  sound.pause();
  assert.deepEqual(voices(), [1, 2]);
  sound.resume();
  assert.deepEqual(voices(), [1, 2]);
  sound.stop();
  assert.deepEqual(voices(), [0, 0]);
  sound.cue('clear');
  assert.deepEqual(voices(), [0, 1]);
});
