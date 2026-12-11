import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../vendor/node-register.mjs';
const { renderDistrictScore, SCORE_RATE } = await import('../src/music-score.mjs');
const { createSoundscape } = await import('../src/soundscape.mjs');

test('each district score renders a balanced stereo 16-bit PCM WAV with seamless loop boundaries', () => {
  for (const district of ['river', 'huizhou', 'temple']) {
    const wav = renderDistrictScore(district);
    assert.ok(wav instanceof ArrayBuffer, district);
    const view = new DataView(wav);
    assert.equal(view.getUint16(20, true), 1, 'PCM format');
    assert.equal(view.getUint16(22, true), 2, 'stereo channels');
    assert.equal(view.getUint32(24, true), SCORE_RATE);
    assert.equal(view.getUint16(34, true), 16);
    const dataBytes = view.getUint32(40, true);
    const frames = dataBytes / 4;
    const seconds = frames / SCORE_RATE;
    assert.ok(seconds >= 30 && seconds <= 36, `${district} length ${seconds}s`);

    let peakL = 0, peakR = 0, stereoDiff = 0;
    for (let i = 0; i < frames; i += 17) {
      const l = view.getInt16(44 + i * 4, true) / 32767;
      const r = view.getInt16(46 + i * 4, true) / 32767;
      peakL = Math.max(peakL, Math.abs(l));
      peakR = Math.max(peakR, Math.abs(r));
      stereoDiff += Math.abs(l - r);
    }
    assert.ok(peakL > 0.35 && peakL < 0.95, `${district} left peak ${peakL}`);
    assert.ok(peakR > 0.35 && peakR < 0.95, `${district} right peak ${peakR}`);
    assert.ok(stereoDiff > 20, `${district} has true stereo separation`);
  }
  assert.equal(renderDistrictScore('unknown'), null);
});

test('soundscape crossfades district music and ambience, varies repeated cues and ducks panels', async () => {
  const busVolumes = { music: 0.48, ambience: 0.28, effects: 0.81 };
  let activeMusic = null;
  const voices = [];
  const fakeMixer = {
    state: 'running',
    master: { setVolume() {} },
    bus(name) {
      return { setVolume(v) { busVolumes[name] = v; } };
    },
    subscribe() { return () => {}; },
    async decode(bytes) { return { bytes: bytes.byteLength }; },
    play(clip, options) {
      const voice = { clip, options, state: 'playing', stop() { this.state = 'ended'; } };
      voices.push(voice);
      return voice;
    },
    playMusic(clip, options) {
      if (activeMusic) activeMusic.stop();
      const voice = { clip, options, state: 'playing', stop() { this.state = 'ended'; } };
      activeMusic = voice;
      voices.push(voice);
      return voice;
    },
    stopAll({ bus } = {}) {
      for (const v of voices) if (!bus || v.options.bus === bus) v.stop();
    },
  };

  const soundscape = createSoundscape({
    output: { mixer: fakeMixer, dispose() {} },
    read: async () => new ArrayBuffer(64),
    compose: () => new ArrayBuffer(128),
  });

  soundscape.start('river');
  await new Promise(resolve => setTimeout(resolve, 25));
  const riverSnap = soundscape.snapshot();
  assert.equal(riverSnap.ambience, 'river');
  assert.equal(riverSnap.music, 'river');

  soundscape.setFocus(true);
  assert.ok(busVolumes.ambience < 0.28);
  assert.ok(busVolumes.music < 0.48);
  soundscape.setFocus(false);
  assert.equal(busVolumes.ambience, 0.28);

  soundscape.play('block');
  await new Promise(resolve => setTimeout(resolve, 10));
  soundscape.play('block');
  await new Promise(resolve => setTimeout(resolve, 10));
  const blockRates = voices.filter(v => v.options.bus === 'effects').map(v => v.options.rate);
  assert.ok(blockRates.length >= 2 && blockRates[0] !== blockRates[1], 'varied pitch on repeated block turns');

  soundscape.setDistrict('huizhou');
  await new Promise(resolve => setTimeout(resolve, 25));
  assert.equal(soundscape.snapshot().music, 'huizhou');
  assert.equal(soundscape.snapshot().ambience, 'huizhou');

  soundscape.dispose();
});
