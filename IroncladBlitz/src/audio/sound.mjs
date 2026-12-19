// 欧美重装工业电子 + 铜管战歌与物理炮击音效合成器（32 kHz 立体声 WAV 实时编码，零外部音频文件依赖）。
// Procedural stereo audio synthesizer: Western industrial-brass battle & boss scores + punchy cannon, railgun, metallic ricochet ping, and masonry shatter foley.

import { encodeWav } from '@egret/engine/kit';
import { createBrowserAudio } from '@egret/engine/web/audio';

export const RATE = 32000;

function makeStereo(seconds) {
  const len = Math.max(1, Math.round(seconds * RATE));
  return [new Float32Array(len), new Float32Array(len)];
}

function softClip(x) {
  return Math.tanh(x);
}

/** Synthesize one-shot stereo combat foley. */
export const SOUNDS = {
  tap: () => {
    const [L, R] = makeStereo(0.09);
    for (let i = 0; i < L.length; i++) {
      const t = i / RATE;
      const env = Math.exp(-t * 48);
      const s = (Math.sin(2 * Math.PI * 880 * t) + 0.35 * Math.sin(2 * Math.PI * 1760 * t)) * env * 0.28;
      L[i] = s;
      R[i] = s * 0.92;
    }
    return [L, R];
  },
  cannon: () => {
    const [L, R] = makeStereo(0.38);
    let nSeed = 1337;
    for (let i = 0; i < L.length; i++) {
      const t = i / RATE;
      nSeed = (Math.imul(nSeed, 1664525) + 1013904223) >>> 0;
      const noise = (nSeed / 2147483648 - 1);
      const freq = 52 + 180 * Math.exp(-t * 28);
      const sub = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 11);
      const punch = noise * Math.exp(-t * 26) * 0.55;
      const clack = Math.sin(2 * Math.PI * 620 * t) * Math.exp(-Math.abs(t - 0.04) * 95) * 0.22;
      const s = softClip((sub * 0.85 + punch + clack) * 0.72);
      L[i] = s;
      R[i] = softClip(s * 0.96 + noise * Math.exp(-t * 32) * 0.08);
    }
    return [L, R];
  },
  heavyCannon: () => {
    const [L, R] = makeStereo(0.56);
    let nSeed = 9001;
    for (let i = 0; i < L.length; i++) {
      const t = i / RATE;
      nSeed = (Math.imul(nSeed, 1664525) + 1013904223) >>> 0;
      const noise = (nSeed / 2147483648 - 1);
      const freq = 38 + 135 * Math.exp(-t * 18);
      const boom = Math.sin(2 * Math.PI * freq * t) * Math.exp(-t * 7.2);
      const roar = noise * Math.exp(-t * 14) * 0.65;
      const s = softClip((boom + roar) * 0.82);
      L[i] = s;
      R[i] = softClip(s * 0.94 - roar * 0.12);
    }
    return [L, R];
  },
  railgun: () => {
    const [L, R] = makeStereo(0.34);
    for (let i = 0; i < L.length; i++) {
      const t = i / RATE;
      const sweep = 2100 * Math.exp(-t * 9) + 240;
      const zap = Math.sin(2 * Math.PI * sweep * t + Math.sin(2 * Math.PI * 140 * t) * 2.5);
      const sub = Math.sin(2 * Math.PI * 95 * t) * Math.exp(-t * 14);
      const env = Math.min(1, t * 500) * Math.exp(-t * 12);
      L[i] = softClip((zap * 0.55 + sub * 0.5) * env * 0.65);
      R[i] = softClip((zap * 0.5 + sub * 0.55) * env * 0.65);
    }
    return [L, R];
  },
  // Iconic Wii Tanks / arcade metallic ricochet ping!
  ricochet: () => {
    const [L, R] = makeStereo(0.28);
    for (let i = 0; i < L.length; i++) {
      const t = i / RATE;
      const bend = 1 + 0.28 * Math.exp(-t * 24);
      const p1 = Math.sin(2 * Math.PI * 1680 * bend * t);
      const p2 = Math.sin(2 * Math.PI * 2640 * bend * t) * 0.55;
      const p3 = Math.sin(2 * Math.PI * 3920 * t) * 0.25 * Math.exp(-t * 35);
      const env = Math.min(1, t * 800) * Math.exp(-t * 15);
      L[i] = (p1 + p2 + p3) * env * 0.34;
      R[i] = (p1 * 0.9 + p2 * 1.1 + p3) * env * 0.34;
    }
    return [L, R];
  },
  brickBreak: () => {
    const [L, R] = makeStereo(0.26);
    let nSeed = 4242;
    for (let i = 0; i < L.length; i++) {
      const t = i / RATE;
      nSeed = (Math.imul(nSeed, 1664525) + 1013904223) >>> 0;
      const noise = (nSeed / 2147483648 - 1);
      const grain = Math.sin(2 * Math.PI * (240 - t * 380) * t) * 0.45;
      const pebbles = Math.sin(t * 290) > 0.2 ? 1 : 0.45;
      const env = Math.exp(-t * 16) * pebbles;
      L[i] = softClip((noise * 0.65 + grain) * env * 0.48);
      R[i] = softClip((noise * 0.6 - grain * 0.8) * env * 0.48);
    }
    return [L, R];
  },
  explode: () => {
    const [L, R] = makeStereo(0.75);
    let nSeed = 7777;
    let lpL = 0;
    let lpR = 0;
    for (let i = 0; i < L.length; i++) {
      const t = i / RATE;
      nSeed = (Math.imul(nSeed, 1664525) + 1013904223) >>> 0;
      const n1 = nSeed / 2147483648 - 1;
      nSeed = (Math.imul(nSeed, 1664525) + 1013904223) >>> 0;
      const n2 = nSeed / 2147483648 - 1;
      lpL += (n1 - lpL) * 0.14;
      lpR += (n2 - lpR) * 0.14;
      const sub = Math.sin(2 * Math.PI * (42 + 65 * Math.exp(-t * 9)) * t) * Math.exp(-t * 5.2);
      const env = Math.min(1, t * 250) * Math.exp(-t * 4.8);
      L[i] = softClip((lpL * 1.4 + sub * 0.9) * env * 0.82);
      R[i] = softClip((lpR * 1.4 + sub * 0.9) * env * 0.82);
    }
    return [L, R];
  },
  powerup: () => {
    const [L, R] = makeStereo(0.48);
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, idx) => {
      const start = Math.round(idx * 0.08 * RATE);
      for (let k = 0; k < Math.round(0.22 * RATE) && start + k < L.length; k++) {
        const t = k / RATE;
        const env = Math.min(1, t * 300) * Math.exp(-t * 14);
        const v = (Math.sin(2 * Math.PI * freq * t) + 0.35 * Math.sin(2 * Math.PI * freq * 2 * t)) * env * 0.26;
        L[start + k] += v * (idx % 2 === 0 ? 1.05 : 0.85);
        R[start + k] += v * (idx % 2 === 1 ? 1.05 : 0.85);
      }
    });
    return [L, R];
  },
  ult: () => {
    const [L, R] = makeStereo(0.65);
    for (let i = 0; i < L.length; i++) {
      const t = i / RATE;
      const f = 140 + 780 * (t / 0.65) ** 1.4;
      const env = Math.min(1, t * 40) * Math.exp(-Math.max(0, t - 0.35) * 8);
      const s = (Math.sin(2 * Math.PI * f * t) + 0.4 * Math.sin(2 * Math.PI * f * 1.5 * t)) * env * 0.35;
      L[i] = softClip(s);
      R[i] = softClip(s * 0.95);
    }
    return [L, R];
  },
  victory: () => {
    const [L, R] = makeStereo(1.35);
    const fanfare = [
      [0.0, 392.0, 0.2],
      [0.16, 523.25, 0.2],
      [0.32, 659.25, 0.22],
      [0.5, 783.99, 0.75]
    ];
    for (const [atSec, freq, dur] of fanfare) {
      const start = Math.round(atSec * RATE);
      const count = Math.round(dur * RATE);
      for (let k = 0; k < count && start + k < L.length; k++) {
        const t = k / RATE;
        const env = Math.min(1, t * 180) * Math.exp(-t * 3.2);
        const brass = (Math.sin(2 * Math.PI * freq * t) + 0.5 * Math.sin(2 * Math.PI * freq * 2 * t) + 0.25 * Math.sin(2 * Math.PI * freq * 3 * t)) * env * 0.26;
        L[start + k] += brass;
        R[start + k] += brass * 0.96;
      }
    }
    return [L, R];
  }
};

