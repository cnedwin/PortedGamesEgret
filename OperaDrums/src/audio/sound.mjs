// The engine mixes the pre-rendered accompaniment and independent strikes. The backing voice is the chart's clock.
import { encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from '@egret/engine/web/audio';
import { RATE, clicksOf, renderTracks } from './synth.mjs';

export { STROKE_SOUND } from './synth.mjs';

async function renderAudio(signal, song) {
  if (signal.aborted) throw signal.reason;
  if (typeof Worker === 'function') {
    try {
      const worker = new Worker(new URL('./render-audio.mjs', import.meta.url), { type: 'module' });
      return await new Promise((resolve, reject) => {
        function settle(complete, value) {
          worker.terminate();
          signal.removeEventListener('abort', cancel);
          complete(value);
        }
        const cancel = () => settle(reject, signal.reason);
        worker.addEventListener('message', ({ data }) => settle(resolve, data), { once: true });
        worker.addEventListener('error', (error) => {
          error.preventDefault();
          settle(reject, error);
        }, { once: true });
        signal.addEventListener('abort', cancel, { once: true });
        try {
          worker.postMessage({ song });
        } catch (error) {
          settle(reject, error);
        }
      });
    } catch (error) {
      if (signal.aborted) throw error;
      // The same score also works on hosts where module workers are unavailable.
    }
  }
  return renderTracks(song);
}

// WebKit can briefly return the last output sample from before a pause. Extrapolating
// it across the pause skips notes. A strike may be older than the frame reading it,
// so bound it by this playback interval, never by the previous frame's reading.
export function heardPosition(context, position, ms, resumed, now = performance.now(), clock = {}) {
  const stamp = context.getOutputTimestamp?.();
  const fresh = stamp && stamp.performanceTime > 0 && (!resumed || stamp.performanceTime >= resumed.time);
  // On some Android restarts the reported latency and the timestamp are wrong
  // together. They can both count down from the length of the preceding song.
  const base = context.baseLatency;
  const output = context.outputLatency;
  const reported = output > 0 && output <= 0.5 ? output : 0;
  const fallback = clock.stable ?? (reported || (base > 0 && base <= 0.5 ? base : 0));
  // The first output sample after changing songs can pair the new wall clock with
  // an old audio clock. Check the implied output delay now, not the age of a hit.
  const lag = fresh ? context.currentTime - stamp.contextTime : NaN;
  const delay = fresh ? lag - (Math.max(now, ms) - stamp.performanceTime) / 1000 : NaN;
  if (output > 0.5 || delay > 0.5) {
    clock.stable = fallback;
    clock.recovering = true;
  }
  // Keep the last credible delay until the two clocks meet again. Switching
  // back at the half-second threshold would freeze the chart for half a second.
  if (clock.recovering && !(output > 0.5) && Math.abs(delay - fallback) <= 0.02) clock.recovering = false;
  const coherent = !clock.recovering && delay >= -0.05 && delay <= 0.5;
  const latency = !clock.recovering && reported ? reported : fallback;
  if (coherent) clock.stable = Math.max(0, delay);
  const heard = coherent
    ? position - lag + (ms - stamp.performanceTime) / 1000
    : position - latency + (ms - now) / 1000;
  return Math.min(position, resumed ? Math.max(resumed.position, heard) : heard);
}

export function createSound(scope, { on = true, music = 0.8 } = {}) {
  // The rhythm clock requires actual audio output. Keep the title/settings available,
  // but never simulate a successful score or create a fake audio clock on an unsupported host.
  if (typeof globalThis.AudioContext !== 'function') {
    const unavailable = async () => { throw new Error('Web Audio is unavailable'); };
    return { unavailable: true, start: unavailable, clicks: unavailable, stop() {}, strike() {}, cue() {},
      pause() {}, resume() {}, setOn() {}, setMusic() {}, heardAt: () => 0 };
  }
  const audio = scope.use(createBrowserAudio({
    buses: [{ name: 'music', volume: music }, 'effects', { name: 'calibration', volume: 0.86 }],
    limiter: true,
    maxVoices: 20
  }));
  const { mixer, context } = audio;
  mixer.master.setMuted(!on);
  const decode = (channels) => mixer.decode(encodeWav(channels, RATE));

  const effects = new Map();
  const effectsReady = renderAudio(scope.signal).then((samples) => Promise.all(
    Object.entries(samples).map(async ([name, channels]) => effects.set(name, await decode(channels)))
  ));
  // The title does not wait for this job. A run and calibration do, before starting the clock.
  effectsReady.catch(() => {});
  const backings = new Map();
  const variations = [1, 1.017, 0.988, 1.008];
  const strikeCounts = new Map();
  let voice = null, preview = null;
  let selection = 0;
  function endPreview() {
    selection++;
    preview?.stop({ fade: 0.012 });
    preview = null;
  }
  let resumed = null;
  let lastFrame = -Infinity;
  const outputClock = {};
  let clickAsset = null;
  let playback = 0;
  let lastGongAt = -Infinity, ringingGong = null;

  const sound = {
    mixer,
    context,
    strike(name) {
      if (mixer.master.muted) return;
      const bigGong = name === 'cang';
      const rapid = bigGong && context.currentTime - lastGongAt < 0.34;
      const effect = effects.get(rapid ? 'cangRapid' : name) ?? effects.get('drum');
      if (!effect) return;
      // Repeat strokes have a restrained change in pitch; it never delays their onset.
      const count = strikeCounts.get(name) ?? 0;
      strikeCounts.set(name, (count + 1) % variations.length);
      if (rapid && ringingGong?.state === 'playing') ringingGong.stop({ fade: 0.044 });
      const hit = mixer.play(effect, { bus: 'effects', rate: variations[count], maxInstances: bigGong ? 3 : 5 });
      if (bigGong) {
        lastGongAt = context.currentTime;
        ringingGong = rapid ? null : hit;
      }
    },
    endPreview,
    cue(name) {
      if (mixer.master.muted) return;
      const audition = name.startsWith('select-');
      if (audition || name === 'open') endPreview();
      if (audition && mixer.bus('music').volume > 0) {
        // A fast first selection can precede worker decoding. A later selection,
        // opening a score or muting invalidates that request even while loading.
        const current = selection;
        effectsReady.then(() => {
          if (current === selection && effects.has(name)) {
            preview = mixer.play(effects.get(name), { bus: 'music', maxInstances: 1 });
          }
        }).catch(() => {});
      }
      const effect = effects.get(audition ? 'select' : name);
      if (effect) mixer.play(effect, { bus: 'effects', maxInstances: 1 });
    },
    prepare(song) {
      let loading = backings.get(song.id);
      if (!loading) {
        loading = renderAudio(scope.signal, song).then(({ score }) => decode(score)).catch((error) => {
          backings.delete(song.id);
          throw error;
        });
        backings.set(song.id, loading);
      }
      return loading;
    },
    async start(song, offset = 0) {
      sound.stop();
      const request = playback;
      const [backing] = await Promise.all([sound.prepare(song), effectsReady]);
      if (request !== playback) return null;
      voice = mixer.play(backing, { bus: 'music', whileSilent: 'start', offset });
      return voice;
    },
    async clicks(beats, gap, lead) {
      sound.stop();
      const request = playback;
      const [clicks] = await Promise.all([decode([clicksOf(beats, gap, lead)]), effectsReady]);
      if (request !== playback) {
        clicks.release();
        return null;
      }
      clickAsset = clicks;
      // Muting the backing in settings must not mute the calibration reference.
      voice = mixer.play(clicks, { bus: 'calibration', whileSilent: 'start' });
      return voice;
    },
    stop() {
      endPreview();
      playback++;
      lastGongAt = -Infinity;
      ringingGong = null;
      // Suspended strikes survive a pause. Retire their tails before the next scene sounds.
      mixer.stopAll({ bus: 'effects' });
      voice?.stop();
      voice = null;
      resumed = null;
      lastFrame = -Infinity;
      clickAsset?.release();
      clickAsset = null;
    },
    get playing() {
      return voice !== null && voice.state !== 'ended';
    },
    /** Convert page event time to the part of the score leaving the speakers, not the part being queued. */
    heardAt(ms) {
      if (!voice) return 0;
      const position = voice.position;
      if (mixer.state !== 'running') return position;
      const now = performance.now();
      const heard = heardPosition(context, position, ms ?? now, resumed, now, outputClock);
      // Only the live chart must advance monotonically. Events carry their own earlier times.
      if (ms !== undefined) return heard;
      lastFrame = Math.max(lastFrame, heard);
      return lastFrame;
    },
    pause: () => mixer.suspend('game'),
    resume() {
      if (voice) resumed = { time: performance.now(), position: voice.position };
      mixer.resume('game');
    },
    setOn(value) {
      if (!value) endPreview();
      mixer.master.setMuted(!value);
    },
    setMusic(value) {
      if (value === 0) endPreview();
      mixer.bus('music').setVolume(value);
    },
    get state() {
      return mixer.state;
    }
  };
  return sound;
}
