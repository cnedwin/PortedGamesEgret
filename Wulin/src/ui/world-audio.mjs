import { clampVolume } from './soundtrack.mjs';
import { createInputGroup } from './audio-graph.mjs';

const AMBIENCE_KEY = 'wulin-ambience';
const WORLD_AUDIO = new URL('../../assets/audio/world/', import.meta.url);
const LOOP_LEVELS = {
  courtyard: 1, 'courtyard-dusk': .94, 'courtyard-night': .90, realm: .94, march: 1,
};
const SKY_BEDS = new Set(['rain', 'mist', 'snow', 'after']);
const STRIKES = ['sword', 'saber', 'fist', 'palm', 'kick', 'point', 'spear', 'staff', 'dart'];
const EFFECTS = [...STRIKES, 'hit', 'heal', 'miss'];
const STRIKE_LIMIT = 3;
// These offsets skip the quiet lead-in of the decoded samples. Attack character stays in the clip.
const ATTACK_OFFSET = {
  sword: .024, saber: .028, fist: .017, palm: .056, kick: .019, point: .007,
  spear: .022, staff: .028, dart: .017, hit: 0, heal: .043, miss: .028,
};
const HIT_TAIL = .16;

/** Match the seat's visual clock, including the twilight before sunrise. */
export function courtyardTrack(hour) {
  if (hour < 5.1 || hour >= 19.4) return 'courtyard-night';
  if (hour < 6.8 || hour >= 17) return 'courtyard-dusk';
  return 'courtyard';
}

function createLoopLayer(clips, fadeSeconds, getLevel, getDuck,
  load = track => clips.load(new URL(track + '.mp3', WORLD_AUDIO))) {
  let wanted, pending, playing, retiring, input;
  let retryAfter = 0;

  function retire(immediate = false) {
    if (immediate) {
      const now = clips.context?.currentTime ?? 0;
      for (const entry of [retiring, playing]) if (entry) try { entry.source.stop(now); } catch {}
      retiring = playing = undefined;
      return;
    }
    if (!playing) return;
    const now = clips.context.currentTime;
    if (retiring) retiring.source.stop(now);
    const { source, gain } = playing;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setTargetAtTime(0, now, fadeSeconds / 4);
    source.stop(now + fadeSeconds);
    retiring = playing;
    playing = undefined;
  }

  function select(track, immediate = false) {
    if (wanted !== track) retryAfter = 0;
    wanted = track;
    if (!track) {
      pending = undefined;
      retire(immediate);
      return;
    }
    if (playing?.track === track) { pending = undefined; return; }
    if (pending?.track === track || clips.context.currentTime < retryAfter) return;
    const request = { track };
    pending = request;
    void load(track).then(buffer => {
      if (request !== pending || wanted !== track) return;
      const context = clips.context;
      const source = context.createBufferSource();
      const gain = context.createGain();
      const now = context.currentTime;
      source.buffer = buffer;
      source.loop = true;
      gain.gain.setValueAtTime(0, now);
      gain.gain.setTargetAtTime(getLevel(track), now, fadeSeconds / 4);
      input ??= clips.createInput('ambience', { duck: getDuck() });
      source.connect(gain).connect(input.input);
      retire();
      const entry = { source, gain, track };
      playing = entry;
      source.onended = () => {
        if (retiring === entry) retiring = undefined;
        source.disconnect();
        gain.disconnect();
      };
      source.start();
    }).catch(() => {
      if (pending !== request) return;
      // Do not loop the previous location indefinitely when its
      // replacement fails to load. A stale failure cannot stop a new bed.
      retryAfter = clips.context.currentTime + 2;
      retire();
    }).finally(() => {
      if (pending === request) pending = undefined;
    });
  }

  function mix() {
    input?.setDuck(getDuck(), { timeConstant: .075 });
    const now = clips.context.currentTime;
    if (playing) {
      playing.gain.gain.cancelScheduledValues(now);
      playing.gain.gain.setTargetAtTime(getLevel(playing.track), now, .075);
    }
    if (retiring) {
      const param = retiring.gain.gain;
      param.cancelScheduledValues(now);
      param.setTargetAtTime(Math.min(param.value, getLevel(retiring.track)), now, .025);
      param.setTargetAtTime(0, now + .035, fadeSeconds / 4);
    }
  }

  return { select, mix };
}

