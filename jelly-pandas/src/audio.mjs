// 竹湾灯会 · Lanterns on the Bay. All timing is in audio-clock seconds.
// The game calls music() once per frame, including when its rules pause.
import { scoreStep, sixteenth } from './score.mjs';
import { sampleBank } from './timbres.mjs';

const melodyBus = new Set(['dizi', 'pipa', 'glass', 'strings']);
const limit = (n, max) => Math.max(0, Math.min(n, max));
const rateAt = (key, base) => 2 ** ((key - base) / 12);
const lanternKeys = [62, 66, 69, 71, 74];
const rewardKeys = [74, 76, 78, 81, 83, 86];

// Signature phrases are kept separate from the score. Reward messages are
// short enough to hear the next input. The two endings complete the hook.
const cadences = {
  start:   [62, 66, 69, 71, 74],
  levelup: [69, 74, 78, 81],
  evolve:  [62, 69, 74, 78, 81, 86],
  chest:   [66, 69, 71, 74, 81],
  revived: [62, 64, 66, 69, 74],
  down:    [71, 69, 66, 59],
  festival:[62, 66, 69, 74, 78, 81, 86],
  won:     [62, 66, 69, 71, 69, 74, 78, 81, 86],
  lost:    [69, 66, 64, 62, 57, 50],
};

// Delay between identical cues, group. The short, frequent bed of enemy
// noises cannot use up the slots needed for input or clear a reward.
const rules = {
  hit: [.09, 0], death: [.117, 0], gem: [.095, 0], splat: [.15, 0],
  pop: [.12, 0], popper: [.155, 0], bite: [.14, 0], bonk: [.13, 0],
  thud: [.16, 0], boom: [.19, 0], ring: [.27, 0], spring: [.17, 0],
  scoop: [.16, 0], inhale: [.36, 0], splash: [.22, 0], volley: [.26, 0],
  ricochet: [.16, 1], rebound: [.16, 1], jump: [.11, 1], land: [.11, 1], slam: [.18, 1], bump: [.13, 1],
  hurt: [.24, 1], charge: [.09, 1], heal: [.25, 1], shock: [.22, 1],
  telegraph: [.36, 1], click: [.045, 1], pick: [.07, 1], reroll: [.1, 1],
  lampLeap: [.16, 1], lampLink: [.16, 1], lantern: [.077, 1], lanternPulse: [.95, 0], announce: [.4, 1],
  start: [.36, 2], levelup: [.45, 2], evolve: [.65, 2], chest: [.56, 2],
  down: [.75, 2], revived: [.75, 2], bossSpawn: [1, 2],
  festival: [1.2, 2], won: [2, 2], lost: [2, 2],
};

