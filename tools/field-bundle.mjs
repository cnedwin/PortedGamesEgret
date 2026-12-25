// Turn the deep World3D import graph into a short startup path. The original
// modules remain runnable with ?modules=1, with identical asset URL depth.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const titles = ['Rally', 'jelly-pandas', 'OneScroll', 'LubanBridge'];
const home = fileURLToPath(new URL('../', import.meta.url));
const digest = data => createHash('sha256').update(data).digest('hex');
const version = '0.28.2';
const manifest = 'bundle/manifest.json';
const mapping = 'vendor/importmap.json';
const index = 'index.html';

function paths(title) {
  assert(titles.includes(title));
  const dir = join(home, title);
  const read = name => readFileSync(join(dir, name));
  const engine = read('vendor/SOURCE.md').toString().match(/commit .([a-f0-9]{40})/)[1];
  return { dir, read, engine };
}

export function checkFieldBundle(title) {
  const { read, engine } = paths(title);
  const receipt = JSON.parse(read(manifest));
  const hint = 'Run node tools/field-bundle.mjs ' + title;
  assert.equal(receipt.engine, engine, hint);
  assert.equal(receipt.esbuild, version, hint);
  assert(receipt.inputs[mapping] && receipt.inputs['src/main.mjs'], hint);
  for (const [file, hash] of Object.entries(receipt.inputs)) {
    assert.match(file, /^(src|vendor)\/(?!.*\.\.)[\w./-]+$/);
    assert.equal(digest(read(file)), hash, file + ' · ' + hint);
  }
  const html = read(index).toString();
  for (const [file, hash] of Object.entries(receipt.outputs)) {
    assert.match(file, /^bundle\/[\w-]+\.mjs$/);
    assert.equal(digest(read(file)), hash, file + ' · ' + hint);
  }
  assert(receipt.outputs['bundle/start.mjs'], hint);
  assert(html.includes('./bundle/start.mjs?v=' + receipt.outputs['bundle/start.mjs'].slice(0,16)), hint);
  assert(html.includes('./src/main.mjs'), hint);
}

async function build(title) {
  const esbuild = createRequire(import.meta.url)(process.env.ESBUILD_MODULE || 'esbuild');
  assert.equal(esbuild.version, version);
  const { dir, read, engine } = paths(title);
  const { imports } = JSON.parse(read(mapping));
  const result = await esbuild.build({
    absWorkingDir: dir, entryPoints: { start: 'src/main.mjs' }, bundle: true,
    outdir: 'bundle', format: 'esm', target: 'es2022', platform: 'browser', charset: 'utf8',
    outExtension: { '.js': '.mjs' }, legalComments: 'inline', minify: true,
    write: false, metafile: true,
    plugins: [{ name: 'field-imports', setup(api) {
      api.onResolve({ filter: /^(?:@egret\/|#|robust-predicates)/ }, ({ path }) => {
        assert(Object.hasOwn(imports, path), path);
        return { path: resolve(dir, imports[path]) };
      });
    }}]
  });
  assert.equal(result.outputFiles.length, 1);
  const bytes = result.outputFiles[0].contents;
  const inputs = Object.fromEntries([mapping, ...Object.keys(result.metafile.inputs)].sort()
    .map(name => [name, digest(read(name))]));
  const outputs = { 'bundle/start.mjs': digest(bytes) };
  let html = read(index).toString().replace(/^\s*<link rel="modulepreload"[^>]+>\s*$/gm, '');
  const path = './bundle/start.mjs?v=' + digest(bytes).slice(0,16);
  if (html.includes('./bundle/start.mjs?v=')) {
    html = html.replace(/\.\/bundle\/start\.mjs\?v=[a-f0-9]+/g, path);
  } else {
    const load = "await import(new URLSearchParams(location.search).get('modules') === '1' ? './src/main.mjs' : '" + path + "');";
    html = html.replace(/<script type="module" src="(?:\.\/)?src\/main\.mjs"><\/script>/, '<script type="module">' + load + '</script>')
      .replace("await import('./src/main.mjs');", load);
  }
  assert(html.includes(path));
  mkdirSync(join(dir, 'bundle'), { recursive: true });
  writeFileSync(join(dir, 'bundle/start.mjs'), bytes);
  writeFileSync(join(dir, manifest), JSON.stringify({ engine, esbuild: version, inputs, outputs }, null, 2) + '\n');
  writeFileSync(join(dir, index), html);
  checkFieldBundle(title);
  console.log(title, Object.keys(inputs).length, 'inputs →', bytes.length, 'bytes');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const requested = process.argv.slice(2);
  for (const title of requested.length ? requested : titles) await build(title);
}
