async function readBinary(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`無法讀取 ${url}（${response.status}）`);
  return response.arrayBuffer();
}

const level = 0.45;
const release = 0.12;

async function prepareMidi(context, signal) {
  const processor = document.querySelector('meta[name=jy-music-processor]')?.content
    ?? '/music-lib/spessasynth_lib/spessasynth_processor.min.js';
  const [{ Sequencer, WorkletSynthesizer }, soundBank] = await Promise.all([
    import('spessasynth_lib'), readBinary('/audio/midi/mid.sf2'),
    context.audioWorklet.addModule(processor),
  ]);
  signal.throwIfAborted();
  const synth = new WorkletSynthesizer(context);
  const analyser = context.createAnalyser(), gain = context.createGain(), duck = context.createGain();
  analyser.fftSize = 256;
  gain.gain.value = 0;
  const destroy = () => {
    synth.destroy();
    gain.disconnect();
    duck.disconnect();
    analyser.disconnect();
  };
  signal.addEventListener('abort', destroy, { once: true });
  try {
    synth.connect(gain);
    gain.connect(duck).connect(analyser).connect(context.destination);
    await synth.soundBankManager.addSoundBank(soundBank, 'kys-mid');
    await synth.isReady;
    signal.throwIfAborted();
    return { context, synth, analyser, gain: gain.gain, duck: duck.gain,
      sequencer: new Sequencer(synth), samples: new Float32Array(analyser.fftSize) };
  } catch (error) {
    signal.removeEventListener('abort', destroy);
    if (!signal.aborted) destroy();
    throw error;
  }
}

// Keep the original song IDs, samples and loop points. A map/battle handoff
// waits for the old phrase to fade while loading the next score in parallel.
export function createBattleMusic({ unlock, prepare = prepareMidi, read = readBinary }) {
  const lifetime = new AbortController();
  let initializing, player, finishRelease, releasing;
  let generation = 0;
  let playing = false;

  function stop() {
    generation++;
    if (!playing) return;
    playing = false;
    const { context, gain, synth, sequencer } = player;
    const now = context.currentTime;
    gain.cancelScheduledValues(now);
    gain.setTargetAtTime(0, now, release / 6);
    releasing = new Promise(resolve => {
      const timer = setTimeout(() => finishRelease(), release * 1000);
      finishRelease = () => {
        clearTimeout(timer);
        finishRelease = undefined;
        sequencer.pause();
        synth.stopAll(true);
        resolve();
      };
    });
  }

  return {
    unlock,
    async play(track) {
      stop();
      if (lifetime.signal.aborted || !Number.isInteger(track) || track < 1) return;
      const token = generation;
      const context = await unlock();
      if (!context || token !== generation) return;
      initializing ??= prepare(context, lifetime.signal).catch(error => {
        initializing = undefined;
        throw error;
      });
      const [ready, binary] = await Promise.all([initializing, read(`/audio/midi/${track}.mid`), releasing]);
      if (token !== generation) return;
      player = ready;
      const { sequencer, gain, duck } = player;
      const now = context.currentTime;
      duck.cancelScheduledValues(now);
      duck.setValueAtTime(1, now);
      gain.cancelScheduledValues(now);
      gain.setValueAtTime(0, now);
      gain.setTargetAtTime(level, now, 0.105);
      sequencer.loadNewSongList([{ binary, fileName: `${track}.mid` }]);
      sequencer.loopCount = Infinity;
      sequencer.play();
      playing = true;
    },
    stop,
    // Dip the score briefly under real cues. Repeated hits reset the release
    // against a fixed target instead of multiplying the attenuation.
    accent(group) {
      if (!playing) return;
      const { context, duck } = player;
      const now = context.currentTime;
      duck.cancelScheduledValues(now);
      duck.setTargetAtTime(group === 'hit' ? 0.69 : 0.81, now, 0.016);
      duck.setTargetAtTime(1, now + 0.11, 0.17);
    },
    level() {
      if (!playing || player.sequencer.paused || !player.sequencer.midiData || player.context.state !== 'running') return 0;
      const { analyser, samples } = player;
      analyser.getFloatTimeDomainData(samples);
      let peak = 0;
      for (const sample of samples) peak = Math.max(peak, Math.abs(sample));
      return peak;
    },
    close() {
      if (lifetime.signal.aborted) return;
      stop();
      finishRelease?.();
      lifetime.abort();
      initializing = player = undefined;
    },
  };
}
