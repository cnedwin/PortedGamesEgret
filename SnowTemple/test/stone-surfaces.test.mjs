import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFile } from 'node:fs/promises';
import '../vendor/node-register.mjs';
import { createSnowWebAssets } from '../src/web-assets.mjs';
import { PROP_ATLAS, PROP_SURFACE } from '../src/view/prop-surface.mjs';

const { loadModels } = await import('../src/view/models.mjs');
const assets = createSnowWebAssets({ fetch: async url => new Response(await readFile(url)) });

test('snow caps and granite stay in separate cells on every triangle of the stone props', async () => {
  const { columns, rows } = PROP_ATLAS;
  for (const level of ['low', 'mid', 'high']) {
    const models = await loadModels(assets, level);
    for (const name of ['rock', 'stele']) {
      const geometry = models[name], uv = geometry.getAttribute('uv').data;
      const cell = i => Math.floor(uv[i * 2] * columns) + Math.floor(uv[i * 2 + 1] * rows) * columns;
      const triangles = geometry.index.data, used = new Set();
      for (let j = 0; j < triangles.length; j += 3) {
        const tile = cell(triangles[j]);
        assert.equal(cell(triangles[j + 1]), tile);
        assert.equal(cell(triangles[j + 2]), tile);
        used.add(tile);
      }
      assert.deepEqual(used, new Set([PROP_SURFACE.stone, PROP_SURFACE.snow]), level + ' ' + name);
    }
  }
});

test('the equipment decoder extracted by the native SDK includes surface selection', async () => {
  const source = await readFile(new URL('../src/view/models.mjs', import.meta.url), 'utf8');
  // These are the two boundaries used by runtime-sdk/examples/snowtemple/prepare.mjs.
  const start = source.indexOf('    const n = info.count;');
  const end = source.indexOf('    models[name] = geometry;');
  assert.ok(start >= 0 && end > start);
  const decoder = source.slice(start, end);
  assert.match(decoder, /const textured = hasPropSurface\(name\);[\s\S]*uvs = textured \? null/);
  assert.match(decoder, /createGeometry3D\(textured \? propSurfaceGeometry/);
});
