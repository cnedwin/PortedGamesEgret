// Compact a disposable Pages export after all source and bundle checks.
import { createHash } from 'node:crypto';
import {
  appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync,
  realpathSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { assetTransport } from './pages-transport.mjs';
import { snowAssetRoute } from './pages-snow-route.mjs';

const repository = fileURLToPath(new URL('../', import.meta.url));
const read = path => readFileSync(path, 'utf8');
const digest = bytes => createHash('sha256').update(bytes).digest('hex');
// Review the transport before adding a game. Workers that fetch their own
// files, native XHR and service workers need explicit integration.
const reviewed = new Set([
  'JY', 'FiveRegiments', 'FPS', 'OneScroll', 'Rally', 'Shanhai',
  'SnowTemple', 'StarBanner', 'TeaHorseRoad', 'Wulin',
]);

function replaceOnce(source, anchor, text) {
  if (source.split(anchor).length !== 2) throw new Error('Review Pages asset transport: ' + anchor);
  return source.replace(anchor, () => text);
}

export function adaptHero(source) {
  // Keep XHR progress, limits and the one shared first-character request.
  let html = replaceOnce(source, "request.open('GET',file);",
    "const packedHero=pagesAssets.locate(file);\n    request.open('GET',packedHero.url);");
  html = replaceOnce(html, 'request.onload=()=>{', 'request.onload=async()=>{');
  html = replaceOnce(html, 'const blob=request.response;', 'let blob=request.response;');
  return replaceOnce(html, 'transfer.done=true;', [
    'try {',
    '      const info=pagesAssets.locate(file);',
    '      blob=await (await pagesAssets.unpack(new Response(blob),info)).blob();',
    "      if(blob.size!==info.length||blob.size>limit)throw Error('Invalid warrior size');",
    '    }catch(error){return settle({error})}',
    '    transfer.done=true;',
  ].join('\n'));
}

export function adaptWorker(source, files) {
  const call = 'fetch(new URL(shippedGameFile(path), root),';
  const transport = "import { gunzipSync as unpackPages } from './third-party/fflate/index.js';\n" +
    'const pagesAssets = (' + assetTransport + ')(new URL("./web/", import.meta.url), ' +
    JSON.stringify(files) + ', self.fetch.bind(self), () => unpackPages);\n';
  return transport + replaceOnce(source, call, 'pagesAssets.fetchAsset(new URL(shippedGameFile(path), root),');
}

export function adaptPage(source, name, files, hero, mirrors) {
  const depth = posix.dirname(name).split('/').filter(x => x !== '.').length;
  const prefix = '../'.repeat(depth);
  const fallback = "async () => (await import('" + prefix + "../shared/asset-codec/index.js')).gunzipSync";
  const fetch = 'globalThis.fetch.bind(globalThis)';
  const request = mirrors && Object.keys(mirrors).length
    ? '(' + snowAssetRoute + ')(' + fetch + ', ' + JSON.stringify(mirrors) + ')' : fetch;
  const body = 'const pagesAssets = (' + assetTransport + ')(new URL("' + (prefix || './') +
    '", location.href), ' + JSON.stringify(files) + ', ' + request + ', ' + fallback + ');\n' +
    'globalThis.fetch = pagesAssets.fetchAsset;';
  const loader = hero ? body : '(() => {\n' + body + '\n})();';
  const index = source.search(/<script\b/i);
  if (index < 0 || /<\/script/i.test(loader)) throw new Error('Unsafe or missing loader in ' + name);
  const html = source.slice(0, index) + '<script>\n' + loader + '\n</script>\n' + source.slice(index);
  return hero ? adaptHero(html) : html;
}

export function packAsset(bytes) {
  const packed = gzipSync(bytes, { level: 9 });
  if (!gunzipSync(packed).equals(bytes)) throw new Error('Lossless round trip failed');
  return { packed, entry: [bytes.length, digest(bytes).slice(0, 16)] };
}

export function packSite(directory) {
  const site = realpathSync(directory);
  if (site === realpathSync(repository) || existsSync(join(site, '.git')) ||
      !existsSync(join(site, 'showcase/games.js')) || existsSync(join(site, 'pages-version.json'))) {
    throw new Error('Expected an unstamped, disposable Pages export, never a checkout');
  }
  const groups = new Map();
  const unreviewed = new Set();
  for (const item of readdirSync(site, { recursive: true, withFileTypes: true })) {
    if (item.isSymbolicLink()) throw new Error('Unexpected symlink in export');
    if (!item.isFile()) continue;
    const [game, ...segments] = relative(site, join(item.parentPath, item.name)).split(sep);
    const name = segments.join('/');
    if (!/\.(?:glb|bin|html)$/i.test(name)) continue;
    if (!reviewed.has(game)) {
      if (/\.(glb|bin)$/i.test(name)) unreviewed.add(game);
      continue;
    }
    if (!groups.has(game)) groups.set(game, []);
    groups.get(game).push(name);
  }
  for (const game of unreviewed) console.warn('::warning::Unreviewed transport, keeping raw assets for ' + game);
  const summary = { count: 0, raw: 0, packed: 0, overhead: 0, backup: 0, games: {} };
  for (const [game, names] of groups) {
    const root = join(site, game);
    const files = Object.create(null);
    const mirrors = Object.create(null);
    for (const name of names.sort()) {
      if (!/\.(glb|bin)$/i.test(name)) continue;
      if (!/^[a-zA-Z0-9_./-]+\.(glb|bin)$/.test(name) || (game === 'JY' && !name.startsWith('web/jyx2/'))) {
        throw new Error('Review packed asset URL: ' + game + '/' + name);
      }
      const path = join(root, name);
      const bytes = readFileSync(path);
      const { packed, entry } = packAsset(bytes);
      if (game === 'SnowTemple' && packed.length >= 256 * 1024) {
        mirrors[name + '.pack'] = 'sha256-' + createHash('sha256').update(packed).digest('base64');
      }
      writeFileSync(path + '.pack', packed, { flag: 'wx' });
      unlinkSync(path);
      files[game === 'JY' ? name.slice(4) : name] = entry;
      summary.raw += bytes.length;
      summary.packed += packed.length;
      summary.count++;
      if (game === 'JY' && /^web\/jyx2\/(actors|home3d-actors|inn3d-actors)\//.test(name)) {
        summary.backup += bytes.length - packed.length;
      }
    }
    const count = Object.keys(files).length;
    if (!count) continue;
    summary.games[game] = count;
    const pages = game === 'JY' ? ['browser-sw.mjs'] :
      names.filter(n => n === 'index.html' || /^tools\/.*\.html$/.test(n));
    if (game !== 'JY' && !pages.includes('index.html')) throw new Error('Missing entry: ' + game);
    for (const name of pages) {
      const path = join(root, name);
      const source = read(path);
      const result = game === 'JY' ? adaptWorker(source, files) :
        adaptPage(source, name, files, game === 'Shanhai' && name === 'index.html', name === 'index.html' ? mirrors : undefined);
      summary.overhead += Buffer.byteLength(result) - Buffer.byteLength(source);
      writeFileSync(path, result);
    }
  }
  // Legacy browsers load the existing MIT decoder lazily. Ship the attribution with it.
  if (summary.count) {
    const codec = join(site, 'shared/asset-codec');
    mkdirSync(codec, { recursive: true });
    for (const name of ['index.js', 'LICENSE']) {
      const source = join(site, 'JY/third-party/fflate', name);
      copyFileSync(source, join(codec, name));
      summary.overhead += readFileSync(source).length;
    }
  }
  return summary;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (process.argv.length !== 3) throw new Error('Expected one staging directory');
  const result = packSite(process.argv[2]);
  const savings = result.raw - result.packed - result.overhead;
  const log = 'Pages assets: ' + result.count + ' verified GLB/BIN files in ' + Object.keys(result.games).length +
    ' games. ' + savings.toLocaleString('en-US') + ' bytes saved after loader overhead. ' +
    'JY fallback models account for ' + result.backup.toLocaleString('en-US') + ' bytes before overhead.';
  console.log(log, result.games);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, log + '\n');
}
