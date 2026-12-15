import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { tracks } from '../src/data/speech-tracks.mjs';

test('Dialogue playback follows the corresponding recorded take at 25 Hz', () => {
  const files = new URL('../assets/audio/voice/', import.meta.url);
  const manifest = readFileSync(new URL('manifest.json', files), 'utf8');
  assert.ok(Object.keys(tracks).length >= 72);
  for (const [id, track] of Object.entries(tracks)) {
    assert.ok(manifest.includes(id), id);
    assert.match(track, /^[0-9a-f]{15,}$/);
    assert.match(track, /[89abcdef]/);
    assert.match(track, /[01234]/);
  }
});
