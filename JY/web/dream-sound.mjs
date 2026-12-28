import { createBattleMusic } from './battle-music.mjs';

// A short, original pentatonic answer. The higher partials of each plucked
// string settle earlier than its fundamental. No samples or continuous loop.
const phrase = [
  // onset, Hz, amplitude, decay in seconds
  [0, 146.83, 0.094, 1.38], [0.22, 220, 0.077, 1.12],
  [0.62, 329.63, 0.064, 0.92], [0.83, 293.66, 0.088, 1.58],
];
const partials = [[1, 1, 1], [2.002, 0.39, 0.54], [3.006, 0.22, 0.38], [5.014, 0.085, 0.23]];

export function playTitlePhrase(context, destination = context.destination) {
  const origin = context.currentTime + 0.02;
  const output = context.createGain();
  output.connect(destination);
  const strings = new Set();
  for (const [offset, frequency, amplitude, duration] of phrase) {
    for (const [ratio, level, length] of partials) {
      const start = origin + offset, end = start + duration * length;
      const tone = context.createOscillator(), envelope = context.createGain();
      tone.frequency.setValueAtTime(frequency * ratio * 1.007, start);
      tone.frequency.exponentialRampToValueAtTime(frequency * ratio, start + 0.085);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(amplitude * level, start + 0.005);
      envelope.gain.exponentialRampToValueAtTime(0.00001, end);
      tone.connect(envelope).connect(output);
      strings.add(tone);
      tone.onended = () => {
        tone.disconnect();
        envelope.disconnect();
        strings.delete(tone);
        if (!strings.size) output.disconnect();
      };
      tone.start(start);
      tone.stop(end);
    }
  }
  return () => {
    output.gain.setTargetAtTime(0, context.currentTime, 0.005);
    for (const tone of strings) tone.stop(context.currentTime + 0.035);
  };
}

// The title, Egret WAV mixer and MIDI worklet borrow one page-owned output.
// A map may release its voices without closing the next map's audio context.
export function createDreamSound({ enabled, title, acoustics, page = document, createContext = () => new AudioContext() }) {
  const lifetime = new AbortController();
  const { signal } = lifetime;
  let output, cancelPhrase, foreground;
  let titlePending = title;

  function context() {
    if (!signal.aborted && enabled()) return output ??= createContext();
  }

  async function unlock() {
    // A story command can change songs while the tab is suspended. Resume
    // the latest selection on return instead of losing the song entirely.
    if (page.hidden && !signal.aborted && enabled()) {
      foreground ??= Promise.withResolvers();
      await foreground.promise;
    }
    const audio = context();
    if (!audio) return;
    if (audio.state !== 'running') await audio.resume();
    if (!signal.aborted && !page.hidden && enabled()) return audio;
  }

  const music = createBattleMusic({ unlock });

  function gesture(event) {
    if (!event.isTrusted || event.repeat || event.metaKey || event.ctrlKey || event.altKey || page.hidden) return;
    if (!enabled()) {
      cancelPhrase?.();
      return;
    }
    if (!titlePending && output?.state === 'running') return;
    const at = performance.now();
    void unlock().then(audio => {
      if (!audio || !titlePending || performance.now() - at > 400) return;
      titlePending = false;
      if (acoustics) acoustics.enter('title');
      else cancelPhrase = playTitlePhrase(audio);
    }).catch(() => {});
  }

  function visibility() {
    if (!page.hidden) {
      foreground?.resolve();
      foreground = undefined;
    }
    if (!output || output.state === 'closed') return;
    if (page.hidden || !enabled()) {
      cancelPhrase?.();
      void output.suspend().catch(() => {});
    } else {
      // Resume even when a preceding suspend() has not settled yet.
      void output.resume().catch(() => {});
    }
  }

  function dispose() {
    if (signal.aborted) return;
    lifetime.abort();
    foreground?.resolve();
    acoustics?.dispose();
    music.close();
    if (output && output.state !== 'closed') void output.close().catch(() => {});
  }

  for (const type of ['keydown', 'pointerup']) page.addEventListener(type, gesture, { signal, capture: true });
  page.addEventListener('visibilitychange', visibility, { signal });
  page.defaultView?.addEventListener('pageshow', visibility, { signal });
  page.defaultView?.addEventListener('pagehide', event => { if (!event.persisted) dispose(); }, { signal });

  return {
    context, music, acoustics, dispose,
    finishTitle() {
      acoustics?.enter(undefined);
      titlePending = false;
      if (!enabled()) visibility();
    },
  };
}
