// 立体声程序化合成音响（@egret/engine/web/audio + @egret/engine/kit encodeWav）：
// 零外部音频文件依赖（兼容 iOS Safari），内置 2 首双声道循环电子铜管战斗进行曲（浮空天穹战歌 + 熔岩巨龙重金属 Boss 曲）
// 以及 15 种支持左右战场立体声声像定位的火炮、棘轮调角、涡轮蓄力、多层级爆轰与奇点黑洞音效。

import { encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from '@egret/engine/web/audio';

export const RATE = 32000;

function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

function softClip(x) {
  return Math.tanh(x);
}

function brassVoice(freq, t) {
  return (
    Math.sin(2 * Math.PI * freq * t) * 0.52 +
    Math.sin(2 * Math.PI * freq * 2 * t) * 0.28 +
    Math.sin(2 * Math.PI * freq * 3 * t) * 0.14 +
    Math.sin(2 * Math.PI * freq * 4 * t) * 0.06
  );
}

function makeStereoEffect(seconds, synthFn) {
  const len = Math.round(seconds * RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);
  let noiseSeed = 0x13579bdf;
  const noise = () => {
    noiseSeed = (Math.imul(noiseSeed, 1664525) + 1013904223) >>> 0;
    return (noiseSeed / 2147483648) - 1;
  };
  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    const [l, r] = synthFn(t, noise, i / len);
    left[i] = softClip(l);
    right[i] = softClip(r);
  }
  return [left, right];
}

function composeSkyMarchLoop() {
  // 128 BPM 8 拍欧美潮玩铜管电子进行曲（精准无缝循环 3.75s）
  const beat = 60 / 128;
  const duration = beat * 8;
  const len = Math.round(duration * RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);

  const bassNotes = [130.81, 130.81, 146.83, 164.81, 174.61, 174.61, 196.0, 146.83]; // C3..G3
  const leadNotes = [523.25, 659.25, 783.99, 659.25, 698.46, 880.0, 783.99, 587.33];

  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    const beatPos = t / beat;
    const step = Math.floor(beatPos) % 8;
    const frac = beatPos - Math.floor(beatPos);

    // 电子低音贝斯脉冲
    const bFreq = bassNotes[step];
    const bassEnv = Math.exp(-frac * 4.5);
    const bass = (Math.sin(2 * Math.PI * bFreq * t) + 0.35 * Math.sign(Math.sin(2 * Math.PI * bFreq * 0.5 * t))) * bassEnv * 0.16;

    // 凯旋铜管主旋律（宽立体声合唱微失谐）
    const lFreq = leadNotes[step];
    const brassEnv = Math.min(1, frac * 18) * Math.exp(-frac * 2.6);
    const brassL = brassVoice(lFreq * 0.998, t) * brassEnv * 0.14;
    const brassR = brassVoice(lFreq * 1.002, t) * brassEnv * 0.14;

    // 鼓组底鼓与军鼓质感
    const kickEnv = step % 2 === 0 ? Math.exp(-frac * 16) : 0;
    const kick = Math.sin(2 * Math.PI * (55 + 95 * kickEnv) * frac) * kickEnv * 0.22;
    const hatEnv = Math.exp(-((frac * 2) % 1) * 28);
    const hat = Math.sin(i * 1.73) * hatEnv * 0.035;

    left[i] = softClip(bass + kick + brassL + hat * 0.8);
    right[i] = softClip(bass + kick + brassR + hat * 1.2);
  }
  return [left, right];
}

function composeBossAnvilLoop() {
  // 136 BPM 8 拍熔火铁砧重金属工业首领战配乐
  const beat = 60 / 136;
  const duration = beat * 8;
  const len = Math.round(duration * RATE);
  const left = new Float32Array(len);
  const right = new Float32Array(len);

  const riff = [73.42, 73.42, 87.31, 73.42, 98.0, 92.5, 87.31, 65.41]; // Drop-D 重低音 Riff

  for (let i = 0; i < len; i++) {
    const t = i / RATE;
    const beatPos = t / beat;
    const step = Math.floor(beatPos) % 8;
    const frac = beatPos - Math.floor(beatPos);

    const freq = riff[step];
    const env = Math.min(1, frac * 28) * Math.exp(-frac * 3.1);
    const rawL = Math.tanh(Math.sin(2 * Math.PI * freq * t) * 2.6) * env * 0.18;
    const rawR = Math.tanh(Math.sin(2 * Math.PI * freq * 1.004 * t + 0.3) * 2.6) * env * 0.18;

    // 铁砧重锤敲击音（第 2、6 拍）
    const anvilHit = (step === 2 || step === 6) ? Math.exp(-frac * 14) : 0;
    const anvil = (Math.sin(2 * Math.PI * 820 * t) + Math.sin(2 * Math.PI * 1290 * t) * 0.6) * anvilHit * 0.13;

    const kickEnv = Math.exp(-frac * 18);
    const kick = Math.sin(2 * Math.PI * (52 + 88 * kickEnv) * frac) * kickEnv * 0.22;

    left[i] = softClip(rawL + kick + anvil * 1.1);
    right[i] = softClip(rawR + kick + anvil * 0.85);
  }
  return [left, right];
}