export function createAudio() {
  let context, master, music, lead, effects, sample;
  const audio = { muted: false, volume: .5 };
  const voices = [[], [], [], []], caps = [4, 8, 12, 18];
  const last = new Map();
  let step = 0, next = 0, tick = 0, level = -1, target = -1;
  let chargeStage = 0, litUntil = 0, endUntil = 0, gems = 0, variation = 0;

  function graph(ctx) {
    const gain = (value, output) => {
      const node = ctx.createGain();
      node.gain.value = value;
      node.connect(output);
      return node;
    };
    // Smooth saturation on the loudest combined peaks. No compressor
    // make-up gain or latency on a quiet title / an isolated button.
    const guard = ctx.createWaveShaper();
    guard.curve = Float32Array.from({ length: 1025 }, (_, i) => .93 * Math.tanh((i / 512 - 1) / .93));
    guard.connect(ctx.destination);
    master = gain(audio.muted ? 0 : audio.volume, guard);
    effects = gain(1.35, master);
    music = gain(0, master);
    lead = gain(1, music);
    // Two quiet early reflections on melodies only. No feedback loop,
    // convolution, or per-note pan graph on mobile.
    if (ctx.createStereoPanner) {
      for (const [pan, delay, volume] of [[-.85, .102, .215], [.78, .19, .158]]) {
        const side = ctx.createStereoPanner(), tap = ctx.createDelay(.25);
        side.pan.value = pan;
        tap.delayTime.value = delay;
        lead.connect(tap).connect(side).connect(gain(volume, music));
      }
    }
    sample = sampleBank(ctx);
  }

  audio.unlock = () => {
    if (!context || context.state === 'closed') {
      const AudioContext = globalThis.AudioContext ?? globalThis.webkitAudioContext;
      if (!AudioContext || audio.muted) return;
      try {
        context = new AudioContext();
        graph(context);
      } catch {
        context?.close().catch(() => {});
        context = undefined;
        return;
      }
    }
    if (context.state === 'suspended' || context.state === 'interrupted')
      context.resume().catch(() => {});
  };

  function voice(group, name, key, start, duration, volume, endKey, bend = .1) {
    const pool = voices[group], now = context.currentTime;
    // onended callbacks can arrive late after a long render or a modal.
    for (let i = pool.length - 1; i >= 0; i--) if (pool[i].end <= now) pool.splice(i, 1);
    if (pool.length >= caps[group]) return;
    const { key: base, buffer } = sample(name);
    const source = context.createBufferSource(), env = context.createGain();
    const end = start + duration;
    const attack = name === 'strings' ? .148 : name === 'dizi' ? .026 : name === 'gong' ? .015 : .002;
    const release = Math.min(duration * .35, name === 'strings' ? .225 : name === 'dizi' ? .082 : .035);
    source.buffer = buffer;
    source.playbackRate.setValueAtTime(rateAt(key, base), start);
    if (endKey != null)
      source.playbackRate.exponentialRampToValueAtTime(rateAt(endKey, base), start + Math.min(duration, bend));
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(volume, start + attack);
    env.gain.setValueAtTime(volume, end - release);
    env.gain.linearRampToValueAtTime(0, end);
    source.connect(env).connect(group === 3 ? (melodyBus.has(name) ? lead : music) : effects);
    const entry = { source, end };
    pool.push(entry);
    source.onended = () => {
      source.disconnect();
      env.disconnect();
      const i = pool.indexOf(entry);
      if (i >= 0) pool.splice(i, 1);
    };
    source.start(start);
    source.stop(end);
  }

  function hush(group, now) {
    for (const { source } of voices[group]) source.stop(now + .022);
    voices[group].length = 0;
  }

  function duck(now, duration, factor) {
    // Only duck the score, never the follow-up input or warning.
    music.gain.cancelScheduledValues(now);
    music.gain.setTargetAtTime(Math.max(0, target) * factor, now, .026);
    music.gain.setTargetAtTime(Math.max(0, target), now + duration, .18);
  }

  audio.play = (type, event = {}) => {
    if (!context || audio.muted || context.state !== 'running' || !Object.hasOwn(rules, type)) return;
    const now = context.currentTime;
    const [cooldown, priority] = rules[type];
    const remote = event.panda > 0 || (type === 'land' && event.panda == null);
    if (remote && (priority === 2 || type === 'hurt')) return;
    const group = remote ? 0 : priority;
    const id = remote ? 'party' : type;
    const gap = now - (last.get(id) ?? -10);
    if (gap < (remote ? .21 : cooldown) || (now < endUntil && type !== 'click' && type !== 'start')) return;
    last.set(id, now);
    const play = (name, key, length, gain, delay = 0, to, bend) =>
      voice(group, name, key, now + delay, length, gain * (remote ? .32 : 1), to, bend);
    const chime = (keys, gap, volume, instrument = 'glass') =>
      keys.forEach((key, i) => play(instrument, key, i === keys.length - 1 ? .62 : .32, volume, i * gap));
    if (Object.hasOwn(cadences, type)) {
      const end = type === 'won' || type === 'lost';
      const descending = type === 'lost' || type === 'down';
      if (end) {
        endUntil = now + 1.55;
        hush(2, now);
      }
      if (type === 'start') endUntil = litUntil = 0;
      if (type === 'festival') litUntil = now + (event.duration ?? 8);
      // Closely spaced strings get a compact answer, leaving the long fanfare
      // for a new burst or the fifth string that secures the objective.
      const relay = type === 'festival' && gap < 8 && !event.goal;
      const keys = relay ? [74, 78, 81] : cadences[type];
      chime(keys, end ? .157 : descending ? .145 : .078, .145, descending ? 'pipa' : 'glass');
      if (relay) {
        play('drum', 42, .29, .18);
        return;
      }
      play(type === 'festival' || end ? 'gong' : 'pipa', descending ? 47 : 50, 1, .21);
      play('bass', descending ? 35 : 38, .48, .176, .034);
      if (type === 'festival' && event.perfect) {
        play('dizi', 81, .43, .119, .46);
        play('dizi', 86, .56, .128, .76);
      }
      duck(now, end ? 1.46 : .37, end ? .08 : .49);
      return;
    }
    // Small variations are independent of the seeded game simulation.
    const colour = [0, 3, -2, 2, -1][variation++ % 5];
    switch (type) {
      case 'click':
        play('block', 68, .07, .146);
        play('drop', 76, .078, .105, .012, 81, .052);
        break;
      case 'pick': chime([74, 81, 86], .049, .14); break;
      case 'reroll':
        play('sand', 53, .14, .15);
        chime([76, 69, 74], .055, .135, 'pipa');
        break;
      case 'charge':
        play('glass', [62, 69, 74][event.stage - 1], .23, .096);
        play('drop', 47 + event.stage * 5, .139, .093, 0, 59 + event.stage * 5);
        break;
      case 'ricochet':
        play('block', event.friend ? 69 : 62, .085, .1);
        play('boing', 45, .21, .14, .014, 65 + limit(event.speed ?? 5, 12), .13);
        break;
      case 'lampLeap':
        play('brush', 54, .27, .18, 0, 81, .15);
        break;
      case 'lampLink':
        play('glass', 85, .31, .14, .025);
        play('drop', 73, .14, .165, 0, 85, .073);
        break;
      case 'rebound': {
        // The normal jump cue supplies the rubber transient. Answer it with a
        // drum at the feet and a rising pentatonic phrase above the character.
        const tier = limit((event.combo ?? 1) - 1, 4);
        const key = lanternKeys[tier];
        play(event.drum ? 'drum' : 'block', event.drum ? 38 : key, .28, event.drum ? .32 : .13);
        play('pipa', key, .36, .17, .031);
        play('glass', key + 12, .49, .12, .096);
        if (event.combo === 3) {
          play('dizi', 81, .55, .14, .19, 86, .18);
          duck(now, .22, .62);
        }
        break;
      }
      case 'jump': {
        const power = limit(event.power ?? 0, 1);
        play('boing', 49, .24, .225, 0, 73 + power * 12, .178);
        play('drop', 69, .154, .095, .06, 81 + power * 7);
        if (power > .77) play('glass', 86, .38, .105, .115);
        break;
      }
      case 'land':
        play('drum', 43, .14, .091 + .015 * limit(event.fall ?? 1, 9));
        play('boing', 60, .117, .107, .013, 42, .055);
        break;
      case 'slam':
        play('drum', 36, .36, .39);
        play('brush', 51, .27, .208);
        play('boing', 64, .215, .178, .012, 40);
        play('drop', 62, .13, .132, .109, 74);
        duck(now, .135, .62);
        break;
      case 'bump': play('boing', 64, .185, .21, 0, 51, .071); break;
      case 'lantern': {
        const k = lanternKeys[limit((event.count ?? 1) - 1, lanternKeys.length - 1)];
        play('pipa', k, .34, .153);
        play('glass', k + 12, .46, .089 + .008 * limit(event.streak ?? 1, 5), .055);
        break;
      }
      case 'lanternPulse':
        if (now - (last.get('festival') ?? -10) > .8) play('drop', 49, .32, .154, 0, 71, .26);
        break;
      case 'gem':
        gems = gap > .59 ? 0 : (gems + 1) % rewardKeys.length;
        play('glass', rewardKeys[gems], .199, .088);
        break;
      case 'heal': chime([66, 71, 78], .084, .13); break;
      case 'hurt':
        play('boing', 55, .24, .247, 0, 37);
        play('block', 51, .125, .208);
        duck(now, .145, .58);
        break;
      case 'bossSpawn':
        play('gong', 46, 1.86, .33);
        play('drum', 33, .4, .31);
        play('drum', 38, .32, .27, .225);
        play('drum', 34, .39, .37, .345);
        duck(now, .6, .44);
        break;
      case 'announce':
        if (event.key === 'trickReward' || event.key === 'bossDown') chime([69, 71, 74], .081, .154);
        else chime([59, 66, 59], .12, .159, 'pipa');
        break;
      case 'telegraph':
        play('gong', 60, .74, .207, 0, 66, .54);
        play('block', 56, .14, .231, .26);
        break;
      case 'volley': play('brush', 59, .296, .166, 0, 47); break;
      case 'shock': play('drum', 32, .44, .347); play('gong', 48, .81, .182); break;
      case 'hit': play('block', 60 + colour, .079, .097); break;
      case 'death': play('drop', 74 + colour, .128, .116, 0, 51, .084); break;
      case 'ring': play('glass', 66, .289, .113, 0, 78, .163); break;
      case 'spring': play('boing', 51, .197, .136, 0, 79, .14); break;
      case 'inhale': play('brush', 48, .337, .093, 0, 69, .24); break;
      case 'splash':
        play('brush', 55, .29, .154);
        play('drop', 57, .16, .116, .064, 74);
        break;
      case 'splat': play('brush', 47, .127, .116); break;
      case 'boom': play('drum', 34, .249, .181); break;
      case 'scoop': play('drop', 55, .136, .103, 0, 71); break;
      case 'pop': play('drop', 77 + colour, .084, .112, 0, 60); break;
      case 'popper': play('sand', 52, .122, .144); break;
      case 'bite': play('block', 72 + colour, .074, .093); break;
      case 'bonk': play('boing', 59 + colour, .117, .13, 0, 47); break;
      case 'thud': play('drum', 43, .157, .138); break;
    }
  };

  // 0 menu, 1 run, 2 surge / danger, 3 boss. Charge is in simulation
  // seconds. Never replay a backlog after tab suspension or slow frames.
  const scoreVoice = (name, key, duration, volume, delay = 0) =>
    voice(3, name, key, next + delay, duration, volume);
  audio.music = (state, charge = 0, rainbow = false) => {
    if (!context || audio.muted || context.state !== 'running') return;
    const now = context.currentTime;
    const stage = charge >= .735 ? 3 : charge >= .45 ? 2 : charge >= .18 ? 1 : 0;
    if (stage > chargeStage) audio.play('charge', { stage });
    chargeStage = stage;
    if (level !== state) {
      level = state;
      target = level < 0 ? 0 : level === 0 ? .71 : .95;
      music.gain.cancelScheduledValues(now);
      music.gain.setTargetAtTime(target, now, level < 0 ? .037 : .154);
    }
    if (level < 0) return;
    if (next < now || !tick) next = now + .029;
    const goal = sixteenth(level);
    while (next < now + .185) {
      // Ease into tempo changes without resetting beat or phrase. Each
      // long / short pair still adds up to two straight sixteenths.
      tick = tick ? tick + (goal - tick) * .21 : goal;
      scoreStep(step, level, level > 0 && now < litUntil, tick, scoreVoice, rainbow);
      next += tick * (step % 2 ? .93 : 1.07);
      step++;
    }
  };

  audio.setMuted = (muted) => {
    if (audio.muted === muted) return;
    audio.muted = muted;
    if (!context) return;
    const now = context.currentTime;
    master.gain.setTargetAtTime(muted ? 0 : audio.volume, now, .004);
    if (muted) {
      for (let i = 0; i < voices.length; i++) hush(i, now);
      last.clear();
      chargeStage = 0;
      next = endUntil = litUntil = 0;
    }
    level = -1;
  };
  return audio;
}
