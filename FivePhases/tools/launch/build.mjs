// Build the play graph and the lazy portrait runtime together. Splitting lets
// both entry paths use one copy of the engine's scope and resource identities.
import { build, version } from 'esbuild';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync, readdirSync, unlinkSync, lstatSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

if (version !== '0.28.2') throw new Error('Install the pinned build tools');
const root = fileURLToPath(new URL('../../', import.meta.url));
const read = name => readFileSync(join(root, name), 'utf8').replace(/\r\n/g, '\n');
const digest = s => createHash('sha256').update(s).digest('hex');
const pathOf = name => relative(root, name).split(sep).join('/');
const aliases = JSON.parse(read('vendor/importmap.json')).imports;
const engine = read('vendor/SOURCE.md').match(/commit .([a-f0-9]{40})/i)?.[1];
if (!engine) throw new Error('Missing engine revision');
const out = 'bundle/play';
for (const dir of ['bundle',out]) {
  const target = join(root, dir);
  if (!existsSync(target)) mkdirSync(target);
  if (!lstatSync(target).isDirectory()) throw new Error('Invalid output directory');
}
const receipt = join(root, 'bundle/manifest.json');
const previous = existsSync(receipt) ? JSON.parse(read('bundle/manifest.json')).outputs : {};
const owned = /^bundle\/play\/(?:main|m-[A-Z0-9]+)\.mjs$/;
const checked = new Set();
for (const file of readdirSync(join(root, out), { withFileTypes:true })) {
  const path = out + '/' + file.name;
  if (!file.isFile() || !owned.test(path) || previous[path] !== digest(read(path))) {
    throw new Error('Unexpected or modified play output ' + path);
  }
  checked.add(path);
}
const result = await build({
  absWorkingDir:root, entryPoints:['src/main.mjs'], outdir:out,
  format:'esm', target:'es2022', platform:'browser', bundle:true,
  splitting:true, minify:true, legalComments:'inline', metafile:true, write:false,
  chunkNames:'m-[hash]', outExtension:{'.js':'.mjs'},
  banner:{ js:'// Five Phases. Egret: vendor/LICENSE and NOTICE. Spine Runtimes: docs/SPINE-RUNTIMES-LICENSE.txt and vendor/@esotericsoftware__spine-core/LICENSE.' },
  plugins:[{name:'public-entries',setup(builder) {
    builder.onResolve({filter:/^[^./]/}, ({path}) => {
      if (!Object.hasOwn(aliases, path)) throw new Error('Not in the import map: ' + path);
      const file = resolve(root, aliases[path]);
      if (!pathOf(file).startsWith('vendor/')) throw new Error('Nonlocal engine entry');
      // Keep the licensed Spine runtime lazy. Share Egret through the page map.
      return /^@egret\/spine(?:\/|$)|^@esotericsoftware\//.test(path) ? {path:file} : {path,external:true};
    });
  }}],
});
const files = new Map();
for (const file of result.outputFiles) {
  const name = pathOf(file.path);
  if (!owned.test(name)) throw new Error('Unexpected output: ' + name);
  files.set(name, file.text);
}
// Only the game graph belongs here. The gallery warms shared Egret entries
// separately. Portraits and optional backends stay lazy.
const modules = result.metafile.outputs;
const preload = new Set();
function visit(file) {
  if (preload.has(file)) return;
  preload.add(file);
  for (const edge of modules[file].imports) if (!edge.external && edge.kind === 'import-statement') visit(edge.path);
}
visit(out+'/main.mjs');
const links = [...preload].filter(file => files.get(file).length >= 10000)
  .map(file => '  <link rel="modulepreload" href="./' + file + '">');
const region = /  <!-- launch imports -->[\s\S]*?  <!-- end launch imports -->/;
const html = read('index.html');
if (!region.test(html)) throw new Error('Missing import region');
const page = html.replace(region, ['  <!-- launch imports -->', ...links, '  <!-- end launch imports -->'].join('\n'));
const sources = [...Object.keys(result.metafile.inputs), 'vendor/importmap.json','vendor/SOURCE.md',
  'tools/launch/build.mjs','tools/launch/package.json','tools/launch/package-lock.json','index.html'];
const inputs = Object.fromEntries(sources.sort().map(path => {
  if (pathOf(resolve(root, path)) !== path) throw new Error('Unexpected input path');
  return [path, digest(path === 'index.html' ? page : read(path))];
}));
const outputs = Object.fromEntries([...files.keys()].sort().map(name => [name,digest(files.get(name))]));
for (const [name, text] of files) writeFileSync(join(root,name),text);
if (page !== html) writeFileSync(join(root,'index.html'),page);
for (const name of checked) if (!files.has(name)) unlinkSync(join(root,name));
writeFileSync(receipt, JSON.stringify({schema:1,engine,inputs,outputs},null,2)+'\n');
console.log('FivePhases: ' + files.size + ' modules, ' + preload.size + ' static, ' + links.length + ' preloaded');
