// Build one self-contained ESM graph in the disposable Pages tree. Public URLs
// stay stable across game bundles, source-mode pages, workers and JY offline.
import { appendFileSync, existsSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { dirname, join, posix, relative, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { inspectSnapshot, pagesEngine } from './pages-engine.mjs';
import { MANAGEMENT_TEMPLATE, TEMPLATE, vendorFolder } from './check-standard.mjs';
import { GAMES } from '../showcase/games.js';

const repository = fileURLToPath(new URL('../', import.meta.url));
const { revision, fingerprint } = pagesEngine;
const shared = 'shared/egret/' + revision + '/';
const read = path => readFileSync(path, 'utf8');
const logical = (root, path) => relative(root, path).split(sep).join('/');
const esbuild = createRequire(new URL('./pages-esbuild/package.json', import.meta.url));

function candidate(root, game) {
  const folder = join(root, game);
  const inventory = join(folder, 'engine-files.json');
  if (!existsSync(inventory) || JSON.parse(read(inventory)).revision !== revision) return;
  const file = join(folder, 'index.html');
  const html = read(file);
  if (/<base\b/i.test(html)) return;
  if (game === 'JY') {
    const loader = join(folder, 'vendor/importmap.js');
    if (existsSync(loader) && read(loader).includes('../../' + shared)) return { game, file, html };
    return;
  }
  const maps = [...html.matchAll(/<script\s+type=["']importmap["']\s*>([\s\S]*?)<\/script>/gi)];
  if (maps.length !== 1) return;
  const { imports } = JSON.parse(maps[0][1]);
  const local = JSON.parse(read(join(folder, 'vendor/importmap.json'))).imports;
  if (!imports?.['@egret/engine'] || Object.keys(imports).length !== Object.keys(local).length) return;
  for (const [key, target] of Object.entries(local)) {
    const path = target.slice('./vendor/'.length);
    if (!target.startsWith('./vendor/') || path.split('/').includes('..')) return;
    const engine = /^(contracts|engine|runtime|robust-predicates)\//.test(path);
    if (imports[key] !== (engine ? '../' + shared + path : target)) return;
  }
  return { game, file, html };
}

function collectAliases(files) {
  const aliases = new Map();
  for (const { folder } of GAMES) {
    const map = JSON.parse(read(join(repository, folder, 'vendor/importmap.json'))).imports;
    for (const [key, url] of Object.entries(map)) {
      const path = url.slice('./vendor/'.length);
      if (!files.has(path)) continue; // Game-specific packages such as Spine.
      if (aliases.has(key) && aliases.get(key) !== path) throw Error('Conflicting alias ' + key);
      aliases.set(key, path);
    }
  }
  return aliases;
}

function graphOf(build, base, out) {
  const graph = new Map();
  for (const [file, info] of Object.entries(build.metafile.outputs)) {
    const key = logical(out, resolve(base, file));
    const edges = { static: [], dynamic: [] };
    for (const edge of info.imports) {
      if (edge.external) throw Error('Unresolved engine import ' + edge.path);
      edges[edge.kind === 'dynamic-import' ? 'dynamic' : 'static'].push(logical(out, resolve(base, edge.path)));
    }
    graph.set(key, edges);
  }
  return graph;
}

// The old vendor paths still forward every binding. Keep the exports of private
// modules available via a lazy compatibility entry, without loading hundreds of
// tiny files on each launch or keeping a second copy of their implementations.
async function compile(base, files, aliases, profiles) {
  const api = esbuild('esbuild');
  if (api.version !== '0.28.2') throw Error('Unexpected Pages esbuild version');
  const out = join(base, '_out');
  const config = {
    absWorkingDir: base, outdir: out, write: false, metafile: true, logLevel: 'silent',
    bundle: true, format: 'esm', platform: 'browser', target: 'es2022', splitting: true,
    entryNames: '[dir]/[name]', chunkNames: 'chunks/[name]-[hash]', outbase: base,
    minify: true, keepNames: true, legalComments: 'inline',
    plugins: [{ name: 'reviewed-engine', setup(builder) {
      // In the reviewed 7.7 graph the overlay's clip adapter only aliases
      // gameViewRuntime functions. Resolve this edge to their original module
      // so the first frame doesn't pull in menus, dialogs and view sessions.
      // Keep the adapter itself available at its original compatibility URL.
      if (profiles.has('@egret/engine/ui')) {
        builder.onResolve({ filter: /^\.\/screenClipGeometry\.js$/ }, ({ importer }) => {
          if (logical(base, importer) === 'engine/dist/web/screen/screenControlGeometry.js') {
            return { path: join(base, 'engine/dist/ui/gameViewGeometry.js') };
          }
        });
      }
      builder.onResolve({ filter: /^[^./]/ }, ({ path, kind }) => {
        if (kind === 'entry-point') return;
        if (!aliases.has(path)) throw Error('Unmapped package: ' + path);
        return { path: join(base, aliases.get(path)) };
      });
      builder.onLoad({ filter: /.*/ }, ({ path }) => {
        const key = logical(base, path);
        if (!files.has(key)) throw Error('Unreviewed module: ' + key);
        return { contents: files.get(key), loader: 'js', resolveDir: dirname(path) };
      });
    }}],
  };
  const names = [...files.keys()].sort();
  const probe = await api.build({ ...config, entryPoints: names });
  const roots = new Set(aliases.values());
  for (const path of ['engine/dist/web/webgpu.js','engine/dist/web/webgl2/WebGL2Host.js',
      'engine/dist/rendering/world3d/Gltf3D.js','engine/dist/web/world3d/WebGL2Renderer3D.js']) {
    if (files.has(path)) roots.add(path);
  }
  for (const info of Object.values(probe.metafile.inputs)) {
    for (const edge of info.imports) if (edge.kind === 'dynamic-import') roots.add(edge.path);
  }
  const bridge = 'compat.js', exports = [], redirects = new Map();
  for (const { entryPoint: key, exports: bindings } of Object.values(probe.metafile.outputs)) {
    if (!key || roots.has(key)) continue;
    const ids = bindings.map((_, i) => 'x' + exports.length + '_' + i);
    const list = bindings.map((name, i) => name + ' as ' + ids[i]);
    exports.push("export {" + list.join(',') + "} from './" + key + "';");
    const original = bindings.map((name, i) => ids[i] + ' as ' + name);
    const path = posix.relative(posix.dirname(key), bridge);
    redirects.set(key, Buffer.from("export {" + original.join(',') + "} from '" + (path.startsWith('.') ? '' : './') + path + "';\n"));
  }
  const entries = [...roots].sort();
  if (redirects.size) entries.push(bridge);
  files.set(bridge, Buffer.from(exports.join('\n')));
  for (const { path, source } of profiles.values()) {
    entries.push(path);
    files.set(path, Buffer.from(source));
  }
  config.plugins.unshift({ name: 'compatibility', setup(builder) {
    builder.onResolve({ filter: /^(compat|tidewake-[\w-]+)\.js$/ }, ({ path, kind }) => {
      if (kind === 'entry-point' && files.has(path)) return { path: join(base, path) };
    });
  }});
  const build = await api.build({ ...config, entryPoints: entries });
  if (build.warnings.length) throw Error('Review engine bundle warning: ' + build.warnings[0].text);
  const graph = graphOf(build, base, out);
  const output = new Map(build.outputFiles.map(asset => [logical(out, asset.path), asset.contents]));
  for (const [path, source] of redirects) {
    output.set(path, source);
    graph.set(path, { static: [bridge], dynamic: [] });
  }
  for (const key of names) if (!output.has(key)) throw Error('Missing shared module ' + key);
  for (const [key, edges] of graph) {
    if (key.startsWith('../') || [...edges.static, ...edges.dynamic].some(k => !graph.has(k))) throw Error('Broken graph at ' + key);
  }
  return { output, graph };
}

// Bundle only the game's own code in the disposable site. Its imports still
// resolve through the same reviewed import map as every other game.
async function tidewakeEntry(page) {
  const folder = dirname(page.file);
  const tag = '<script type="module" src="src/main.mjs"></script>';
  if (!page.html.includes(tag)) throw Error('Unexpected Tidewake entry');
  const { imports } = JSON.parse(read(join(folder, 'vendor/importmap.json')));
  const result = await esbuild('esbuild').build({
    absWorkingDir: folder, entryPoints: ['src/main.mjs'], write: false, metafile: true,
    bundle: true, format: 'esm', platform: 'browser', target: 'es2022', packages: 'external',
    minify: true, keepNames: true, legalComments: 'inline', logLevel: 'silent',
  });
  if (result.outputFiles.length !== 1) throw Error('Unexpected Tidewake assets');
  const entries = Object.values(result.metafile.outputs)[0].imports.map(edge => {
    if (!edge.external || !Object.hasOwn(imports, edge.path) || edge.kind !== 'import-statement') {
      throw Error('Unexpected Tidewake dependency: ' + edge.path);
    }
    return edge.path;
  });
  for (const key of Object.keys(result.metafile.inputs)) {
    if (!/^src\/[\w./-]+\.mjs$/.test(key) || key.includes('..')) throw Error('Outside Tidewake/src: ' + key);
    if (posix.dirname(key) !== 'src' && read(join(folder, key)).includes('import.meta.url')) {
      throw Error('Move asset URL resolution beside src/main.mjs: ' + key);
    }
  }
  const bytes = result.outputFiles[0].contents;
  const entry = 'src/launch-' + createHash('sha256').update(bytes).digest('hex').slice(0, 20) + '.mjs';
  writeFileSync(join(folder, entry), bytes, { flag: 'wx' });
  page.html = page.html.replace(tag, tag.replace('src/main.mjs', entry));
  return { entry, entries, text: result.outputFiles[0].text };
}

// The reviewed barrels only re-export bindings. Their unused siblings initialise
// module-local data (physics, loaders, skins), not registrations needed at boot.
// Revisit that assumption on *either* a snapshot or a binding change. Never set
// sideEffects:false on the engine or copy implementations into a second build.
function tidewakeProfiles(page, files, aliases) {
  const full = new Map();
  if (!page || fingerprint !== 'dc9c046b19df025324fb512db2221ea7180e2146a9d3a10746fd8409ed74b02f') return full;
  const reviewed = {
    '@egret/engine/kit': 'createInputActions createSaveStore encodeWav shapeOf',
    '@egret/engine/ui': 'createActionControl',
    '@egret/engine/world3d': 'Attribute3D CubeTexture3D Geometry3D Mesh3D Object3D Scene3D Texture3D Water3D ' +
      'createAmbientLight3D createCustomShader3D createDirectionalLight3D createGeometry3D createGrovePlan3D createHemisphereLight3D ' +
      'createLambertMaterial3D createPerspectiveCamera3D createPointLight3D createRockGeometry3D createSphereGeometry3D createStandardMaterial3D ' +
      'createUnlitMaterial3D createWake3D createWater3D disposeSubtree3D linearColor3D setColor3D',
    '@egret/engine/web/kit': 'bindBrowserInputActions browserSaveStorage',
    '@egret/engine/webgl2/world3d': 'createWebGL2Renderer3D createWorld3DHost createWorld3DOverlay createWorld3DView startWorld3DLoop',
  };
  // Inspect only the pinned bundler's canonical named imports. Match every
  // external edge in order. Namespace/default imports take the original path.
  const { text, entries, entry } = page.launch;
  const clauses = [...text.matchAll(/\bimport\{([\w$, ]+)\}from"(@egret\/[\w/]+)"/g)];
  if (clauses.length !== entries.length || clauses.some((m, i) => m[2] !== entries[i])) return full;
  const profiles = new Map();
  for (const [name, expected] of Object.entries(reviewed)) {
    const names = new Set(clauses.filter(m => m[2] === name).flatMap(m => m[1].split(',').map(item => item.split(' as ')[0])));
    if ([...names].sort().join(' ') !== expected) return full;
    const barrel = aliases.get(name);
    if (!files.has(barrel)) return full;
    const targets = [barrel];
    if (name === '@egret/engine/webgl2/world3d') {
      if (!files.get(barrel).toString().includes("export * from './shared3D.js';")) return full;
      targets.push(posix.join(posix.dirname(barrel), 'shared3D.js'));
    }
    const lines = [];
    for (const key of targets) {
      if (!files.has(key)) return full;
      for (const [, list, rel] of files.get(key).toString().matchAll(/^export \{ ([\w, ]+) \} from '(\.\/[\w./-]+\.js)';$/gm)) {
        const selected = list.split(', ').filter(symbol => names.has(symbol));
        if (!selected.length) continue;
        const target = posix.join(posix.dirname(key), rel);
        if (!files.has(target)) return full;
        lines.push("export {" + selected.join(',') + "} from './" + target + "';");
        for (const symbol of selected) names.delete(symbol);
      }
    }
    if (names.size) return full;
    const path = 'tidewake-' + name.slice('@egret/engine/'.length).replaceAll('/', '-') + '.js';
    if (files.has(path)) return full;
    profiles.set(name, { path, source: lines.join('\n') });
  }
  // Scope to the hashed launch module alone. Source pages, other games and
  // lazy engine imports must retain every original public export and URL.
  const scoped = Object.fromEntries([...profiles].map(([name, { path }]) => [name, '../' + shared + path]));
  const map = /(<script\s+type=["']importmap["']\s*>)([\s\S]*?)(<\/script>)/i.exec(page.html);
  const data = JSON.parse(map[2]);
  if (data.scopes) return full;
  data.scopes = { ['./' + entry]: scoped };
  page.html = page.html.replace(map[0], () => map[1] + JSON.stringify(data, null, 2) + map[3]);
  return profiles;
}

// Shanhai's two entry transports contain the same ESM. Its blob URL only
// becomes available after download and inflation, so waiting for the browser
// to discover those imports creates a second network waterfall.
async function chapterEntries(page, aliases) {
  const folder = dirname(page.file);
  const file = join(folder, 'bundle/chapter.mjs');
  const manifest = JSON.parse(read(join(folder, 'bundle/manifest.json')));
  const bytes = readFileSync(file);
  if (manifest.engine !== revision || manifest.sha256 !== createHash('sha256').update(bytes).digest('hex')) {
    throw Error('Unreviewed Shanhai chapter');
  }
  const scan = await esbuild('esbuild').build({
    stdin: { contents: bytes, sourcefile: 'chapter.mjs' }, write: false, metafile: true,
    bundle: true, format: 'esm', external: ['*'], logLevel: 'silent',
  });
  const entries = new Set();
  for (const edge of scan.metafile.inputs['chapter.mjs'].imports) {
    if (edge.kind !== 'import-statement') continue;
    if (!aliases.has(edge.path)) throw Error('Unknown Shanhai chapter dependency: ' + edge.path);
    entries.add(aliases.get(edge.path));
  }
  // The stylesheet precedes the recovery barrier. Inline this small sheet
  // in the staged page so the barrier and its hints need no extra round trip.
  const css = read(join(folder, 'style.css'));
  if (Buffer.byteLength(css) <= 4096 && !/<\/style/i.test(css)) {
    page.html = page.html.replace('<link rel="stylesheet" href="./style.css">', () => '<style>' + css + '</style>');
  }
  return entries;
}

// Warm the first view only. Lazy renderers and feature imports remain under
// each game's control.
async function warm(page, aliases, graph, output, profiles) {
  if (page.game === 'JY') return;
  const source = join(dirname(page.file), 'src/main.mjs');
  if (!existsSync(source)) return;
  const seen = new Set();
  function visit(key) {
    if (!key || seen.has(key)) return;
    seen.add(key);
    for (const dep of graph.get(key).static) visit(dep);
  }
  const launch = page.launch;
  const chapter = page.game === 'Shanhai' ? await chapterEntries(page, aliases) : null;
  let primary;
  if (launch) {
    for (const name of launch.entries) visit(profiles.get(name)?.path ?? aliases.get(name));
    // These are dynamic in the engine but mandatory for the very first menu.
    for (const name of ['webgl2', 'hover', 'input/BrowserHoverInput', 'text', 'game/browserGameGlyphFont']) {
      visit('engine/dist/web/' + name + '.js');
    }
  } else if (chapter) {
    for (const key of chapter) visit(key);
    primary = new Set(seen);
    // Play requests these only after the world and the glyph atlas start.
    // Keep them behind the chapter's own imports and the active hero.
    for (const name of ['webgl2', 'game/browserGameGlyphFont', 'text']) {
      visit('engine/dist/web/' + name + '.js');
    }
  } else {
    for (const match of read(source).matchAll(/\bfrom\s*['"](@egret\/[^'"]+)['"]/g)) visit(aliases.get(match[1]));
  }
  const links = [], deferred = [];
  for (const k of seen) {
    const large = output.get(k).length >= 16384;
    if (!launch && !chapter && !large) continue;
    const low = chapter && (!primary.has(k) || (!large && !chapter.has(k)));
    (low ? deferred : links).push('<link rel="modulepreload" href="../' + shared + k + '"' +
      (low ? ' fetchpriority="low"' : '') + '>');
  }
  links.push(...deferred);
  if (launch) links.unshift('<link rel="modulepreload" href="' + launch.entry + '" fetchpriority="high">');
  if (links.length) writeFileSync(page.file, page.html
    .replace(/(<script\s+type=["']importmap["']\s*>[\s\S]*?<\/script>)/i, tag => tag + '\n' + links.join('\n')));
}

// Module workers lack a document import map. Replace their standalone-only
// projection helpers with one relative URL into the same reviewed graph.
function workerRedirect(root, game, aliases) {
  if (!['FPS', 'TeaHorseRoad'].includes(game)) return;
  const dir = join(root, game, 'bundle');
  const name = 'worker-world3d.mjs';
  const manifest = JSON.parse(read(join(dir, 'manifest.json')));
  const path = join(dir, name);
  const entry = aliases.get('@egret/engine/world3d');
  if (!entry || manifest.engine !== revision ||
      manifest.outputs[name] !== createHash('sha256').update(readFileSync(path)).digest('hex')) {
    throw Error('Unreviewed worker helper in ' + game);
  }
  const source = "export * from '../../" + shared + entry + "';\n";
  return () => {
    writeFileSync(path, source);
    manifest.outputs[name] = createHash('sha256').update(source).digest('hex');
    writeFileSync(join(dir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
  };
}

// Local template previews borrow another project's vendor folder. Send their
// browser imports straight to the verified graph once it exists on Pages.
function previewRedirect(root, folder, aliases) {
  const file = join(root, folder, 'index.html');
  if (!existsSync(file)) return;
  const html = read(file);
  const map = /(<script\s+type=["']importmap["']\s*>)([\s\S]*?)(<\/script>)/i.exec(html);
  if (!map) throw Error('Missing preview map in ' + folder);
  const data = JSON.parse(map[2]);
  for (const [key, url] of Object.entries(data.imports)) {
    const entry = aliases.get(key);
    if (!entry || url !== vendorFolder(folder) + '/' + entry) throw Error('Unreviewed preview entry ' + url);
    data.imports[key] = '../../' + shared + entry;
  }
  const next = html.replace(map[0], () => map[1] + JSON.stringify(data, null, 2) + map[3]);
  return () => writeFileSync(file, next);
}

export async function bundlePagesModules(directory) {
  const root = realpathSync(directory);
  const base = join(root, shared);
  if (root === realpathSync(repository) || existsSync(join(root,'.git')) || existsSync(join(root,'pages-version.json')) ||
      existsSync(join(base, 'chunks')) || !existsSync(join(root, 'showcase/games.js'))) throw Error('Expected a disposable, unstamped Pages stage');
  if (readdirSync(root,{recursive:true,withFileTypes:true}).some(item => item.isSymbolicLink())) throw Error('Unexpected link in Pages stage');
  const pages = GAMES.map(({ folder }) => candidate(root, folder)).filter(Boolean);
  // A full gallery must never silently fall back to shipping a second engine.
  if (GAMES.every(({ folder }) => existsSync(join(root, folder))) && pages.length !== GAMES.length) {
    const games = new Set(pages.map(page => page.game));
    throw Error('Unshared game: ' + GAMES.map(g => g.folder).filter(name => !games.has(name)).join(', '));
  }
  if (!pages.length) return { games: [], modules: 0, chunks: 0, bytes: 0 };
  const snapshot = inspectSnapshot(repository, revision);
  if (snapshot.fingerprint !== fingerprint || snapshot.unsupported.length) throw Error('Review the shared engine snapshot before bundling');
  const files = new Map();
  for (const [k, b] of snapshot.files) {
    if (!k.endsWith('.js') || k.startsWith('egret/') || !existsSync(join(base, k))) continue;
    if (!b.equals(readFileSync(join(base,k)))) throw Error('Unreviewed module: ' + k);
    files.set(k,b);
  }
  const modules = files.size;
  const aliases = collectAliases(files);
  const redirects = [
    ...pages.map(({ game }) => workerRedirect(root, game, aliases)),
    ...[TEMPLATE, MANAGEMENT_TEMPLATE].map(folder => previewRedirect(root, folder, aliases)),
  ].filter(Boolean);
  const tidewake = pages.find(page => page.game === 'Tidewake' && existsSync(join(dirname(page.file), 'src/main.mjs')));
  if (tidewake) tidewake.launch = await tidewakeEntry(tidewake);
  const profiles = tidewakeProfiles(tidewake, files, aliases);
  const { graph, output } = await compile(base, files, aliases, profiles);
  let bytes = 0, chunks = 0;
  for (const [k, data] of output) {
    const file = join(base, k);
    mkdirSync(dirname(file), {recursive:true});
    writeFileSync(file, data);
    bytes += data.length;
    if (k.startsWith('chunks/')) chunks++;
  }
  for (const redirect of redirects) redirect();
  for (const page of pages) await warm(page, aliases, graph, output, profiles);
  if (pages.some(page => page.game === 'JY')) {
    const { finalizeJyClient } = await import('./pages-jy.mjs');
    await finalizeJyClient(root, revision, graph);
  }
  return { games: pages.map(p=>p.game).sort(), modules, chunks, bytes };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error('Expected a Pages staging directory');
  const { games, modules, chunks, bytes } = await bundlePagesModules(process.argv[2]);
  const summary = 'Shared ESM: ' + games.length + ' games, ' + modules + ' source modules, ' +
    chunks + ' output files, ' + bytes + ' bytes.';
  console.log(summary, games);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
}
