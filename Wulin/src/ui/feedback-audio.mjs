const KEY = 'wulin-feedback-audio';
const DEFAULT_VOLUME = 0.55;

// Frequency ratio, level and decay of each partial. The uneven spacing in
// the wood and bell makes their attacks distinct from the plucked string.
const WOOD = [[1, 1, 1], [1.61, .33, .58], [2.74, .21, .32]];
const STRING = [[1, 1, 1], [2, .27, .64], [3.01, .17, .37], [4.03, .07, .25]];
const BRONZE = [[1, 1, 1], [2.02, .28, .74], [2.76, .16, .52], [4.08, .06, .33]];

// Notes are [timbre, Hz, delay, decay, level]. A brushed attack is
// [center Hz, Q, delay, decay, level]. All times are in seconds.
const CUES = Object.freeze({
  nav:     { priority: 0, gap: .09, notes: [[WOOD, 289, 0, .071, .096]], brush: [980, .8, 0, .038, .072] },
  pick:    { priority: 0, gap: .09, notes: [[STRING, 466, .011, .136, .086]], brush: [2050, .63, 0, .071, .115] },
  confirm: { priority: 1, gap: .20, notes: [[WOOD, 245, 0, .081, .09], [STRING, 349, .029, .172, .110], [BRONZE, 523, .074, .33, .118]], brush: [1120, 1.1, 0, .041, .055] },
  reject:  { priority: 1, gap: .20, notes: [[WOOD, 231, 0, .093, .112], [WOOD, 155, .074, .159, .106]], brush: [660, 1, .065, .057, .072] },
  notice:  { priority: 1, gap: .26, notes: [[BRONZE, 440, 0, .31, .109], [BRONZE, 659, .083, .41, .086]] },
  lesson:  { priority: 2, gap: .32, notes: [[WOOD, 196, 0, .10, .10], [STRING, 294, .061, .26, .122], [STRING, 440, .163, .49, .115]], brush: [1750, .67, 0, .083, .08] },
  mastery: { priority: 3, gap: .50, notes: [[STRING, 294, 0, .36, .118], [STRING, 392, .084, .28, .103], [BRONZE, 494, .167, .43, .097], [BRONZE, 587, .31, .69, .129]] },
  victory: { priority: 2, gap: .52, notes: [[WOOD, 147, 0, .133, .118], [STRING, 294, .029, .24, .107], [STRING, 392, .132, .27, .105], [BRONZE, 587, .232, .56, .135]], brush: [1300, .77, .207, .091, .067] },
  defeat:  { priority: 2, gap: .52, notes: [[STRING, 349, 0, .202, .091], [WOOD, 220, .125, .215, .107], [BRONZE, 147, .229, .49, .111]] },
});

const limitVolume = value => Math.max(0, Math.min(1, value));

function connectStrike(context, master, source, start, duration, level, attack) {
  const envelope = context.createGain();
  envelope.gain.setValueAtTime(.0001, start);
  envelope.gain.exponentialRampToValueAtTime(level, start + attack);
  envelope.gain.exponentialRampToValueAtTime(.0001, start + duration);
  envelope.connect(master);
  source.connect(envelope);
  return envelope;
}

function createBrush(context) {
  const buffer = context.createBuffer(1, Math.ceil(context.sampleRate * .12), context.sampleRate);
  const samples = buffer.getChannelData(0);
  let random = 1163;
  for (let i = 0; i < samples.length; i++) {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    samples[i] = random / 2147483648 - 1;
  }
  return buffer;
}

export function createFeedbackAudio(storage, clips) {
  let on = true;
  let volume = DEFAULT_VOLUME;
  try {
    const saved = JSON.parse(storage?.getItem(KEY) ?? 'null');
    if (typeof saved?.on === 'boolean') on = saved.on;
    if (Number.isFinite(saved?.volume)) volume = limitVolume(saved.volume);
  } catch {
    // Unavailable storage leaves the default sound setting in effect.
  }

  let master, brushBuffer, hidden = globalThis.document?.hidden ?? false;
  const active = new Set();
  let last = { at: -Infinity, priority: -1, gap: 0 };

  function applyVolume() {
    if (!master) return;
    master.setVolume(on ? volume : 0, { timeConstant: .009 });
  }

  return {
    get on() { return on; },
    get volume() { return volume; },
    set(change) {
      if (typeof change.on === 'boolean') on = change.on;
      if (Number.isFinite(change.volume)) volume = limitVolume(change.volume);
      applyVolume();
      try {
        storage?.setItem(KEY, JSON.stringify({ on, volume }));
      } catch {
        // Preferences can still be changed for this session.
      }
    },
    setHidden(value) {
      hidden = value;
      if (!hidden || !clips.context) return;
      for (const source of active) try { source.stop(clips.context.currentTime); } catch {}
      last = { at: -Infinity, priority: -1, gap: 0 };
    },
    play(cue, { preview = false, pattern } = {}) {
      // The displayed order and the audible order come from the same puzzle.
      // A silent player can still read the sequence before the first move.
      const echo=cue==='echo'&&Array.isArray(pattern)&&[1,3].includes(pattern.length)&&pattern.every(k=>k===0||k===1);
      const sound = echo ? {priority:2,gap:.15,
        notes:pattern.map((k,i)=>[k?WOOD:BRONZE,k?293.66:587.33,i*.36,k ? .23 : .49,.105])}
        : Object.hasOwn(CUES, cue) && CUES[cue];
      const context = clips.context;
      if (!on || !volume || !sound || hidden || !clips.ready || !context) return false;
      master ??= clips.createInput('effects', { volume });
      const now = context.currentTime;
      // A result can follow a selection immediately, but repeated actions and notices stay quiet.
      if (!preview && now - last.at < last.gap && sound.priority <= last.priority) return false;
      last = { at: now, priority: sound.priority, gap: sound.gap };

      for (const [timbre, frequency, delay, decay, level] of sound.notes) {
        const start = now + delay + .007;
        for (const [ratio, strength, life] of timbre) {
          const note = context.createOscillator();
          const duration = decay * life;
          note.frequency.setValueAtTime(frequency * ratio, start);
          const envelope = connectStrike(context, master.input, note, start, duration, level * strength, ratio === 1 ? .006 : .003);
          active.add(note);
          note.onended = () => { active.delete(note); note.disconnect(); envelope.disconnect(); };
          note.start(start);
          note.stop(start + duration + .004);
        }
      }
      if (sound.brush && context.createBufferSource && context.createBiquadFilter) {
        const [frequency, q, delay, duration, level] = sound.brush;
        const start = now + delay + .007;
        const source = context.createBufferSource();
        source.buffer = brushBuffer ??= createBrush(context);
        const filter = context.createBiquadFilter();
        filter.type = 'bandpass';
        filter.frequency.value = frequency;
        filter.Q.value = q;
        source.connect(filter);
        const envelope = connectStrike(context, master.input, filter, start, duration, level, .003);
        active.add(source);
        source.onended = () => { active.delete(source); source.disconnect(); filter.disconnect(); envelope.disconnect(); };
        source.start(start);
        source.stop(start + duration + .005);
      }
      return true;
    },
  };
}
