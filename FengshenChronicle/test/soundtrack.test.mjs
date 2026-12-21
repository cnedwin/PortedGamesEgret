import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

const root = new URL('../assets/audio/', import.meta.url);
const { files, score } = JSON.parse(readFileSync(new URL('SOURCES.json',root), 'utf8'));

test('each cue and loop has a matching source record and intact audio payload', () => {
  const shipped = ['music','sfx'].flatMap(dir => readdirSync(new URL(dir+'/',root))
    .filter(name => /\.(wav|ogg)$/.test(name)).map(name => dir+'/'+name));
  assert.deepEqual(Object.keys(files).sort(), shipped.sort());
  for (const scene of ['city','trail','boss']) {
    assert.ok(score[scene]);
    assert.equal(files['music/'+scene+'.ogg'].loop,true);
  }
  for (const [name, meta] of Object.entries(files)) {
    const bytes = readFileSync(new URL(name,root));
    assert.equal(bytes.length,meta.bytes,name);
    assert.equal(bytes.toString('ascii',0,4),meta.loop ? 'OggS' : 'RIFF',name);
    assert.equal(createHash('sha256').update(bytes).digest('hex'),meta.sha256,name);
  }
});
