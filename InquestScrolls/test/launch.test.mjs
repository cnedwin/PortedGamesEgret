import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFileSync(join(root, file));
const sha = bytes => createHash('sha256').update(bytes).digest('hex');

test('the release entry matches the engine, the game modules and the import map', () => {
  const manifest = JSON.parse(read('bundle/manifest.json'));
  assert.ok(read('vendor/SOURCE.md').toString().includes(manifest.engine));
  assert.match(read('index.html').toString(), /src="bundle\/main\.mjs"/);
  assert.equal(manifest.esbuild, '0.28.2');
  assert.ok(manifest.inputs['src/main.mjs'] && manifest.inputs['src/view/review.mjs']);
  assert.equal(sha(read('bundle/main.mjs')), manifest.entry);
  for (const [file, hash] of Object.entries(manifest.inputs)) {
    assert.match(file, /^(src\/|vendor\/|tools\/launch-bundle\/|index\.html$)/);
    assert.ok(!file.split('/').includes('..'));
    assert.equal(sha(read(file)), hash, 'Rebuild for ' + file);
  }
});
