import test from 'node:test';
import assert from 'node:assert/strict';
import { createVoyage } from '../src/sim/naval.mjs';
await import(new URL('../vendor/node-register.mjs', import.meta.url));
const { createAudioMixer } = await import('@egret/engine/audio');
const { createSeaSound } = await import('../src/view/seasound.mjs');

// Use the production mixer; the backend records scheduling, not audible output.
async function rig(t) {
  const decoded = [], plays = [];
  const backend = {
    time: 0,
    createBus: () => ({ setGain() {}, release() {} }),
    suspend() {}, resume() {}, close() {},
    async decode(bytes) {
      const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      const samples = new Int16Array(bytes.buffer, bytes.byteOffset + 44);
      decoded.push(samples);
      const sampleRate = view.getUint32(24, true);
      return { channels: view.getUint16(22, true), sampleRate, duration: samples.length / sampleRate, release() {} };
    },
    start(options, finish) {
      const log = { ...options };
      plays.push(log);
      return {
        setGain(gain) { log.gain = gain; },
        setRate(rate) { log.rate = rate; },
        setPan(pan) { log.pan = pan; },
        stop() { finish(); },
      };
    },
  };
  const mixer = createAudioMixer({ backend });
  t.after(() => mixer.dispose());
  const mix = createSeaSound(mixer);
  const v = createVoyage([{ kind: 'brig' }], 7, 'trade');
  await new Promise((resolve) => setImmediate(resolve));
  const update = (time, enabled = true) => {
    backend.time = v.t = time;
    mix.update(v, enabled);
  };
  return { mix, mixer, decoded, plays, v, s: v.ships[0], update };
}

test('four mono effects decode once, the wash loops without a hard seam and follows speed and bearing', async (t) => {
  const { decoded, plays, update, mixer, v, s } = await rig(t);
  assert.equal(decoded.length, 4);
  for (const samples of decoded) {
    let peak = 0, energy = 0;
    for (const n of samples) {
      peak = Math.max(peak, Math.abs(n));
      energy += n * n;
    }
    assert.ok(peak < 30000 && energy / samples.length > 100000);
  }
  const wash = decoded.find((data) => data.length > 20000);
  assert.ok(Math.abs(wash[0] - wash.at(-1)) < 2500);
  mixer.setLocked(true);
  update(0);
  assert.equal(plays.length, 0);
  mixer.setLocked(false);
  v.wind = Math.PI / 2;
  s.sail = s.speed = 0;
  update(1);
  assert.equal(plays.length, 1);
  const loop = plays[0], { gain, rate, pan } = loop;
  assert.ok(loop.loop);
  s.speed = s.topSpeed;
  s.yaw = Math.PI;
  update(1.3);
  assert.ok(loop.gain > gain && loop.rate > rate && loop.pan * pan < 0);
  update(1.3, false);
  assert.equal(mixer.snapshot().voices, 0);
  update(2);
  assert.equal(decoded.length, 4);
  assert.equal(plays.length, 2);
});

test('a bank of incoming pellets makes one pass with channel motion; short, friendly, direct and distant rays are silent', async (t) => {
  const { s, v, plays, update } = await rig(t);
  s.speed = 0;
  update(0);
  const shot = { x: -4, z: -6, yaw: Math.PI / 2, range: 28, traveled: 12, ammo: 'grape', enemy: true };
  v.shots.push({ ...shot, z: -15 }, { ...shot, enemy: false }, { ...shot, z: 0 },
    { ...shot, range: 13 }, { ...shot, x: 3 });
  update(0.05);
  assert.equal(plays.length, 1);
  for (let i = 0; i < 5; i++) v.shots.push({ ...shot, z: -6 - i * 0.3 });
  v.reefs = [{ x: -2, z: -6, r: 1.4 }];
  update(0.08);
  assert.equal(plays.length, 1, 'a reef intercepted the spread');
  v.reefs = [];
  update(0.1);
  assert.equal(plays.length, 2);
  assert.ok(plays[1].pan < 0);
  update(0.29);
  assert.ok(plays[1].pan > 0);
  update(0.29);
  update(0.31);
  assert.equal(plays.length, 2);
  update(0.31, false);
  update(0.32);
  assert.equal(plays.filter((p) => !p.loop).length, 1, 'resume cannot replay an in-flight fan');
});

test('sail tension and deck work respond once, with no replay after a pause, transfer or voyage change', async (t) => {
  const { v, s, mix, plays, mixer, update } = await rig(t);
  s.sail = 0.25;
  v.wind = s.yaw = s.sailAngle = 0;
  update(0);
  s.sail = 0.55;
  update(0.2);
  assert.equal(plays.length, 2);
  s.broadside = { t: 0.3, side: -1 };
  update(0.32);
  update(0.72);
  assert.equal(plays.length, 3);
  assert.ok(plays.at(-1).pan < 0);
  for (let i = 0; i < 40; i++) update(0.72);
  assert.equal(plays.length, 3);
  v.ships.push({ ...s, index: 1, sail: 1, broadside: undefined });
  v.active = 1;
  update(0.9);
  assert.equal(plays.filter((p) => !p.loop).length, 2);
  mix.update(null, true);
  assert.equal(mixer.snapshot().voices, 0);
  mixer.suspend();
  update(2);
  assert.equal(mixer.snapshot().voices, 0);
  mixer.resume();
  update(2.1);
  assert.equal(mixer.snapshot().voices, 1);
  mix.stop();
  mix.stop();
  assert.equal(mixer.snapshot().voices, 0);
  assert.equal(mixer.snapshot().sounds, 4);
});