const EFFECTS = {
  tap: () => makeStereoEffect(0.09, (t) => {
    const env = Math.exp(-t * 48);
    const s = (Math.sin(2 * Math.PI * 880 * t) + 0.35 * Math.sin(2 * Math.PI * 1760 * t)) * env * 0.28;
    return [s, s * 0.92];
  }),
  tick_angle: () => makeStereoEffect(0.055, (t) => {
    const env = Math.exp(-t * 70);
    const s = Math.sin(2 * Math.PI * 1240 * t) * env * 0.2;
    return [s, s];
  }),
  mod_toggle: () => makeStereoEffect(0.24, (t) => {
    const f = t < 0.09 ? 587.33 : 880.0;
    const env = Math.exp(-t * 11);
    const s = brassVoice(f, t) * env * 0.32;
    return [s * 0.9, s * 1.08];
  }),
  cannon_fire: () => makeStereoEffect(0.52, (t, noise) => {
    const punch = Math.sin(2 * Math.PI * (145 * Math.exp(-t * 14) + 38) * t) * Math.exp(-t * 8.5) * 0.72;
    const blast = noise() * Math.exp(-t * 12) * 0.42;
    return [punch + blast, punch + blast * 0.94];
  }),
  pow_launch: () => makeStereoEffect(0.75, (t, noise) => {
    const sweep = brassVoice(220 + t * 660, t) * Math.exp(-t * 3.4) * 0.45;
    const boom = Math.sin(2 * Math.PI * (170 * Math.exp(-t * 10) + 35) * t) * Math.exp(-t * 5.5) * 0.65;
    const air = noise() * Math.exp(-t * 7) * 0.28;
    return [sweep + boom + air, sweep * 1.05 + boom + air * 0.9];
  }),
  blink_launch: () => makeStereoEffect(0.36, (t) => {
    const f = 420 + t * 1400;
    const env = Math.exp(-t * 7.5);
    return [Math.sin(2 * Math.PI * f * t) * env * 0.32, Math.cos(2 * Math.PI * (f * 1.02) * t) * env * 0.32];
  }),
  blink_arrive: () => makeStereoEffect(0.38, (t) => {
    const f = 1480 - t * 920;
    const env = Math.exp(-t * 8);
    const s = (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 1.5 * t)) * env * 0.32;
    return [s, s];
  }),
  cluster_split: () => makeStereoEffect(0.34, (t, noise) => {
    const crack = noise() * Math.exp(-t * 15) * 0.38;
    const ping = Math.sin(2 * Math.PI * (960 - t * 600) * t) * Math.exp(-t * 9) * 0.35;
    return [crack + ping, crack * 0.9 + ping * 1.1];
  }),
  explosion: () => makeStereoEffect(0.78, (t, noise) => {
    const sub = Math.sin(2 * Math.PI * (98 * Math.exp(-t * 7) + 28) * t) * Math.exp(-t * 4.8) * 0.78;
    const rumble = noise() * Math.exp(-t * 5.6) * 0.48;
    const debris = (Math.sin(t * 2400) * noise()) * Math.exp(-Math.max(0, t - 0.08) * 9) * 0.16;
    return [sub + rumble + debris, sub + rumble * 0.92 - debris];
  }),
  mega_explosion: () => makeStereoEffect(1.15, (t, noise) => {
    const sub = Math.sin(2 * Math.PI * (120 * Math.exp(-t * 5.5) + 24) * t) * Math.exp(-t * 3.2) * 0.88;
    const roar = noise() * Math.exp(-t * 3.6) * 0.56;
    const ring = brassVoice(110, t) * Math.exp(-t * 3.8) * 0.25;
    return [sub + roar + ring, sub + roar * 0.94 + ring * 1.06];
  }),
  cryo_blast: () => makeStereoEffect(0.68, (t, noise) => {
    const shimmer = (Math.sin(2 * Math.PI * 1960 * t) + Math.sin(2 * Math.PI * 2640 * t) * 0.6) * Math.exp(-t * 7.5) * 0.28;
    const crack = noise() * Math.exp(-t * 9.5) * 0.38;
    return [shimmer + crack, shimmer * 0.9 + crack * 1.05];
  }),
  orbital_lance: () => makeStereoEffect(0.92, (t, noise) => {
    const beam = brassVoice(180 + Math.sin(t * 45) * 28, t) * Math.exp(-t * 2.8) * 0.45;
    const zap = noise() * Math.exp(-t * 6.5) * 0.45;
    return [beam + zap, beam * 1.08 - zap * 0.8];
  }),
  singularity: () => makeStereoEffect(1.05, (t) => {
    const warp = Math.sin(2 * Math.PI * (65 + Math.sin(t * 14) * 22) * t) * Math.sin(Math.min(1, t * 3) * Math.PI * 0.5) * Math.exp(-t * 1.9) * 0.72;
    const high = Math.sin(2 * Math.PI * (420 + t * 540) * t) * Math.exp(-t * 2.6) * 0.22;
    return [warp + high, warp - high];
  }),
  pitfall_ko: () => makeStereoEffect(0.85, (t, noise) => {
    const whistle = t < 0.45 ? Math.sin(2 * Math.PI * (780 - t * 1100) * t) * 0.3 : 0;
    const splash = t >= 0.42 ? noise() * Math.exp(-(t - 0.42) * 8) * 0.55 : 0;
    return [whistle + splash, whistle * 0.95 + splash];
  }),
  target_ding: () => makeStereoEffect(0.5, (t) => {
    const env = Math.exp(-t * 6.5);
    const bell = (Math.sin(2 * Math.PI * 1046.5 * t) + 0.45 * Math.sin(2 * Math.PI * 2093 * t)) * env * 0.34;
    return [bell, bell * 0.95];
  }),
  victory: () => makeStereoEffect(1.4, (t) => {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    const idx = Math.min(3, Math.floor(t / 0.2));
    const localT = t - idx * 0.2;
    const env = Math.exp(-localT * (idx === 3 ? 2.4 : 6.5));
    const s = brassVoice(notes[idx], t) * env * 0.34;
    return [s * 0.96, s * 1.04];
  })
};

