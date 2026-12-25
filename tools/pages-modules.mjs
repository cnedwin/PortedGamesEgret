// Build a shared ESM graph only in the Pages export, after pages-engine.mjs
// has verified the snapshot and kept the existing module URLs working.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';
import { inspectSnapshot } from './pages-engine.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const revision = 'cb6e72e1a232a1fc286035f053b1d065e3c8ed68';
const fingerprint = 'ca1afefa8ef307c4bb4248bb3b7d1cfb75a0551b6e96d3d93003b548a1d7a455';
const games = [
  'FengshenChronicle', 'LoveElective', 'MechanismCity', 'NightWardens',
  'OperaDrums', 'PeachCreek', 'SandScroll', 'TaiwanMahjong',
];
const shared = 'shared/egret/' + revision + '/';
const bundled = 'shared/modules/' + revision + '/';
const read = path => readFileSync(path, 'utf8');
const logical = (root, path) => relative(root, path).split(sep).join('/');

function candidate(root, game) {
  const folder = join(root, game);
  const inventory = join(folder, 'engine-files.json');
  if (!existsSync(inventory) || JSON.parse(read(inventory)).revision !== revision) return;
  const file = join(folder, 'index.html');
  const html = read(file);
  const maps = [...html.matchAll(/<script\s+type=["']importmap["']\s*>([\s\S]*?)<\/script>/gi)];
  if (maps.length !== 1 || /<base\b/i.test(html)) return;
  const raw = maps[0][1];
  const local = JSON.parse(read(join(folder, 'vendor/importmap.json'))).imports;
  const imports = {};
  const aliases = {};
  for (const [name, target] of Object.entries(local)) {
    if (!target.startsWith('./vendor/')) return;
    const path = target.slice('./vendor/'.length);
    if (!/^[a-zA-Z0-9_./-]+\.js$/.test(path) || path.split('/').includes('..')) return;
    imports[name] = '../' + shared + path;
    aliases[name] = path;
  }
  // A future local package, alternate loader or unsupported map keeps the
  // existing deployment. Do not mix separate copies of the engine runtime.
  if (!imports['@egret/engine'] || !isDeepStrictEqual(JSON.parse(raw), { imports })) return;
  return { game, file, html, raw, imports, aliases };
}

export async function bundlePagesModules(directory) {
  const root = realpathSync(directory);
  const output = resolve(root, bundled);
  if (root === realpathSync(repository) || existsSync(join(root, '.git')) ||
      existsSync(join(root, 'pages-version.json')) || existsSync(output) ||
      !existsSync(join(root, 'showcase/games.js'))) throw new Error('Expected a disposable, unstamped Pages stage');
  if (readdirSync(root, { recursive: true, withFileTypes: true }).some(item => item.isSymbolicLink())) {
    throw new Error('Unexpected link in Pages stage');
  }
  const pages = games.map(game => candidate(root, game)).filter(Boolean);
  if (!pages.length) return { games: [], modules: 0, chunks: 0, bytes: 0 };
  const snapshot = inspectSnapshot(repository, revision);
  if (snapshot.fingerprint !== fingerprint || snapshot.unsupported.length) {
    throw new Error('Review the shared engine snapshot before bundling');
  }
  const base = join(root, shared);
  const aliases = new Map();
  for (const page of pages) {
    for (const [key, path] of Object.entries(page.aliases)) {
      if (!snapshot.files.has(path) || (aliases.has(key) && aliases.get(key) !== path)) {
        throw new Error('Conflicting Pages engine mapping: ' + key);
      }
      aliases.set(key, path);
    }
  }
  const keys = [...aliases.keys()].filter(k => k.startsWith('@egret/')).sort();
  const names = new Map(keys.map(k => [aliases.get(k), k]));
  const entryPoints = Object.fromEntries(keys.map((key, i) => ['entry-' + i, aliases.get(key)]));
  const esbuild = createRequire(new URL('./pages-esbuild/package.json', import.meta.url))('esbuild');
  if (esbuild.version !== '0.28.2') throw new Error('Unexpected Pages esbuild version');
  // A single build shares identities between public entries. Relative imports
  // stay inside the pinned graph. Lazy renderer and shader imports stay lazy.
  const build = await esbuild.build({
    absWorkingDir: base, entryPoints, outdir: output, write: false, metafile: true, logLevel: 'silent',
    bundle: true, format: 'esm', platform: 'browser', target: 'es2022', splitting: true,
    entryNames: '[name]-[hash]', chunkNames: 'chunk-[hash]', minify: true, keepNames: true,
    legalComments: 'inline',
    plugins: [{ name: 'reviewed-engine', setup(builder) {
      builder.onResolve({ filter: /^[^./]/ }, ({ path }) => {
        if (!aliases.has(path)) throw new Error('Unmapped package: ' + path);
        return { path: join(base, aliases.get(path)) };
      });
      builder.onLoad({ filter: /.*/ }, ({ path }) => {
        const file = logical(base, path);
        const bytes = snapshot.files.get(file);
        if (!file.endsWith('.js') || !bytes || !bytes.equals(readFileSync(path))) {
          throw new Error('Unreviewed module: ' + file);
        }
        return { contents: bytes, loader: 'js', resolveDir: dirname(path) };
      });
    }}],
  });
  if (build.warnings.length) throw new Error('Review engine bundle warning: ' + build.warnings[0].text);
  const urls = new Map();
  for (const [path, info] of Object.entries(build.metafile.outputs)) {
    if (info.imports.some(i => i.external)) throw new Error('External dependency in ' + path);
    const name = names.get(info.entryPoint);
    if (name) urls.set(name, '../' + logical(root, resolve(base, path)));
  }
  if (keys.some(k => !urls.has(k))) throw new Error('Missing Pages engine entry');
  mkdirSync(output, { recursive: true });
  let bytes = 0;
  for (const asset of build.outputFiles) {
    if (dirname(asset.path) !== output) throw new Error('Invalid chunk path');
    writeFileSync(asset.path, asset.contents, { flag: 'wx' });
    bytes += asset.contents.length;
  }
  for (const { file, html, imports, raw } of pages) {
    for (const key of Object.keys(imports)) if (urls.has(key)) imports[key] = urls.get(key);
    writeFileSync(file, html.replace(raw, () => JSON.stringify({ imports })));
  }
  return { games: pages.map(p => p.game), modules: Object.keys(build.metafile.inputs).length,
    chunks: build.outputFiles.length, bytes };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error('Expected a Pages staging directory');
  const { games, modules, chunks, bytes } = await bundlePagesModules(process.argv[2]);
  const summary = 'Shared ESM: ' + games.length + ' games, ' + modules + ' source modules, ' +
    chunks + ' output files, ' + bytes + ' bytes.';
  console.log(summary, games);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
}
