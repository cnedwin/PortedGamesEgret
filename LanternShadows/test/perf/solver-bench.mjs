// Build a standalone, private benchmark. Nothing is added to the game's import map.
// ESBUILD=/path/to/esbuild/lib/main.js node test/perf/solver-bench.mjs \
//   --engine /path/to/EgretEngine --out /tmp/solver --run [--layers]
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdirSync, realpathSync } from 'node:fs';
import { cpus, release } from 'node:os';
import { dirname, resolve, relative, isAbsolute } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';

const {values: args} = parseArgs({options: Object.fromEntries([
  ...['engine', 'out', 'actors', 'rounds', 'warmup', 'stages'].map(key => [key, {type: 'string'}]),
  ...['run', 'build-only', 'layers', 'spine-first', 'wing', 'help'].map(key => [key, {type: 'boolean'}])
])});
if (args.help) {
  console.log('node test/perf/solver-bench.mjs --engine REPO --out DIR [--build-only | --run] ' +
    '[--actors 100 --rounds 6 --warmup 2 --stages 2 --layers --spine-first --wing]\n' +
    'Set ESBUILD to the esbuild entry path. In a private page load solver.js and ' +
    'await runLanternSolver({actors:100, rounds:6, warmup:2, stages:2, layers:false, spineFirst:false, slotOutput:true}).');
  process.exit(0);
}
if (args.run && args['build-only']) throw Error('Pick --run or --build-only');
const here = dirname(fileURLToPath(import.meta.url)), game = resolve(here, '../..');
if (!args.engine || !args.out || !process.env.ESBUILD)
  throw Error('Expected --engine REPO --out DIR and ESBUILD=/path/to/esbuild/lib/main.js');
const engine = realpathSync(args.engine);
const out = resolve(args.out);
const esbuild = await import(pathToFileURL(realpathSync(process.env.ESBUILD)));
const sha = value => createHash('sha256').update(value).digest('hex');
const read = path => readFileSync(path, 'utf8');
const runtime = resolve(engine, 'Wing/public/runtime');
const spine = resolve(engine, 'Wing/public/vendor/spine/spine-core-4.3.13.min.mjs');
const pose = resolve(runtime, 'motionforge/pose.mjs');
const bones = resolve(runtime, 'egret-bones.mjs');
const files = [spine, bones, pose, resolve(runtime, 'motionforge/atlas.mjs'),
  ...['json', 'atlas', 'png'].map(ext => resolve(game, 'assets/files/wukong.' + ext)),
  ...['solver-bench.mjs', 'solver-runtime.mjs', 'solver-spine.mjs'].map(name => resolve(here, name))];
const fingerprint = () => Object.fromEntries(files.map(file => [
  relative(file.startsWith(engine + '/') ? engine : game, file), sha(readFileSync(file))]));
const revision = cwd => {
  try { return execFileSync('git', ['rev-parse', 'HEAD'], {cwd, encoding: 'utf8', stdio: ['ignore','pipe','ignore']}).trim(); }
  catch { return null; }
};
const inputs = {engineCommit: revision(engine), gameCommit: revision(game), sha256: fingerprint(), esbuild: esbuild.version};

// Mark just the two boundaries hidden by rig.pose(). Fail closed if Wing changes
// the source. A separate import keeps performance.now out of the normal path.
let profiled = read(pose);
for (const [anchor, key] of [['// World transforms.', 'world'], ['// Legacy poses let', 'vertices']]) {
  if (profiled.split(anchor).length !== 2) throw Error('Missing or ambiguous pose boundary ' + anchor);
  profiled = profiled.replace(anchor, 'phase.' + key + ' = performance.now();\n  ' + anchor);
}
profiled += '\nexport const phase = {world:0, vertices:0};';
const license = read(resolve(engine, 'third-party/spine-core-4.3.13.LICENSE'));
const bundle = await esbuild.build({
  entryPoints: [resolve(here, 'solver-runtime.mjs')], bundle: true, format: 'iife',
  target: 'es2022', minify: true, write: false, loader: {'.atlas': 'text'},
  alias: {'lantern-bones': bones, 'lantern-spine-core': spine},
  define: {SOLVER_INPUTS: JSON.stringify(inputs)},
  banner: {js: '/*! Private diagnostic. Egret Bones (Apache-2.0).\n' + license + '\n*/'},
  plugins: [{name: 'timed-bones-copy', setup(build) {
    build.onResolve({filter: /^lantern-profile-pose$/}, () => ({path: pose, namespace: 'timed'}));
    build.onLoad({filter: /.*/, namespace: 'timed'}, () => ({contents: profiled, resolveDir: dirname(pose)}));
  }}]
});
if (JSON.stringify(inputs.sha256) !== JSON.stringify(fingerprint())) throw Error('Inputs changed during build');
const bytes = bundle.outputFiles[0].contents;
const build = {...inputs, bundleSha256: sha(bytes)};
for (const root of [game, engine]) {
  const name = relative(root, existsSync(out) ? realpathSync(out) : out);
  if (!isAbsolute(name) && !name.startsWith('../')) throw Error('Keep this benchmark outside both source trees');
}
mkdirSync(out, {recursive: true});
const write = (name, contents) => writeFileSync(resolve(out, name), contents);
const save = (name, data) => write(name, JSON.stringify(data, null, 2) + '\n');
const html = '<!doctype html><meta charset="utf-8"><title>Wukong solver benchmark</title>\n' +
  '<script src="./solver.js"></script><p>Run <code>await runLanternSolver()</code> in the console.</p>\n';
if (existsSync(resolve(out, 'index.html')) && read(resolve(out, 'index.html')) !== html)
  throw Error('Use a dedicated output directory');
write('solver.js', bytes);
write('index.html', html);
write('LICENSE', read(resolve(engine, 'LICENSE')));
write('NOTICE', read(resolve(engine, 'NOTICE')));
write('spine-core-4.3.13.LICENSE', license);
save('solver-build.json', build);
console.log(out, build.bundleSha256);
if (args.run) {
  await import(pathToFileURL(resolve(out, 'solver.js')).href);
  const options = {layers: !!args.layers, spineFirst: !!args['spine-first'], slotOutput: !args.wing};
  for (const key of ['actors', 'rounds', 'warmup', 'stages']) if (args[key]) options[key] = Number(args[key]);
  const result = await globalThis.runLanternSolver(options);
  result.host = {node: process.version, os: process.platform, release: release(), arch: process.arch, cpu: cpus()[0].model};
  result.bundleSha256 = build.bundleSha256;
  save('node' + (args.wing ? '-wing' : '') + (options.layers ? '-layers' : '') + '.json', result);
  console.log({nativeMixDifferences: result.nativeMix.differing.length, cut: result.cut.summary, mix: result.mix.summary});
}
