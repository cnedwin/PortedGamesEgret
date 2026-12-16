// node test/audio-browser.mjs [external-sample-directory]
// Render the actual Web Audio graph, then exercise the live audio clock.
// Sample export is optional. No audio file is needed to run the game.
import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { launch, serve } from '../../tools/lib/browser.mjs';

const output = process.argv[2];
if (output) await mkdir(output, { recursive: true });
const server = await serve();
let browser;
try {
  browser = await launch();
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  // Start with a same-origin document without booting a second game.
  await page.goto(server.url + 'jelly-pandas/src/audio.mjs');
  await page.setContent('<button>Start</button>');
  await page.evaluate(async () => {
    const { createAudio } = await import('/jelly-pandas/src/audio.mjs');
    window.makeAudio = createAudio;
    const Native = window.AudioContext;
    window.AudioContext = class extends Native {
      constructor() {
        super();
        window.live = this;
        this.active = 0;
        this.started = 0;
      }
      createBufferSource() {
        const node = super.createBufferSource();
        this.active++;
        this.started++;
        node.addEventListener('ended', () => this.active--);
        return node;
      }
    };
    const player = window.player = createAudio();
    player.music(1);
    player.play('start');
    document.querySelector('button').onclick = () => player.unlock();
  });
  assert.equal(await page.evaluate(() => !!window.live), false, 'never opens on load');
  await page.click('button');
  await page.waitForFunction(() => window.live?.state === 'running');
  const live = await page.evaluate(async () => {
    const { player, live } = window;
    let max = 0, start = live.currentTime;
    while (live.currentTime < start + 1.8) {
      for (let i = 0; i < 50; i++) {
        for (const type of ['hit', 'death', 'pop', 'thud', 'gem', 'boom']) player.play(type);
      }
      if (live.currentTime - start < .65) player.play('festival');
      player.music(3, live.currentTime - start);
      max = Math.max(max, live.active);
      await new Promise(done => setTimeout(done, 17));
    }
    const before = live.started;
    player.setMuted(true);
    player.play('click');
    player.music(1);
    await new Promise(done => setTimeout(done, 240));
    const muted = live.active, suppressed = before === live.started;
    player.setMuted(false);
    player.music(1);
    player.play('jump', { power: .9 });
    const resumed = live.started - before;
    player.setMuted(true);
    await live.close();
    return { max, muted, suppressed, resumed, sampleRate: live.sampleRate, state: live.state };
  });
  assert.ok(live.max > 5 && live.max <= 42);
  assert.equal(live.muted, 0);
  assert.equal(live.suppressed, true);
  assert.ok(live.resumed >= 3);
  assert.equal(live.state, 'closed');

  const results = { browser: browser.version(), live, renders: {} };
  for (const [name, duration] of [['bay', 60], ['cues', 24], ['crowd', 7]]) {
    const { wav, ...metrics } = await page.evaluate(async ({ name, duration, save }) => {
      const hz = 24000, length = hz * duration;
      const ctx = new OfflineAudioContext(2, length, hz);
      // Advance the game-side clock before rendering. Chromium creates
      // and schedules all nodes, ramps, delays and stereo mix as usual.
      let clock = 0;
      Object.defineProperties(ctx, {
        currentTime: { configurable: true, get: () => clock },
        state: { configurable: true, value: 'running' },
      });
      window.AudioContext = class { constructor() { return ctx; } };
      const player = window.makeAudio();
      player.unlock();
      const cues = [
        [0, 'click'], [.32, 'reroll'], [.72, 'pick'], [1.21, 'start'],
        [3, 'jump', { power: 1 }], [3.65, 'land', { panda: 0, fall: 8 }],
        [3.69, 'rebound', {combo:1, drum:true}], [4.02, 'ricochet'],
        [4.12, 'jump', { power: .32 }], [4.6, 'slam'], [4.71,'rebound',{combo:3}], [5.09, 'splash'],
        [5.69, 'hit'], [5.89, 'death'], [6.17, 'spring'], [6.48, 'bonk'],
        ...Array.from({length:6}, (_,i) => [6.84 + i * .135, 'gem']),
        [8.04, 'levelup'], [8.93, 'evolve'], [9.93, 'chest'],
        ...Array.from({length:5}, (_,i) => [11 + i * .37, 'lantern', { count: i + 1, streak: i + 1 }]),
        [12.96, 'festival', { duration: 8, perfect: true }], [14.52, 'bossSpawn'], [15.9, 'telegraph'],
        [16.61, 'shock'], [17.35, 'hurt'], [17.97, 'down'], [18.87, 'revived'],
        [19.9, 'lost'], [22, 'won'],
      ];
      let generated = 0, maxFrame = 0;
      for (let i = 0; i < duration * 60; i++) {
        clock = i / 60;
        const from = performance.now();
        if (name === 'bay') {
          if (i === 29 * 60) player.play('festival', { duration: 7 });
          player.music(clock < 10 ? 0 : clock < 36 ? 1 : clock < 44 ? 2 : clock < 52 ? 3 : clock < 59.4 ? 1 : -1, 0, clock > 30 && clock < 33);
        } else if (name === 'cues') {
          while (cues.length && cues[0][0] <= clock) {
            const [, type, info] = cues.shift();
            player.play(type, info);
          }
          player.music(-1, clock < 3 ? Math.max(0, clock - 2.233) : 0);
        } else {
          player.setMuted(clock >= 3 && clock < 4);
          player.music(3);
          if (i % 72 === 0) player.play('festival');
          for (const key of ['gem','hit','land','death','boom','pop','jump','slam','shock','hurt','levelup'])
            player.play(key, { panda: 0, power: 1 });
        }
        const elapsed = performance.now() - from;
        maxFrame = Math.max(maxFrame, elapsed);
        generated += elapsed;
      }
      delete ctx.currentTime;
      delete ctx.state;
      const result = await ctx.startRendering();
      const channels = [result.getChannelData(0), result.getChannelData(1)];
      const data = save ? new Int16Array(length * 2) : null;
      let peak = 0, energy = 0, silentPeak = 0, width = 0;
      const perSec = Array(duration).fill(0);
      for (let i = 0; i < length; i++) {
        for (let ch = 0; ch < 2; ch++) {
          const x = channels[ch][i];
          peak = Math.max(peak, Math.abs(x));
          energy += x * x;
          perSec[Math.floor(i / hz)] += x * x;
          if (i > hz * 3.25 && i < hz * 4) silentPeak = Math.max(silentPeak, Math.abs(x));
          if (data) data[i * 2 + ch] = Math.round(x * 32767);
        }
        width += (channels[0][i] - channels[1][i]) ** 2;
      }
      const round = n => +n.toFixed(5);
      const rms = round(Math.sqrt(energy / (2 * length)));
      let wav = '';
      if (data) {
        const bytes = new Uint8Array(data.buffer);
        for (let i = 0; i < bytes.length; i += 12288)
          wav += btoa(String.fromCharCode(...bytes.subarray(i, i + 12288)));
      }
      return { hz, duration, peak: round(peak), rms, silentPeak, side: round(Math.sqrt(width / length)),
        perSec: perSec.map(e => round(Math.sqrt(e / (2 * hz)))), generatedMs: round(generated), maxFrameMs: round(maxFrame), wav };
    }, { name, duration, save: !!output });
    assert.ok(metrics.peak < .82 && metrics.peak > .04, name + ' has headroom and a signal');
    assert.ok(metrics.rms > .01 && metrics.rms < .24, name + ' RMS');
    if (name === 'bay') {
      assert.ok(metrics.side > .001, 'early reflections');
      assert.ok(metrics.perSec.every(v => v > .006), 'no gaps at section boundaries');
    }
    if (name === 'crowd') assert.ok(metrics.silentPeak < .00001, 'mute silences the graph');
    results.renders[name] = metrics;
    if (output) {
      const pcm = Buffer.from(wav, 'base64');
      const header = Buffer.alloc(44);
      header.write('RIFF', 0);
      header.writeUInt32LE(36 + pcm.length, 4);
      header.write('WAVEfmt ', 8);
      header.writeUInt32LE(16, 16);
      header.writeUInt16LE(1, 20);
      header.writeUInt16LE(2, 22);
      header.writeUInt32LE(metrics.hz, 24);
      header.writeUInt32LE(metrics.hz * 4, 28);
      header.writeUInt16LE(4, 32);
      header.writeUInt16LE(16, 34);
      header.write('data', 36);
      header.writeUInt32LE(pcm.length, 40);
      await writeFile(resolve(output, name + '.wav'), Buffer.concat([header, pcm]));
    }
  }
  assert.deepEqual(errors, []);
  const report = JSON.stringify(results, null, 2);
  if (output) await writeFile(resolve(output, 'audio.json'), report + '\n');
  console.log(report);
} finally {
  await browser?.close();
  await server.close();
}
