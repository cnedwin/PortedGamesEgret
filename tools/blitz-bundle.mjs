// Run with ESBUILD_MODULE pointing to esbuild 0.28.2. Checking needs only Node.
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const root = fileURLToPath(new URL('../', import.meta.url));
const version = '0.28.2';
const revision = (gameHash, audioHash) => digest(gameHash + audioHash).slice(0, 16);
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const output = 'bundle/game.mjs';
const worker = 'bundle/render-worker.mjs';
const manifest = 'bundle/manifest.json';
export const games = ['SkyforgeBlitz', 'IroncladBlitz'];

export function check(game) {
  const read = path => readFileSync(join(root, game, path));
  const receipt = JSON.parse(read(manifest));
  const hint = game + ' needs node tools/blitz-bundle.mjs';
  assert.equal(receipt.esbuild, version, hint);
  assert.equal(receipt.worker, digest(read(worker)), hint);
  assert.equal(receipt.bundle, digest(read(output)), hint);
  assert.ok(read('index.html').includes('./' + output + '?v=' + revision(receipt.bundle, receipt.worker)), hint);
  assert.ok(receipt.inputs['src/main.mjs'] && receipt.inputs['vendor/importmap.json'], hint);
  for (const [path, hash] of Object.entries(receipt.inputs)) {
    assert.match(path, /^(src|vendor)\/(?!.*\.\.)[\w./-]+$/);
    assert.equal(digest(read(path)), hash, path + ': ' + hint);
  }
}

async function build(game) {
  const esbuild = createRequire(import.meta.url)(process.env.ESBUILD_MODULE || 'esbuild');
  assert.equal(esbuild.version, version);
  const dir = join(root, game);
  const read = path => readFileSync(join(dir, path));
  const map = 'vendor/importmap.json';
  const { imports } = JSON.parse(read(map));
  const engine = read('vendor/SOURCE.md').toString().match(/commit .([0-9a-f]{40})/)[1];
  const result = await esbuild.build({
    absWorkingDir: dir, entryPoints: { game: 'src/main.mjs', 'render-worker': 'src/audio/render-worker.mjs' },
    outdir: 'bundle', outExtension: { '.js': '.mjs' },
    platform: 'browser', target: 'es2022', format: 'esm', bundle: true,
    charset: 'utf8', minify: true, legalComments: 'inline', metafile: true, write: false,
    plugins: [{
      name: 'local-engine',
      setup(builder) {
        builder.onResolve({ filter: /^(@egret\/|#|robust-predicates)/ }, ({ path }) => {
          assert.ok(Object.hasOwn(imports, path), path);
          return { path: resolve(dir, imports[path]) };
        });
      }
    }]
  });
  assert.equal(result.outputFiles.length, 2);
  const emitted = path => result.outputFiles.find(file => file.path === join(dir, path)).contents;
  const audio = emitted(worker);
  const bytes = emitted(output);
  const inputs = Object.fromEntries([...Object.keys(result.metafile.inputs), map].sort().map(path => [path, digest(read(path))]));
  const bundle = digest(bytes);
  const html = read('index.html').toString().replace(/\.\/bundle\/game\.mjs\?v=[\da-f]+/, './' + output + '?v=' + revision(bundle, digest(audio)));
  mkdirSync(join(dir, 'bundle'), { recursive: true });
  writeFileSync(join(dir, output), bytes);
  writeFileSync(join(dir, worker), audio);
  writeFileSync(join(dir, manifest), JSON.stringify({ engine, esbuild: version, bundle, worker: digest(audio), inputs }, null, 2) + '\n');
  writeFileSync(join(dir, 'index.html'), html);
  check(game);
  console.log(game, Object.keys(inputs).length, 'inputs,', bytes.length, 'bytes');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const requested = process.argv.slice(2);
  for (const game of requested) assert.ok(games.includes(game), 'Unknown game: ' + game);
  for (const game of requested.length ? requested : games) await build(game);
}