/** Synthesize a punchy 6.4-second seamless stereo industrial-brass battle loop (150 BPM, 16 beats). */
function synthesizeMusicLoop(isBoss = false) {
  const bpm = isBoss ? 156 : 144;
  const stepSec = 60 / bpm / 2; // eighth-note grid
  const totalSteps = 32;
  const duration = totalSteps * stepSec;
  const [L, R] = makeStereo(duration);

  const bassPattern = isBoss
    ? [73.42, 73.42, 87.31, 73.42, 110.0, 103.83, 87.31, 65.41]
    : [82.41, 82.41, 98.0, 110.0, 123.47, 110.0, 98.0, 73.42];
  const leadPattern = isBoss
    ? [293.66, 0, 349.23, 329.63, 440.0, 0, 415.3, 349.23]
    : [329.63, 0, 392.0, 440.0, 493.88, 440.0, 392.0, 329.63];

  let nSeed = isBoss ? 5150 : 2049;
  for (let step = 0; step < totalSteps; step++) {
    const start = Math.round(step * stepSec * RATE);
    const len = Math.min(L.length - start, Math.round(stepSec * RATE));
    const bassFreq = bassPattern[step % bassPattern.length];
    const leadFreq = step >= 16 ? leadPattern[step % leadPattern.length] : 0;
    const isKick = step % 2 === 0;
    const isSnare = step % 4 === 2;

    for (let k = 0; k < len; k++) {
      const t = k / RATE;
      nSeed = (Math.imul(nSeed, 1664525) + 1013904223) >>> 0;
      const noise = nSeed / 2147483648 - 1;

      // Industrial saw-ish FM bass
      const bassEnv = Math.min(1, t * 240) * Math.exp(-t * 9.5);
      const bass = Math.sin(2 * Math.PI * bassFreq * t + 0.9 * Math.sin(2 * Math.PI * bassFreq * 2 * t)) * bassEnv * 0.22;

      // Kick & Snare percussion
      const kick = isKick ? Math.sin(2 * Math.PI * (52 + 120 * Math.exp(-t * 34)) * t) * Math.exp(-t * 16) * 0.26 : 0;
      const snare = isSnare ? noise * Math.exp(-t * 24) * 0.14 : 0;
      const hat = noise * Math.exp(-t * 68) * 0.04;

      // Tactical brass lead on B-section
      let leadL = 0;
      let leadR = 0;
      if (leadFreq > 0) {
        const lEnv = Math.min(1, t * 140) * Math.exp(-t * 6.5);
        const brass = (Math.sin(2 * Math.PI * leadFreq * t) + 0.45 * Math.sin(2 * Math.PI * leadFreq * 2 * t)) * lEnv * 0.11;
        leadL = brass * 1.08;
        leadR = brass * 0.88;
      }

      L[start + k] += softClip(bass + kick + snare + hat + leadL);
      R[start + k] += softClip(bass * 0.98 + kick + snare * 0.92 + hat * 1.1 + leadR);
    }
  }
  return [L, R];
}