/** Keep scene beds separate from the short march overlay and from the combat mixer. */
export function createWorldAmbience(storage, clips) {
  let on = true, volume = .36, ducked = false;
  let sceneTrack, marching = false, hidden = globalThis.document?.hidden ?? false;
  let marchWarm;
  try {
    const saved = JSON.parse(storage?.getItem(AMBIENCE_KEY) ?? 'null');
    if (typeof saved?.on === 'boolean') on = saved.on;
    if (Number.isFinite(saved?.volume)) volume = clampVolume(saved.volume);
  } catch {
    // Play with the defaults when settings storage is unavailable.
  }
  const sceneLayer = createLoopLayer(clips, .85, track => volume * LOOP_LEVELS[track], () => ducked ? .38 : 1);
  const marchLayer = createLoopLayer(clips, .23, track => volume * LOOP_LEVELS[track], () => ducked ? .25 : 1);

  let weather;
  const skyLayer = createLoopLayer(clips, .58, () => volume, () => ducked ? .28 : 1, async sky => {
    const { weatherBed } = await import('./court-score.mjs');
    if (hidden || !on || !volume || weather !== sky) return;
    return weatherBed(clips.context, sky);
  });

  function sync() {
    const enabled = clips.ready && on && volume > 0 && !hidden;
    sceneLayer.select(enabled ? sceneTrack : undefined, hidden);
    skyLayer.select(enabled ? weather : undefined, hidden || !on || !volume);
    marchLayer.select(enabled && sceneTrack === 'realm' && marching ? 'march' : undefined, hidden);
    if (enabled && sceneTrack === 'realm' && !marchWarm) {
      marchWarm = clips.load(new URL('march.mp3', WORLD_AUDIO)).catch(() => { marchWarm = undefined; });
    }
  }

  function mix() {
    if (!clips.context) return;
    sceneLayer.mix();
    marchLayer.mix();
    skyLayer.mix();
  }

  return {
    get on() { return on; },
    get volume() { return volume; },
    set(change) {
      if (typeof change.on === 'boolean') on = change.on;
      if (Number.isFinite(change.volume)) volume = clampVolume(change.volume);
      try { storage?.setItem(AMBIENCE_KEY, JSON.stringify({ on, volume })); } catch {}
      sync();
      mix();
    },
    select(track, march = false) {
      sceneTrack = track;
      if (!track?.startsWith('courtyard')) weather = undefined;
      marching = march;
      sync();
    },
    weather(sky) {
      const next = sceneTrack?.startsWith('courtyard') && SKY_BEDS.has(sky) ? sky : undefined;
      if (next === weather) return;
      weather = next;
      sync();
    },
    setHidden(value) { hidden = value; sync(); },
    refresh() { sync(); mix(); },
    duck(value) { ducked = value; mix(); },
  };
}

/** Three strike voices and one reserved impact voice. A faster battle never queues extra audio. */
export function createCombatAudio(clips, settings) {
  let engaged = false;
  let hidden = globalThis.document?.hidden ?? false;
  let ducked = false;
  const buffers = new Map();
  const active = new Set();
  const lastCue = new Map();
  let hitActive = false;
  let detailActive = false;
  let loaded = false;

  const group = createInputGroup(clips, 'effects',
    () => (settings.on && !hidden ? settings.volume * .54 : 0) * (ducked ? .22 : 1),
    () => ducked ? .015 : .10);
  const mix = () => group.refresh();

  function prepare() {
    if (!clips.ready || loaded || !settings.on) return;
    loaded = true;
    for (const cue of EFFECTS) {
      void clips.load(new URL(cue + '.mp3', WORLD_AUDIO)).then(buffer => buffers.set(cue, buffer), () => { loaded = false; });
    }
  }

  function silence(immediate = false) {
    if (!active.size) return;
    const now = clips.context.currentTime;
    for (const voice of active) {
      if (voice.stopping && !immediate) continue;
      voice.stopping = true;
      const { source, gain } = voice;
      if (!immediate) {
        gain.gain.cancelScheduledValues(now);
        gain.gain.setTargetAtTime(0, now, .008);
      }
      try { source.stop(now + (immediate ? 0 : .04)); } catch {}
    }
  }

  function emit(cue, pan, level) {
    const buffer = buffers.get(cue);
    if (!buffer) return;
    const context = clips.context;
    const now = context.currentTime;
    if (now - (lastCue.get(cue) ?? -Infinity) < .095) return;
    // Keep room for one material impact when a whole line attacks on the same frame.
    const hit = cue === 'hit';
    const detail = cue === 'miss' || cue === 'heal';
    const strikes = active.size - Number(hitActive);
    if (hit ? hitActive : strikes >= STRIKE_LIMIT || (detail && (detailActive || strikes >= STRIKE_LIMIT - 1))) return;
    const source = context.createBufferSource();
    const gain = context.createGain();
    const input = group.add({ pan });
    source.buffer = buffer;
    // A short ramp avoids a click when starting from a nonzero sample.
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(level, now + .004);
    if (hit) {
      gain.gain.setValueAtTime(level, now + HIT_TAIL - .04);
      gain.gain.linearRampToValueAtTime(0, now + HIT_TAIL);
    }
    source.connect(gain).connect(input.input);
    const voice = { source, gain, stopping: false };
    if (hit) hitActive = true;
    if (detail) detailActive = true;
    active.add(voice);
    source.onended = () => {
      active.delete(voice);
      if (hit) hitActive = false;
      if (detail) detailActive = false;
      source.disconnect();
      gain.disconnect();
      group.remove(input);
    };
    const offset = Math.min(ATTACK_OFFSET[cue], Math.max(0, buffer.duration - .01));
    if (hit) source.start(now, offset, HIT_TAIL);
    else source.start(now, offset);
    lastCue.set(cue, now);
  }

  return {
    prepare,
    setEngaged(value) {
      if (engaged === value) return;
      engaged = value;
      if (value) prepare();
      else {
        silence();
        lastCue.clear();
      }
    },
    setHidden(value) { hidden = value; mix(); if (hidden) silence(true); },
    settingsChanged() { mix(); if (!settings.on || !settings.volume) silence(); else if (engaged) prepare(); },
    duck(value) { ducked = value; mix(); },
    silence,
    contact({ type, klass, x, critical }) {
      if (!engaged || hidden || !settings.on || !settings.volume || !clips.ready || clips.context?.state !== 'running') return;
      const pan = Math.max(-.46, Math.min(.46, x / 29));
      if (type === 'miss' || type === 'heal') {
        emit(type, pan, type === 'miss' ? .38 : .58);
      } else {
        const strike = STRIKES.includes(klass) ? klass : 'fist';
        const level = strike === 'dart' || strike === 'point' ? 1.22 : 1;
        emit(strike, pan, level * (critical ? .88 : .72));
        emit('hit', pan, critical ? .65 : .46);
      }
    },
  };
}
