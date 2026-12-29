import { createBrowserAudio } from '@egret/engine/web/audio';
import { createSeaSound } from './view/seasound.mjs';

// Distances are in metres. Delayed transients run on voyage time so a
// suspended tab cannot queue up an entire salvo for the next animation.
export function createSound(scope) {
  let mixer, sea, enabled = false, fleet, track, music, call, language;
  const decoded = new Map(), queue = [], strikes = new Map();
  let onAttack = false;
  let contact = -Infinity, nextCall = 0, intensity = 0, announced = false;
  const report = cause => console.warn('Tidewake audio', cause);
  // Only fetch bytes after the harbour is interactive. The first user
  // gesture still unlocks audio, and a muted session skips these requests.
  const primed = new Map();
  const trackUrl = key => new URL('../assets/' + key + '.m4a', import.meta.url).href;
  async function fetchTrack(key, priority = 'auto') {
    const response = await fetch(trackUrl(key), { priority });
    if (!response.ok) throw Error('Missing track ' + key);
    return response.arrayBuffer();
  }
  function prime(lang) {
    for (const key of [lang + '-post', 'battery', lang + '-sunk', lang + '-hold']) {
      if (primed.has(key) || decoded.has(key)) continue;
      // A missed speculative request must not silence the rest of the voyage.
      primed.set(key, fetchTrack(key, 'low').catch(() => null));
    }
  }
  function need(key) {
    if (decoded.has(key)) return decoded.get(key);
    decoded.set(key, null);
    const pending = primed.get(key);
    primed.delete(key);
    const decode = async () => mixer.decode((await pending) ?? await fetchTrack(key));
    // The first broadside can arrive within a second of leaving the harbour.
    // Open the fast-start score in the briefing. Keep short cues sample-triggered.
    const ready = key === 'strait' ? mixer.stream(trackUrl(key)).catch(decode) : decode();
    ready.then(sound => decoded.set(key, sound)).catch(report);
  }
  function score(key, volume) {
    const sound = need(key);
    if (!sound || (key === track && intensity === volume)) return;
    if (track !== key) {
      music = mixer.playMusic(sound, { volume, fade: 1.3 });
      track = key;
    } else music?.setVolume(volume, { fade: 0.42 });
    intensity = volume;
  }
  // Route impacts and delayed shots through the same bus. A call can start
  // while a broadside is still ringing, or before a distant shot arrives.
  function duck(active) {
    const fade = active ? 0.016 : 0.32;
    // Protect the initial consonants even if the first salvo was already fired.
    onAttack = active;
    mixer.bus('ordnance').setVolume(active ? 0.15 : 1, { fade });
    mixer.bus('effects').setVolume(active ? 0.62 : 1, { fade });
    mixer.bus('music').setVolume(active ? 0.52 : 1, { fade });
  }
  function play(key, volume, rate = 1, pan = 0, maxInstances = 2, bus = 'effects') {
    if (!enabled || !mixer) return;
    const sound = need(key);
    if (sound) return mixer.play(sound, { volume, rate, pan, maxInstances, bus });
  }
  function hail(v, key) {
    if (v.t < nextCall || !language) return;
    const cue = play(language + '-' + key, language === 'en' ? 0.96 : 0.77, 1, 0, 1, 'crew');
    if (!cue) return;
    call = cue;
    duck(true);
    nextCall = v.t + 4.8;
    return true;
  }
  function silence() {
    queue.length = 0;
    if (call) {
      call.stop({ fade: 0.04 });
      call = null;
      duck(false);
    }
    sea?.stop();
  }
  return {
    prime,
    brief(lang) {
      if (!enabled || !mixer) return;
      for (const key of [lang + '-post', 'battery', lang + '-sunk', lang + '-hold', 'strait']) need(key);
    },
    set(on) {
      enabled = on;
      if (!on) {
        silence();
        mixer?.suspend();
        return;
      }
      if (mixer) {
        mixer.resume();
        return;
      }
      try {
        mixer = scope.use(createBrowserAudio({ onError: report, buses: ['music', 'effects', 'ordnance', 'crew'] })).mixer;
        for (const key of ['sail', 'steel', 'fire']) need(key);
      } catch (error) {
        report(error);
      }
    },
    update(v, live, lang) {
      if (!enabled || !mixer) return;
      if (call?.state === 'ended') {
        call = null;
        duck(false);
      } else if (onAttack && call?.position >= 0.64) {
        onAttack = false;
        mixer.bus('ordnance').setVolume(0.36, { fade: 0.15 });
      }
      if (fleet !== v?.ships) {
        silence();
        fleet = v?.ships;
        strikes.clear();
        contact = -Infinity;
        announced = false;
        nextCall = 0;
      }
      if (v && live) {
        sea ??= createSeaSound(mixer);
        sea.update(v, true);
        const actor = fleet[v.active];
        if (v.t > contact - 6 && fleet.some(s => s.enemy && s.hp > 0 &&
          Math.hypot(s.x - actor.x, s.z - actor.z) < 52)) contact = v.t + 7;
        if (v.t < contact) {
          language = lang === 'en' ? 'en' : 'zh';
          for (const key of ['battery', 'oak', 'linen', 'plume']) need(key);
          need(language + '-post');
          need(language + '-sunk');
          need(language + '-hold');
          if (!announced && v.t + 2 < contact && hail(v, 'post')) announced = true;
        }
        for (let i = queue.length - 1; i >= 0; i--) {
          const s = queue[i];
          if (v.t < s.due) continue;
          if (v.t - s.due < 0.2) play(s.key, s.volume, s.rate, s.pan, 2, 'ordnance');
          queue.splice(i, 1);
        }
        if (contact > v.t) {
          score('strait', actor.hp < actor.maxHp * 0.32 ? 0.31 : 0.23);
          return;
        }
      } else if (sea) {
        if (queue.length || call) silence();
        sea.update(v, false);
        if (v?.status === 'sailing' && track) return;
      }
      score('sail', 0.32);
    },
    clang(parry) {
      play('steel', parry ? 0.55 : 0.29, parry ? 1.12 : 0.79);
    },
    salvage() {
      play('steel', 0.28, 1.58);
    },
    event(v, e) {
      if (!enabled || !mixer || fleet !== v.ships) return;
      const me = e.shipIndex === v.active;
      const actor = fleet[v.active];
      const dx = e.x - actor.x, dz = e.z - actor.z;
      const distance = Math.hypot(dx, dz);
      if (!(distance < 75)) return;
      if (e.type === 'sink' && e.enemy) hail(v, 'sunk');
      if (e.type === 'hit' && me && e.system === 'leak') hail(v, 'hold');
      const fire = e.type === 'fire', hit = e.type === 'hit';
      if (!fire && !hit && e.type !== 'splash') return;
      const heavy = e.ammo === 'heavy';
      const p = Math.max(-1, Math.min(1, (dx * Math.cos(actor.yaw) + dz * Math.sin(actor.yaw)) / 23));
      const pan = me && fire ? 0.35 * e.side : p * 0.74;
      const key = fire ? (decoded.get('battery') ? 'battery' : 'fire') :
        hit ? e.sailDamage > 0 && e.damage < 8 ? 'linen' : 'oak' : e.rock ? 'oak' : 'plume';
      const id = key + e.shipIndex + e.side;
      if (v.t < strikes.get(id)) return;
      strikes.set(id, v.t + (fire ? 0.12 : 0.25));
      const gain = fire ? (heavy ? 0.86 : 0.71) : hit ? 0.63 : 0.39;
      const volume = gain / (1 + distance / 28);
      const rate = heavy ? 0.79 : e.ammo === 'grape' ? 1.23 : e.ammo === 'chain' ? 1.1 : 1;
      if (me) play(key, volume, rate, pan, 2, 'ordnance');
      else if (queue.length < 12) queue.push({ key, pan, volume, rate, due: v.t + distance / 343 });
    },
  };
}
