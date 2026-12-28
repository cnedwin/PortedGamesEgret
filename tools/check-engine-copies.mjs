// A gallery can normally contain different engine revisions. Pass --commit for a coordinated release.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { GAMES } from '../showcase/games.js';

const root = fileURLToPath(new URL('../', import.meta.url));
const read = file => readFile(file, 'utf8');

// A correct import map alone cannot detect a runtime inlined by a game bundler.
// Check the actual published JS, including split chunks. Keep diagnostic text
// in error handlers legal unless the implementation was included too.
async function checkBundles(dir) {
  const scripts = [];
  for (const output of ['bundle', 'build']) {
    const bundle = join(dir, output);
    const paths = await readdir(bundle, { recursive: true }).catch(error => {
      if (error.code === 'ENOENT') return [];
      throw error;
    });
    for (const name of paths) if (/\.m?js$/.test(name)) scripts.push(join(bundle, name));
  }
  if (dir.endsWith(sep + 'FiveRegiments')) scripts.push(join(dir, 'assets/five-regiments.mjs'));
  for (const script of scripts) {
    const contents = await read(script);
    assert(!(contents.includes('ENGINE_START_FAILED') && contents.includes('cleanupErrors')) &&
      !(contents.includes('WEBGPU_START_FAILED') && contents.includes('borrowedPolicy')),
      'Bundled Egret runtime in ' + script + '. Keep Egret external and rebuild.');
  }
}

export async function checkCopy(dir, expected) {
  const [source, raw, html] = await Promise.all([
    read(join(dir, 'vendor/SOURCE.md')), read(join(dir, 'vendor/importmap.json')), read(join(dir, 'index.html')),
  ]);
  const revision = /commit `([a-f0-9]{40})`/.exec(source)?.[1];
  assert(revision && (!expected || revision === expected), 'Unexpected engine revision ' + revision);
  const { imports } = JSON.parse(raw);
  assert(imports['@egret/engine'], 'Missing @egret/engine in vendor import map');
  const inline = /<script\b[^>]*\btype=["']importmap["'][^>]*>([\s\S]*?)<\/script>/i.exec(html);
  if (inline) {
    assert.deepEqual(JSON.parse(inline[1]).imports, imports, 'Page import map differs from vendor');
  } else {
    // The classic loader resolves paths relative to itself, one level below the page.
    assert.match(html, /<script\b[^>]*\bsrc=["'](?:\.\/)?vendor\/importmap\.js["']/i, 'No import map loader');
    const loader = await read(join(dir, 'vendor/importmap.js'));
    const literal = /const imports = (\{[\s\S]*?\});/.exec(loader)?.[1];
    assert(literal, 'Missing import map in loader');
    const relative = Object.fromEntries(Object.entries(imports).map(([key, value]) => [key, value.replace(/^\.\/vendor\//, './')]));
    assert.deepEqual(JSON.parse(literal), relative, 'Loader import map differs from vendor');
  }
  // Follow the same static and literal dynamic imports as Egret's tools/vendor-game.mjs.
  const dependencies = /^\s*(?:import|export)\s+(?:[^'";]*?\bfrom\s+)?['"]([^'"\r\n]+)['"]|\bimport\(\s*['"]([^'"\r\n]+)['"]\s*\)/gm;
  const pending = new Set();
  const vendor = resolve(dir, 'vendor') + sep;
  for (const file of Object.values(imports)) {
    assert(file.startsWith('./vendor/') && !file.split('/').includes('..'), 'Invalid vendor target ' + file);
    pending.add(resolve(dir, file));
  }
  // A Set visits newly added paths exactly once, including cycles.
  for (const file of pending) {
    assert(file.startsWith(vendor) && file.endsWith('.js'), 'Invalid vendor target ' + file);
    for (const [, direct, dynamic] of (await read(file)).matchAll(dependencies)) {
      const name = direct ?? dynamic;
      if (name.startsWith('.')) pending.add(resolve(dirname(file), name));
      else assert(Object.hasOwn(imports, name), file + ' has an unmapped import: ' + name);
    }
  }
  const manifest = await read(join(dir, 'bundle/manifest.json')).catch(error => {
    if (error.code !== 'ENOENT') throw error;
  });
  if (manifest !== undefined) assert.equal(JSON.parse(manifest).engine, revision, 'Stale bundle engine');
  await checkBundles(dir);
  return revision;
}

// Reuse the games' own source and output checks. Their build formats and hash rules differ.
const launchTests = [
  'tools/field-bundle.test.mjs',
  'tools/blitz-bundle.test.mjs', 'SkyboundPress/test/bundle.test.mjs',
  'CanalWatch/test/bundle.test.mjs', 'FivePhases/test/launch.test.mjs',
  'FPS/test/bundle.test.mjs', 'FiveRegiments/test/bundle.test.mjs', 'LanternShadows/test/assets.test.mjs',
  'NezhaSea/test/bundle.test.mjs', 'NineProvinces/test/launch-manifest.test.mjs', 'StarBanner/test/bundle.test.mjs',
  'Shanhai/test/bundle.test.mjs', 'TeaHorseRoad/test/bundle.test.mjs', 'Wulin/test/bundle.test.mjs',
];
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const { values: { commit } } = parseArgs({ options: { commit: { type: 'string' } } });
  if (commit !== undefined) assert.match(commit, /^[a-f0-9]{40}$/, 'Use a full engine commit SHA');
  const revisions = new Set();
  for (const { folder } of GAMES) {
    try {
      revisions.add(await checkCopy(join(root, folder), commit));
    } catch (error) {
      throw new Error(folder + ': ' + error.message, { cause: error });
    }
  }
  execFileSync(process.execPath, ['--experimental-vm-modules', 'JY/tools/generate-startup-preloads.mjs', '--check'], { cwd: root, stdio: 'inherit' });
  execFileSync(process.execPath, ['--test', ...launchTests], { cwd: root, stdio: 'inherit' });
  console.log(GAMES.length + ' games checked. Engine revisions: ' + [...revisions].join(', '));
}
