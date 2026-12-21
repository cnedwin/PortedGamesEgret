import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { SCENES } from '../src/audio-palette.mjs';

const directory = new URL('../assets/audio/', import.meta.url);
const names = ['title', 'road', 'yard', 'boss1', 'boss2', 'end', 'wind', 'embers', 'temple', 'foley-intro', 'foley'];

async function checkWave(name, rate) {
  const wav = await readFile(new URL(name + '.wav', directory));
  assert.equal(wav.toString('ascii', 0, 4), 'RIFF', name);
  assert.equal(wav.readUInt32LE(4), wav.length - 8, name);
  assert.equal(wav.toString('ascii', 8, 16), 'WAVEfmt ', name);
  assert.equal(wav.readUInt16LE(20), 1, name);
  assert.equal(wav.readUInt16LE(22), 1, name);
  assert.equal(wav.readUInt32LE(24), rate, name);
  assert.equal(wav.readUInt16LE(34), 16, name);
  assert.equal(wav.toString('ascii', 36, 40), 'data', name);
  assert.equal(wav.readUInt32LE(40), wav.length - 44, name);
  if (name !== 'end') assert.ok(Math.abs(wav.readInt16LE(44) - wav.readInt16LE(wav.length - 2)) < 120, name + ' loop join');
  let peak = 0, energy = 0;
  for (let i = 44; i < wav.length; i += 2) {
    const value = wav.readInt16LE(i);
    peak = Math.max(peak, Math.abs(value));
    energy += (value / 32768) ** 2;
  }
  assert.ok(peak > 9000 && peak < 30500, name + ' audible peaks below clipping');
  const frames = (wav.length - 44) / 2;
  return { wav, frames, db: 10 * Math.log10(energy / frames) };
}

test('the original score, ambience and effects are bounded PCM with valid loop joins and cue regions', async () => {
  const index = JSON.parse(await readFile(new URL('cues.json', directory), 'utf8'));
  const waves = new Map();
  let bytes = 0;
  for (const name of names) {
    const { wav } = await checkWave(name, index.sampleRate);
    waves.set(name, wav);
    bytes += wav.length;
  }
  assert.ok(bytes < 10_000_000, 'original audio budget');
  assert.ok(waves.get('foley-intro').length < 350_000, 'first-touch effects budget');
  assert.ok(Object.keys(index.cues).length >= 60, 'covers combat, movement, items and UI');
  for (const [bank, frame, length] of Object.values(index.cues)) {
    const wav = waves.get(bank);
    const first = 44 + frame * 2;
    const last = first + length * 2 - 2;
    assert.ok(frame >= 0 && length > 0 && last + 2 <= wav.length);
    assert.equal(wav.readInt16LE(first), 0, 'cue has a gentle inset');
    assert.equal(wav.readInt16LE(last), 0, 'cue fades out in its own region');
  }
});

test('the three journey scores have separate whole-bar loops and a separate transfer budget', async () => {
  let bytes = 0;
  // Quarter notes for the two marches, dotted quarters for the crossing in 6/8.
  for (const [scene, weather, pulses, bpm] of [
    ['relay', 'embers', 12 * 4, 100],
    ['reeds', 'wind', 16 * 2, 64],
    ['pass', 'wind', 16 * 4, 128]
  ]) {
    assert.deepEqual(SCENES[scene], [scene, weather]);
    const { wav, frames, db } = await checkWave(scene, 22050);
    assert.equal(frames, Math.round(22050 * 60 * pulses / bpm), scene);
    assert.ok(db > -22 && db < -14, scene + ' within the mix range of the first chapter');
    assert.ok(wav.length < 1_350_000, scene + ' single chapter');
    bytes += wav.length;
  }
  assert.ok(bytes < 4_000_000, 'journey music budget');
});

test('chapter music loads on demand and retires when its outgoing voice ends', async (t) => {
  await import('../vendor/node-register.mjs');
  const { createAudio } = await import('../src/audio.mjs');
  const requested = [], released = [];
  let music;
  function voice() {
    const { promise, resolve } = Promise.withResolvers();
    return { ended: promise, stop: resolve };
  }
  const mixer = {
    subscribe() {},
    async decode(path) { return { path, release() { released.push(path); } }; },
    play: voice,
    playMusic(clip, options) {
      music?.stop();
      music = { ...voice(), path: clip.path, loop: options.loop };
      return music;
    }
  };
  const audio = createAudio({
    output: { mixer, dispose() { music?.stop(); } },
    async readJson() { return { sampleRate: 22050, cues: {} }; },
    async readBytes(path) {
      if (path.startsWith('audio/foley')) return null;
      requested.push(path);
      return path;
    }
  });
  t.after(() => audio.dispose());
  await audio.setMood('title');
  assert.deepEqual(requested, []);
  await audio.start();
  for (const [scene, extra] of [
    ['title', 'wind'], ['road'], ['relay', 'embers'], ['reeds', 'wind'], ['pass'], ['boss1', 'temple'], ['boss2']
  ]) {
    const previous = music;
    await audio.setMood(scene);
    const path = 'audio/' + scene + '.wav';
    const expected = extra ? [path, 'audio/' + extra + '.wav'] : [path];
    assert.deepEqual(requested.splice(0), expected, scene + ' fetches');
    assert.equal(music.path, path);
    assert.equal(music.loop, true);
    assert.ok(!released.includes(path), scene + ' still playing');
    if (previous !== music) assert.ok(released.includes(previous.path), scene + ' releases the previous score');
  }
});
