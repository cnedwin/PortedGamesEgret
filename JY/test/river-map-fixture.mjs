import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire, registerHooks } from 'node:module';
import { decodeWorldLayers } from '../src/kys-formats.mjs';

// The resource archive and decoder ship with the game. Keep all extraction
// in the decoder's virtual filesystem. Only the five 480x480 layers are needed.
export async function originalMap() {
  const decoder = new URL('../browser/vendor/sevenzip-wasm/sevenzip-wasm.js', import.meta.url);
  const hook = registerHooks({
    load(url, context, next) {
      return next(url, url === decoder.href ? { ...context, format: 'commonjs' } : context);
    },
  });
  let sevenZip;
  try {
    sevenZip = createRequire(import.meta.url)('../browser/vendor/sevenzip-wasm/sevenzip-wasm.js');
  } finally {
    hook.deregister();
  }
  const zip = await sevenZip({ print() {} });
  const layers = ['earth', 'surface', 'building', 'buildx', 'buildy'];
  const path = name => 'game/resource/' + name + '.002';
  zip.FS.writeFile('/world.7z', await readFile(new URL('../data/jy-original.7z', import.meta.url)));
  assert.equal(zip.callMain(['x', '-bd', '-y', '/world.7z', ...layers.map(path)]), 0);
  return decodeWorldLayers(Object.fromEntries(layers.map(name => [name, zip.FS.readFile('/' + path(name))])));
}