export async function createSound(scope, { soundOn = true, musicOn = true } = {}) {
  const audio = scope.use(
    createBrowserAudio({
      buses: [
        { name: 'music', volume: 0.46 },
        { name: 'effects', volume: 0.84 }
      ],
      limiter: true
    })
  );
  const mixer = audio.mixer;
  const buffers = {};

  await Promise.all([
    ...Object.entries(EFFECTS).map(async ([name, fn]) => {
      buffers[name] = scope.use(await mixer.decode(encodeWav(fn(), RATE)));
    }),
    (async () => {
      buffers.bgm_sky = scope.use(await mixer.decode(encodeWav(composeSkyMarchLoop(), RATE)));
      buffers.bgm_boss = scope.use(await mixer.decode(encodeWav(composeBossAnvilLoop(), RATE)));
    })()
  ]);

  mixer.bus('effects').setMuted(!soundOn);
  mixer.bus('music').setMuted(!musicOn);

  let currentMusicTrack = null;
  let currentMusicHandle = null;

  return {
    play(name, { volume = 1, rate = 1, pan = 0 } = {}) {
      const clip = buffers[name];
      if (!clip) return;
      mixer.play(clip, {
        bus: 'effects',
        volume,
        rate,
        pan: clamp(pan, -1, 1),
        maxInstances: 5
      });
    },
    playMusic(trackName = 'bgm_sky') {
      if (currentMusicTrack === trackName && currentMusicHandle) return;
      currentMusicHandle?.stop?.();
      currentMusicTrack = trackName;
      const clip = buffers[trackName];
      if (clip) {
        currentMusicHandle = mixer.play(clip, { bus: 'music', loop: true, volume: 0.85 });
      }
    },
    stopMusic() {
      currentMusicHandle?.stop?.();
      currentMusicHandle = null;
      currentMusicTrack = null;
    },
    setOn(value) {
      mixer.bus('effects').setMuted(!value);
    },
    setMusicOn(value) {
      mixer.bus('music').setMuted(!value);
    }
  };
}
