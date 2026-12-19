// The first gesture and every weapon are ready before the first screen.
// The remaining effects and the requested score render off the frame loop.
import { createAudioCues, encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from '@egret/engine/web/audio';
import { RATE } from './instruments.mjs';
import { SOUNDS } from './effects.mjs';

export { RATE, SOUNDS };

const core = ['tap', 'cannon', 'heavyCannon', 'railgun', 'flame'];
const reports = new Set(['cannon', 'heavyCannon', 'railgun', 'flame', 'explode']);
const loud = new Set(['ult', 'bossPartBreak', 'bossSpawn', 'hqHit', 'bossVentOpen']);
const musicLevel = 0.449;

// A salvo can contain several impacts in a single frame. Keep a few
// distinct tails without allowing every fragment to start its own voice.
const limits = {
  cannon: [0.052, 3, 0.053], heavyCannon: [0.068, 3, 0.047],
  railgun: [0.063, 3, 0.043], flame: [0.07, 3, 0.043],
  explode: [0.084, 3, 0.072], brickBreak: [0.087, 2, 0.091],
  tankHit: [0.103, 2, 0.083], ricochet: [0.071, 2, 0.044],
  steelBreak: [0.14, 2, 0.057], armorPop: [0.118, 2, 0.041],
  shieldBlock: [0.12, 2, 0.018], targetLock: [0.36, 1, 0],
  hqHit: [0.68, 1, 0], bossSpawn: [1.2, 1, 0], medal: [0.43, 1, 0]
};

// Some embedded browsers disallow module workers. In that case, yield
// between cues and bars so a full arrangement never blocks a single frame.
const yieldTask = () => new Promise(resolve => setTimeout(resolve, 0));

// Egret 7.3 encodes 16-bit PCM with a 44-byte RIFF header. Keep its
// quantisation and interleaving exact, but yield between two-second
// sections. Only the two payload sizes differ from the opening header.
export async function encodeScore(channels, closed = () => false) {
  const frames = channels[0].length;
  const part = RATE * 2;
  const header = 44, stride = channels.length * 2;
  const wav = new Uint8Array(header + frames * stride);
  for (let start = 0; start < frames; start += part) {
    if (start) await yieldTask();
    if (closed()) throw new Error('Audio host closed');
    const block = channels.map(channel => channel.subarray(start, start + part));
    const bytes = encodeWav(block, RATE);
    if (bytes.length !== header + block[0].length * stride) return encodeWav(channels, RATE);
    if (start === 0) wav.set(bytes);
    else wav.set(bytes.subarray(header), header + start * stride);
  }
  const view = new DataView(wav.buffer);
  view.setUint32(4, wav.length - 8, true);
  view.setUint32(40, wav.length - header, true);
  return wav;
}

async function render(job, workers, closed, receive) {
  if (typeof Worker === 'function') {
    const completed = await new Promise(resolve => {
      let worker;
      try {
        const url = new URL('./render-worker.mjs', import.meta.url);
        url.search = new URL(import.meta.url).search;
        worker = new Worker(url, { type: 'module' });
      } catch {
        return resolve(false);
      }
      const finish = ok => {
        workers.delete(cancel);
        worker.terminate();
        resolve(ok);
      };
      const cancel = () => finish(false);
      workers.add(cancel);
      worker.onerror = event => {
        event.preventDefault();
        cancel();
      };
      worker.onmessageerror = cancel;
      worker.onmessage = ({ data }) => {
        if (data.done) finish(true);
        else if (!closed()) receive(data.pcm, data.name);
      };
      worker.postMessage(job);
    });
    if (completed || closed()) return;
  }
  if (job.kind === 'effects') {
    for (const name of job.names) {
      await yieldTask();
      if (closed()) return;
      receive(SOUNDS[name](), name);
    }
  } else {
    const { score } = await import('./score.mjs');
    const bars = score(job.boss);
    while (!closed()) {
      await yieldTask();
      if (closed()) return;
      const step = bars.next();
      if (step.done) {
        receive(step.value);
        break;
      }
    }
  }
}

export async function createSound(scope, { on = true, musicOn = true, context } = {}) {
  const audio = scope.use(createBrowserAudio({
    context,
    buses: [
      { name: 'effects', volume: 0.74, muted: !on },
      { name: 'music', volume: musicLevel, muted: !musicOn }
    ],
    maxVoices: 12,
    limiter: true
  }));
  const { mixer } = audio;
  const effects = mixer.bus('effects'), music = mixer.bus('music');
  const workers = new Set(), pending = new Set(), cues = new Map(), tracks = new Map();
  const recent = new Map();
  let requested = '', duckTimer, paused = false;
  const closed = () => mixer.state === 'closed';
  const report = error => {
    if (!closed()) console.warn('Audio cue unavailable', error.code ?? error.name);
  };
  scope.use({
    dispose() {
      clearTimeout(duckTimer);
      for (const cancel of workers) cancel();
      recent.clear();
    }
  });

  async function prepare(name, pcm) {
    if (pending.has(name) || cues.has(name) || closed()) return;
    pending.add(name);
    try {
      const sound = scope.use(await mixer.decode(encodeWav(pcm, RATE)));
      const [cooldown, maxVoices, spread] = limits[name] ?? [0.075, 2, 0];
      cues.set(name, createAudioCues(mixer, {
        [name]: { sounds: [sound], cooldown, maxVoices, rate: [1 - spread, 1 + spread] }
      }, { now: () => audio.context.currentTime }));
      // A non-weapon event may arrive while the secondary bank is warming.
      // Only the most recent, still-relevant event may play after its decode.
      const event = recent.get(name);
      recent.delete(name);
      if (event && performance.now() - event.at < 140) play(name, event.options);
    } finally {
      pending.delete(name);
    }
  }
  await Promise.all(core.map(name => prepare(name, SOUNDS[name]())));
  const extras = Object.keys(SOUNDS).filter(name => !core.includes(name));
  void render({ kind: 'effects', names: extras }, workers, closed,
    (pcm, name) => void prepare(name, pcm).catch(report)).catch(report);

  function restoreBed() {
    clearTimeout(duckTimer);
    if (!closed()) music.setVolume(paused ? musicLevel * 0.31 : musicLevel, { fade: 0.26 });
  }

  function play(name, { volume = 1, rate = 1, pan = 0 } = {}) {
    if (!Object.hasOwn(SOUNDS, name) || closed()) return;
    if (name === 'victory' || name === 'defeat' || name === 'draw') stopMusic();
    if (effects.muted || mixer.state !== 'running') return;
    const cue = cues.get(name);
    if (!cue) {
      recent.set(name, { at: performance.now(), options: { volume, rate, pan } });
      return;
    }
    const voices = effects.voices;
    // Share headroom across unrelated cues, in addition to the per-cue
    // limit. Give the player's report precedence over incidental debris.
    const priority = reports.has(name) && volume > 0.56;
    const trim = 1 / Math.sqrt(1 + voices * (priority ? 0.32 : 0.61));
    const voice = cue.play(name, { volume: volume * trim, rate, pan });
    if (voice && loud.has(name) && !paused) {
      clearTimeout(duckTimer);
      music.setVolume(musicLevel * 0.63, { fade: 0.045 });
      duckTimer = setTimeout(restoreBed, 339);
    }
  }

  // Egret owns the music voice, including gesture unlock, looping and
  // crossfading. A late decode must never restart an old scene's score.
  function select(name) {
    requested = name;
    if (closed() || music.muted || pending.has(name)) return;
    const sound = tracks.get(name);
    if (sound) {
      if (mixer.music?.sound !== sound) mixer.playMusic(sound, { fade: 0.38 });
      return;
    }
    pending.add(name);
    void render({ kind: 'music', boss: name === 'boss' }, workers, closed, pcm => {
      void encodeScore(pcm, closed).then(bytes => mixer.decode(bytes)).then(clip => {
        tracks.set(name, scope.use(clip));
        pending.delete(name);
        if (requested === name && !closed()) select(name);
      }).catch(error => {
        pending.delete(name);
        report(error);
      });
    }).catch(error => {
      pending.delete(name);
      report(error);
    });
  }

  function stopMusic() {
    requested = '';
    paused = false;
    recent.clear();
    restoreBed();
    if (!closed()) mixer.stopMusic({ fade: 0.29 });
  }

  return {
    play,
    startMusic(name = 'battle') {
      select(name === 'boss' ? 'boss' : 'battle');
    },
    stopMusic,
    setPaused(value) {
      paused = Boolean(value);
      recent.clear();
      restoreBed();
    },
    setOn(value) {
      recent.clear();
      effects.setMuted(!value);
      if (!value && !closed()) mixer.stopAll({ bus: 'effects' });
    },
    setMusicOn(value) {
      music.setMuted(!value);
      if (value && requested) select(requested);
    }
  };
}
