import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { NOTES } from '../src/data/close-notes.mjs';
import { tracks } from '../src/data/speech-tracks.mjs';
import { HEROINE_IDS } from '../src/data/cast.mjs';

const audio = file => readFileSync(new URL('../assets/audio/' + file, import.meta.url));
const hash = data => createHash('sha256').update(data).digest('hex');

test('the 28 recorded notes match their speaker, script, MP3 and playback envelope', () => {
  const { cues } = JSON.parse(audio('voice/manifest.json'));
  const set = cues.filter(c => c.id.startsWith('heart-'));
  assert.equal(set.length, 28);
  for (const speaker of HEROINE_IDS) {
    for (const part of ['post', 'secret', 'call', 'future']) {
      const id = 'heart-' + speaker + '-' + part;
      const cue = set.find(c => c.id === id);
      assert.equal(cue.speaker, speaker);
      assert.equal(cue.text, NOTES[speaker][part][0]);
      assert.equal(cue.file, id + '.mp3');
      assert.equal(hash(audio('voice/' + cue.file)), cue.sha256, id);
      assert.ok(cue.seconds > 1 && cue.seconds < 10, id);
      assert.ok(Math.abs(tracks[id].length - cue.seconds * 25) <= 1, id);
    }
  }
});

test('each heroine has her own 24-bar stereo loop and a verified return to its first bar', () => {
  const rows = JSON.parse(audio('music/heart-manifest.json'));
  assert.deepEqual(rows.map(row => row.id).sort(), HEROINE_IDS.map(id => 'heart-' + id).sort());
  assert.equal(new Set(rows.map(row => row.sha256)).size, 7);
  for (const row of rows) {
    const bytes = audio('music/' + row.id + '.mp3');
    assert.equal(bytes.length, row.bytes);
    assert.equal(hash(bytes), row.sha256);
    assert.equal(row.bars, 24);
    assert.ok(Math.abs(row.bars * row.meter * 60 / row.bpm - row.seconds) <= 1 / 44100);
    assert.ok(row.decodedPeak < .8 && row.decodedSeamJump < .035);
    assert.ok(row.rmsDbFS > -26 && row.rmsDbFS < -22);
  }
});
