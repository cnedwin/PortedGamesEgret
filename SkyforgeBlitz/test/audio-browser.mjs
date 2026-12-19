// Run separately from Node tests. Exercise Egret's actual decoder, cues,
// mixer and limiter through an offline host. This does not test speakers.
import assert from 'node:assert/strict';
import { launch, openPage, serve } from '../../tools/lib/browser.mjs';

const server = await serve();
const browser = await launch();
try {
  for (const fallback of [false, true]) {
    const page = await openPage(browser, server.url + 'SkyforgeBlitz/', {
      async before(page) {
        // Use the game's published import map, without starting a renderer.
        await page.route('**/src/main.mjs', route => route.fulfill({ contentType: 'text/javascript', body: '' }));
        if (fallback) await page.addInitScript(() => Object.defineProperty(window, 'Worker', { value: undefined }));
      }
    });
    const stats = await page.evaluate(async () => {
      const { createSound, SOUNDS, RATE } = await import('./src/audio/sound.mjs');
      const context = new OfflineAudioContext(2, RATE * 2, RATE);
      const owned = [];
      const sound = await createSound({ use(value) { owned.push(value); return value; } }, { context });
      const { mixer } = owned[0], effects = mixer.bus('effects'), music = mixer.bus('music');
      const waitFor = async check => {
        const stop = performance.now() + 20000;
        while (!check()) {
          if (performance.now() > stop) throw Error('audio decode timed out');
          await new Promise(resolve => setTimeout(resolve, 25));
        }
      };
      const count = () => owned.filter(o => o.decodedBytes).length;
      sound.play('cannon_fire', { pan: -0.5 });
      const first = effects.voices;
      sound.setOn(false);
      const independent = effects.muted && !music.muted;
      sound.setOn(true);
      sound.playMusic('bgm_boss');
      sound.stopMusic();
      await waitFor(() => count() === Object.keys(SOUNDS).length + 1);
      const stale = music.voices;
      sound.setMusicOn(false);
      sound.playMusic();
      sound.setMusicOn(true);
      await waitFor(() => mixer.music);
      const id = mixer.music.id;
      sound.playMusic();
      const repeated = mixer.music.id === id && music.voices === 1;
      sound.setPaused(true);
      const dip = music.volume;
      sound.setPaused(false);
      const restored = music.volume > dip;
      for (let n = 0; n < 40; n++) sound.play('explosion');
      const simultaneous = effects.voices;
      for (const cue of ['cannon_fire', 'hit', 'cluster_split', 'cryo_blast', 'stagger']) sound.play(cue, { volume: 0.75, pan: 0.42 });
      const loaded = count();
      const output = await context.startRendering();
      let peak = 0, energy = 0;
      for (let n = 0; n < 2; n++) {
        for (const sample of output.getChannelData(n)) {
          peak = Math.max(peak, Math.abs(sample));
          energy += sample * sample;
        }
      }
      for (const item of owned.reverse()) {
        if (item.dispose) item.dispose();
        else item.release();
      }
      return { first, independent, stale, repeated, restored, simultaneous, peak,
        rms: Math.sqrt(energy / (2 * output.length)), closed: mixer.state === 'closed',
        complete: loaded === Object.keys(SOUNDS).length + 2 };
    });
    console.log(fallback ? 'Cooperative fallback' : 'Worker', stats);
    assert.equal(stats.first, 1);
    assert.equal(stats.simultaneous, 1);
    assert.equal(stats.stale, 0);
    assert.ok(stats.restored && stats.repeated && stats.independent && stats.complete && stats.closed);
    assert.ok(stats.peak > 0.25 && stats.peak < 1);
    assert.ok(stats.rms > 0.022 && stats.rms < 0.21);
    assert.deepEqual(page.problems, []);
    await page.close();
  }
} finally {
  await browser.close();
  await server.close();
}
