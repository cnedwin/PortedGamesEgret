// Run with `node test/sim-audio.mjs` from Rally. Render the actual Web Audio
// graph into memory with Chromium. No speakers, real-time waits or microphone.
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { chromium } from 'playwright';

const source = await readFile(new URL('../src/audio.mjs', import.meta.url), 'utf8');
const browser = await chromium.launch({ headless: true });
try {
  const page = await browser.newPage();
  const stats = await page.evaluate(async source => {
    const { createAudio } = await import('data:text/javascript;charset=utf-8,' + encodeURIComponent(source));
    const seconds = 15, rate = 44100;
    let context, advance;
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, seconds * rate, rate);
        context = this;
      }
      close() {} // Offline contexts close automatically at end of rendering.
    };
    // Drive the score scheduler with audio time instead of the wall clock.
    window.setInterval = fn => { advance = fn; return 1; };
    const audio = createAudio();
    audio.unlock();
    const stops = Array.from({ length: seconds * 20 - 1 }, (_, i) => context.suspend((i + 1) / 20));
    const rendered = context.startRendering();
    for (let i = 0; i < stops.length; i++) {
      await stops[i];
      const t = (i + 1) / 20;
      if (t === 0.2) audio.play('apex');
      if (t === 1) audio.music('menu');
      if (t === 4) { audio.music('race'); audio.play('go'); }
      if (t === 6) audio.play('driftLevel', { level: 1 });
      if (t === 7) audio.play('turbo', { level: 1 });
      if (t === 8) audio.play('apex');
      if (t === 9) audio.music('final');
      if (t === 10) audio.setMuted(true);
      if (t === 11) audio.setMuted(false);
      if (t === 12) { audio.play('finish'); audio.music(); }
      const active = t >= 4 && t < 12, drift = t >= 5 && t < 7;
      audio.drive({
        active, speed: active ? Math.min(1.1, (t - 4) * 0.32) : 0, throttle: Number(active),
        drift: drift ? Number(t >= 6) : -1, slip: drift ? 8 : 0, counterSteer: Number(drift && t >= 6.5),
        boost: t >= 7 && t < 7.9, airborne: t >= 9.5 && t < 9.8, brake: Number(t >= 11.7), cheer: active ? 0.25 : 0,
      });
      context.resume();
      advance();
    }
    const buffer = await rendered;
    audio.dispose();
    const stats = {};
    for (const [name, t0, t1] of [
      ['idle', 0, 0.15], ['apex', 0.2, 0.55], ['menu', 1.25, 3.8], ['race', 4.1, 5],
      ['drift', 5.1, 6.9], ['turbo', 7, 7.8], ['final', 9.05, 9.95], ['muted', 10.3, 10.9],
      ['resumed', 11.1, 11.8], ['finish', 12.1, 13.3], ['all', 0, seconds],
    ]) {
      let peak = 0, sum = 0, n = 0;
      for (let ch = 0; ch < 2; ch++) {
        const samples = buffer.getChannelData(ch);
        for (let i = Math.round(t0 * rate); i < Math.round(t1 * rate); i++) {
          peak = Math.max(peak, Math.abs(samples[i]));
          sum += samples[i] ** 2;
          n++;
        }
      }
      stats[name] = { rms: Math.sqrt(sum / n), peak };
    }
    return stats;
  }, source);
  for (const key of ['apex', 'menu', 'race', 'drift', 'turbo', 'final', 'resumed', 'finish'])
    assert.ok(stats[key].rms > 0.001, key);
  assert.ok(stats.all.peak < 1, 'no clipped samples');
  assert.ok(stats.idle.peak === 0 && stats.muted.peak < 0.0001, 'idle and muted are silent');
  console.log(JSON.stringify({ chromium: browser.version(), stats }, null, 2));
} finally {
  await browser.close();
}
