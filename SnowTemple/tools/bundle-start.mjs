// Build only the browser launch module from the game's pinned Egret import map.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const game = fileURLToPath(new URL('../', import.meta.url));
const entry = 'src/main.mjs';
const bundle = 'bundle/start.mjs';
const manifest = 'bundle/manifest.json';
const bundlerVersion = '0.28.2';
const gameUrlOwners = new Set(['src/ui/host.mjs', 'src/web-assets.mjs', 'src/web-audio.mjs']);
const read = name => readFile(resolve(game, name));
const canonical = data => data.toString('utf8').replaceAll('\r\n', '\n');
const sha256 = data => createHash('sha256').update(data).digest('hex');
const bootArt = '  <link rel="preload" as="fetch" crossorigin="anonymous" href="./assets/boot-snow-road.webp" fetchpriority="high">';
const combatFont = '  <link rel="preload" as="fetch" crossorigin="anonymous" href="./assets/fonts/snow-combat.webp">';

function gamePath(absolute) {
  const logical = relative(game, absolute).split(sep).join('/');
  assert(logical && !isAbsolute(logical) && !logical.startsWith('../'), 'Bundle input outside SnowTemple: ' + absolute);
  return logical;
}

function originalModuleBase(file, source) {
  if (!/\bimport\.meta\b/.test(source)) return source;
  assert(gameUrlOwners.has(file), 'Audit the new import.meta resource owner before bundling: ' + file);
  assert(!/\bimport\.meta\b/.test(source.replaceAll('import.meta.url', '')), 'Audit non-URL import.meta in ' + file);
  return source.replaceAll('import.meta.url', '(new URL(' + JSON.stringify('../' + file) + ', import.meta.url).href)');
}

function launchSource(html, digest) {
  const launch = './' + bundle + '?v=' + digest.slice(0, 12);
  const modulePattern = /<script type="module" src="\.\/(?:src\/main\.mjs|bundle\/start\.mjs\?v=[0-9a-f]{12})"><\/script>/g;
  assert.equal([...html.matchAll(modulePattern)].length, 1, 'Expected one SnowTemple launch module tag');
  assert.equal(html.split(bootArt).length, 2, 'Expected one SnowTemple boot art preload');
  return html.replace(/\n  <link rel="modulepreload" href="\.\/bundle\/start\.mjs\?v=[0-9a-f]{12}">/g, '')
    .replace('\n' + combatFont, '')
    .replace(bootArt, bootArt + '\n  <link rel="modulepreload" href="' + launch + '">\n' + combatFont)
    .replace(modulePattern, '<script type="module" src="' + launch + '"></script>');
}

async function pinnedEngine() {
  const { imports } = JSON.parse(await read('vendor/importmap.json'));
  const source = canonical(await read('vendor/SOURCE.md'));
  const engine = source.match(/commit .([0-9a-f]{40})/i)?.[1];
  assert(engine, 'The generated vendor copy must declare its engine commit');
  return { imports, engine };
}

async function sourcesHash(inputs) {
  const records = [...new Set([...inputs, 'tools/bundle-start.mjs', 'vendor/importmap.json', 'vendor/SOURCE.md'])].sort();
  const hash = createHash('sha256');
  for (const name of records) {
    assert.equal(gamePath(resolve(game, name)), name, 'Invalid bundle manifest input');
    // Compile the same text on Windows and Linux without changing the vendored files.
    hash.update(name + '\0' + sha256(canonical(await read(name))) + '\n');
  }
  return hash.digest('hex');
}

export async function checkBundle() {
  const { engine } = await pinnedEngine();
  const record = JSON.parse(await read(manifest));
  assert.equal(record.schema, 1, 'Unknown SnowTemple launch manifest');
  assert.equal(record.engine, engine, 'Rebuild the launch module for the pinned engine');
  assert.equal(record.esbuild, bundlerVersion);
  assert(record.inputs.includes(entry), 'SnowTemple browser entry missing from bundle inputs');
  assert.equal(await sourcesHash(record.inputs), record.sources, 'Rebuild the SnowTemple launch module: sources changed');
  const bytes = Buffer.from(canonical(await read(bundle)));
  assert.equal(sha256(bytes), record.sha256, 'SnowTemple launch module bytes changed');
  assert.equal(bytes.length, record.bytes);
  const html = canonical(await read('index.html'));
  assert.equal(html, launchSource(html, record.sha256), 'SnowTemple launch markup is stale');
  return record;
}

async function build() {
  const { imports, engine } = await pinnedEngine();
  const esbuild = createRequire(import.meta.url)(process.env.ESBUILD_MODULE || 'esbuild');
  assert.equal(esbuild.version, bundlerVersion, 'Use esbuild ' + bundlerVersion);
  const result = await esbuild.build({
    absWorkingDir: game, entryPoints: [entry], outfile: bundle,
    write: false, metafile: true, bundle: true, format: 'esm',
    platform: 'browser', charset: 'utf8', target: 'es2022', minify: true, keepNames: true,
    banner: { js: '/*! Snow at the Mountain Temple with Egret Rebuild. Generated launch module. Engine source and licences: vendor/SOURCE.md and vendor/NOTICE. */' },
    plugins: [{ name: 'snowtemple-vendor', setup(build) {
      build.onResolve({ filter: /^[^./]/ }, args => {
        if (args.kind === 'entry-point') return;
        if (!Object.hasOwn(imports, args.path)) throw Error('Missing vendored import: ' + args.path);
        const path = resolve(game, imports[args.path]);
        gamePath(path);
        return { path };
      });
      build.onLoad({ filter: /\.[cm]?js$/ }, async args => {
        const name = gamePath(args.path);
        return { contents: originalModuleBase(name, canonical(await read(name))), loader: 'js' };
      });
    } }]
  });
  assert.equal(result.outputFiles.length, 1, 'SnowTemple requires one ES module');
  assert(Object.values(result.metafile.outputs).every(output => !output.imports.length), 'Unexpected external startup dependency');
  const bytes = Buffer.from(result.outputFiles[0].contents);
  const sha = sha256(bytes);
  const inputs = Object.keys(result.metafile.inputs).map(name => gamePath(resolve(game, name))).sort();
  const record = {
    schema: 1, engine, esbuild: esbuild.version, bytes: bytes.length, gzipBytes: gzipSync(bytes).length,
    sha256: sha, sources: await sourcesHash(inputs), inputs
  };
  const html = launchSource(canonical(await read('index.html')), sha);
  await mkdir(resolve(game, 'bundle'), { recursive: true });
  await writeFile(resolve(game, bundle), bytes);
  await writeFile(resolve(game, manifest), JSON.stringify(record, null, 2) + '\n');
  await writeFile(resolve(game, 'index.html'), html);
  return checkBundle();
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const record = process.argv.includes('--check') ? await checkBundle() : await build();
  console.log('SnowTemple launch: ' + record.inputs.length + ' inputs, ' + record.bytes + ' bytes, ' + record.gzipBytes + ' gzip bytes');
}
