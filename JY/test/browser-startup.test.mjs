import assert from 'node:assert/strict';
import { access, readFile, readdir } from 'node:fs/promises';
import { test } from 'node:test';
import { basename } from 'node:path';
import { makeGameImports, musicPackages, shippedGameFile } from '../src/browser-imports.mjs';
import { startupModules } from '../src/browser-startup-modules.mjs';

async function checkShippedModules(paths) {
  assert.equal(new Set(paths).size, paths.length);
  await Promise.all(paths.map(async path => {
    assert.match(path, /^(?:play|vendor|third-party)\/[\w./-]+\.(?:mjs|js)$/);
    assert(!path.split('/').includes('..'));
    const file = path.startsWith('play/') ? shippedGameFile(path.slice('play/'.length)) : path;
    await access(new URL('../' + file, import.meta.url));
  }));
}

test('hosted startup preloads refer to shipped static modules at their real import URLs', async () => {
  assert.equal(startupModules[0], 'play/main.mjs');
  assert(startupModules.includes('play/idb-keyval.mjs'));
  // World3D is now dynamically owned by the scene; only its actual static closure belongs here.
  await checkShippedModules(startupModules);
});

test('the Home scene manifest hints only additional renderer modules', async () => {
  const { modulePreloads } = JSON.parse(await readFile(new URL('../web/jyx2/home3d/scene.json', import.meta.url), 'utf8'));
  const startup = new Set(startupModules);
  // Native title input already loads the pointer router. It must be present in
  // the combined startup closure, without a duplicate Home hint.
  assert(startup.has('vendor/runtime/dist/input/PointerRouter.js') || modulePreloads.includes('vendor/runtime/dist/input/PointerRouter.js'));
  assert(!modulePreloads.includes('play/jyx2/scene/native-home-view.mjs'));
  assert(modulePreloads.every(path => !startup.has(path)));
  await checkShippedModules(modulePreloads);
});

test('hosted and local launchers resolve the generated engine closure and music imports', async () => {
  const map = JSON.parse(await readFile(new URL('../vendor/importmap.json', import.meta.url), 'utf8'));
  const imports = makeGameImports(map, (folder, file) => `vendor/${folder}/${file}`, name => `music-lib/${name}/index.js`);
  assert(imports['@egret/engine/web/text']);
  assert(imports['@egret/engine/webgl2/world3d']);
  assert(imports['robust-predicates']);
  await access(new URL('../vendor/robust-predicates/esm/util.js', import.meta.url));
  assert.deepEqual(Object.keys(imports).sort(), [...Object.keys(map.imports), ...musicPackages].sort());
  for (const [specifier, file] of Object.entries(map.imports)) {
    assert.equal(imports[specifier], file.slice(2));
    await access(new URL('../' + imports[specifier], import.meta.url));
  }
});

test('the hosted engine identity hashes all three shipped renderer modules', async () => {
  const { createPackFetch } = await import('../browser/pack-api.mjs');
  const { createHash } = await import('node:crypto');
  const serve = await createPackFetch(
    { paths: [], read: async () => undefined },
    { config: {}, roles: [{}], scenes: [] },
    async url => new Response(await readFile(url))
  );
  const response = await serve('/api/engine');
  assert.equal(response.status, 200);
  const identity = await response.json();
  const source = await readFile(new URL('../vendor/SOURCE.md', import.meta.url), 'utf8');
  assert.equal(identity.revision, source.match(/[a-f0-9]{40}/)[0]);
  const root = new URL('../vendor/engine/dist/', import.meta.url);
  const modules = await readdir(root, { recursive: true });
  for (const [key, file] of Object.entries({
    webgl2HostSha256: 'WebGL2Host.js', world3dGltfSha256: 'Gltf3D.js', world3dRendererSha256: 'WebGL2Renderer3D.js',
  })) {
    const matches = modules.filter(path => basename(path) === file);
    assert.equal(matches.length, 1, file);
    const bytes = await readFile(new URL(matches[0], root));
    assert.equal(identity[key], createHash('sha256').update(bytes).digest('hex'));
  }
});
