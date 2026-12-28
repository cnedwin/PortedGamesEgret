// Reproducible production entry. Run with esbuild 0.28.2, as for the other 3D cases.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdir, readdir, readFile, unlink, writeFile } from 'node:fs/promises';
import { resolve, basename } from 'node:path';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('../', import.meta.url)));
const esbuild = createRequire(import.meta.url)(process.env.ESBUILD_MODULE || 'esbuild');
if (esbuild.version !== '0.28.2') throw Error('Use esbuild 0.28.2');
const sha = data => createHash('sha256').update(data).digest('hex');
const text = async file => (await readFile(file, 'utf8')).replaceAll('\r\n', '\n');
const imports = JSON.parse(await text('vendor/importmap.json')).imports;
const options = {
  bundle: true, format: 'esm', target: 'es2022', platform: 'browser',
  charset: 'utf8', minify: true, legalComments: 'inline', write: false, metafile: true,
  outdir: 'bundle', entryNames: '[name]-[hash]', chunkNames: 'chunk-[hash]', outExtension: { '.js': '.mjs' },
  plugins: [{ name: 'local-egret', setup(build) {
    // Browser workers have no document import map. Their generated URL table points both
    // the raw page and the bundled page at one split graph built from the public entries.
    build.onResolve({ filter: /\/bundle\/workers\.mjs$/ }, () => ({ path: './workers.mjs', external: true }));
    build.onResolve({ filter: /^(@egret\/|#egret-|robust-predicates$)/ }, ({ path }) => {
      if (!Object.hasOwn(imports, path)) throw Error('Missing engine entry ' + path);
      return build.initialOptions.external && path.startsWith('@egret/')
        ? { path, external: true } : { path: resolve(imports[path]) };
    });
  } }]
};
const models = {};
for (const name of (await readdir('assets/models')).filter(x => x.endsWith('.glb')).sort())
  models[name] = sha(await readFile('assets/models/' + name));
const terrain = {};
for (const name of (await readdir('assets/terrain')).filter(x => /\.(webp|bin)$/.test(x)).sort())
  terrain[name] = sha(await readFile('assets/terrain/' + name));
// Keep the engine out of both the document chunks and the worker bodies.
// The separately hashed worker module can also run in a local static copy.
const world = await esbuild.build({ ...options, entryNames: '[name]', entryPoints: { 'worker-world3d': 'tools/worker-world3d.mjs' } });
const workerImports = [{ name: 'worker-world3d', setup(build) {
  build.onResolve({ filter: /^@egret\/engine\/world3d$/ }, () => ({ path: './worker-world3d.mjs', external: true }));
} }];
const workers = await esbuild.build({ ...options, plugins: workerImports, splitting: true, entryPoints: {
  terrain: 'src/world/tileWorker.mjs', clouds: 'src/world/skyWorker.mjs', music: 'src/audio/musicWorker.mjs'
} });
const result = await esbuild.build({ ...options, external: ['@egret/*'], splitting: true,
  entryPoints: { game: 'src/main.mjs' }, define: {
    TERRAIN_REV: JSON.stringify(sha(JSON.stringify(terrain)).slice(0,12)),
    ROAD_MODEL_REV: JSON.stringify(sha(JSON.stringify(models)).slice(0,12)) }
});
const names = {};
for (const file of workers.outputFiles) {
  const name = basename(file.path);
  if (/^(terrain|clouds|music)-/.test(name)) names[name.split('-')[0]] = name;
}
const table = Object.entries(names).map(([key,name]) =>
  `export const ${key}WorkerURL = new URL('./${name}', import.meta.url);\n`).join('');
const inputs = {}, outputs = {};
for (const key of [...new Set(['vendor/importmap.json','vendor/SOURCE.md', 'tools/bundle.mjs',
    ...Object.keys(world.metafile.inputs), ...Object.keys(workers.metafile.inputs), ...Object.keys(result.metafile.inputs)])].sort())
  inputs[key] = sha(await text(key));
await mkdir('bundle', { recursive: true });
await writeFile('bundle/workers.mjs', table);
outputs['workers.mjs'] = sha(table);
for (const { path, contents } of [...world.outputFiles, ...workers.outputFiles, ...result.outputFiles]) {
  outputs[basename(path)] = sha(contents);
  await writeFile(path, contents);
}
const entry = Object.keys(outputs).find(k => k.startsWith('game-'));
const engine = JSON.parse(await text('engine-files.json')).revision;
const html = (await text('index.html')).replace(/'\.\/bundle\/game-[A-Z0-9]+\.mjs'/g, "'./bundle/" + entry + "'");
if (!entry || !html.includes("'./bundle/" + entry + "'")) throw Error('Missing production entry in index.html');
await writeFile('index.html', html);
await writeFile('bundle/manifest.json', JSON.stringify({ engine, esbuild: esbuild.version, entry, workers: names, models, terrain, inputs, outputs }, null, 2)+'\n');
for (const key of await readdir('bundle'))
  if (/^(game|music|clouds|terrain|chunk)-[A-Z0-9]+\.mjs$/.test(key) && !outputs[key]) await unlink('bundle/' + key);
console.log(entry, Object.keys(inputs).length, 'inputs', Object.keys(outputs).length, 'files');
