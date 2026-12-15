import { encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from '@egret/engine/web/audio';
import { RATE, SOUNDS } from './instruments.mjs';

export const levels = { music: .72, effects: .8, ui: .74 };
const buses = Object.entries(levels).map(([name, volume]) => ({name, volume}));

// Egret starts a voice immediately at an offset into its buffer. Silent lead-in
// lets us place a note between frames without a timer or a second audio graph.
// Jump/landing etc. skip the whole lead-in and respond in the current frame.
const leadIn = .32;
export async function createSound(scope) {
  const {mixer, context} = scope.use(createBrowserAudio({ buses, limiter: true }));
  const samples = {};
  await Promise.all(Object.entries(SOUNDS).map(async ([name, make]) => {
    const dry = make(), padded = new Float32Array(dry.length + leadIn * RATE);
    padded.set(dry, leadIn * RATE);
    samples[name] = scope.use(await mixer.decode(encodeWav([padded], RATE)));
  }));
  return {
    get now() { return context.currentTime; },
    get ready() { return mixer.state === 'running'; },
    play(bus, id, volume, rate = 1, pan = 0, delay = 0) {
      const maxInstances = id === 'silk' || id === 'bronze' ? 12 : 6;
      const offset = Math.max(0, leadIn - delay * rate);
      mixer.play(samples[id], {bus, volume, rate, pan, offset, maxInstances});
    },
    stop(bus) { mixer.stopAll({bus, fade: .028}); },
    mute(bus, muted) { mixer.bus(bus).setMuted(muted); },
    duck(active) {
      mixer.bus('music').setVolume(levels.music * (active ? .52 : 1), {fade: active ? .034 : .29});
    }
  };
}