export async function createSound(scope, { on = true, musicOn = true } = {}) {
  const audio = scope.use(
      createBrowserAudio({
        buses: [
          { name: 'effects', volume: 0.82 },
          { name: 'music', volume: 0.42 }
        ],
        limiter: true
      })
    ),
    mixer = audio.mixer,
    sounds = {};

  await Promise.all(
    Object.entries(SOUNDS).map(async ([name, make]) => {
      sounds[name] = scope.use(await mixer.decode(encodeWav(make(), RATE)));
    })
  );
  const battleTrack = scope.use(await mixer.decode(encodeWav(synthesizeMusicLoop(false), RATE)));
  const bossTrack = scope.use(await mixer.decode(encodeWav(synthesizeMusicLoop(true), RATE)));

  mixer.bus('effects').setMuted(!on);
  mixer.bus('music').setMuted(!on || !musicOn);

  let sfxEnabled = Boolean(on);
  let bgmEnabled = Boolean(musicOn);
  let currentTrack = '';
  let activeMusicHandle = null;

  function syncMutes() {
    mixer.bus('effects').setMuted(!sfxEnabled);
    mixer.bus('music').setMuted(!sfxEnabled || !bgmEnabled);
  }

  return {
    play(name, { volume = 1, rate = 1 } = {}) {
      if (sounds[name]) {
        mixer.play(sounds[name], { bus: 'effects', volume, rate, maxInstances: 6 });
      }
    },
    startMusic(kind = 'battle') {
      if (currentTrack === kind && activeMusicHandle) return;
      activeMusicHandle?.stop?.();
      currentTrack = kind;
      const clip = kind === 'boss' ? bossTrack : battleTrack;
      activeMusicHandle = mixer.play(clip, { bus: 'music', loop: true, volume: 0.85, maxInstances: 1 });
    },
    stopMusic() {
      activeMusicHandle?.stop?.();
      activeMusicHandle = null;
      currentTrack = '';
    },
    setOn(value) {
      sfxEnabled = Boolean(value);
      syncMutes();
    },
    setMusicOn(value) {
      bgmEnabled = Boolean(value);
      syncMutes();
    }
  };
}
