// Compact a disposable Pages export after all source and bundle checks.
import { createHash } from 'node:crypto';
import {
  appendFileSync, copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync,
  realpathSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { join, posix, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync, gzipSync } from 'node:zlib';
import { assetTransport, recoverPacks, routePictures } from './pages-transport.mjs';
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
  // Start the official mirror through the game's existing streamed pack path.
  // recoverPacks can then switch mid-transfer. Other hosts retain native XHR.
  let html = replaceOnce(source, "if(result.error&&retry&&typeof pagesAssets!=='undefined'){",
    "if((result.fetchHero||result.error)&&retry&&typeof pagesAssets!=='undefined'){");
  html = replaceOnce(html, "request.open('GET',file);", [
    'const packedHero=pagesAssets.locate(file);',
    "    if(location.origin==='https://egret.com'&&location.pathname.startsWith('/Demo/Shanhai/')&&",
    '       packedHero?.integrity&&packedHero.length<=limit)return settle({fetchHero:true});',
    "    request.open('GET',packedHero.url);",
  ].join('\n'));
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

// These public files are needed before browser-sw controls the game. Only
// pin the title and decoders, never the archive, imported files or saves.
const jyDecoder = 'browser/vendor/sevenzip-wasm/sevenzip-wasm.wasm';
const jyBoot = new Set([jyDecoder, 'third-party/sql.js/sql-wasm-browser.wasm',
  'web/title-art/jianghu-script.png', 'web/title-art/wuxia-dawn.webp',
  'web/title-art/jade-peaks.webp', 'web/title-art/cinnabar.webp']);

function jyTransport(table) {
  const request = '(' + recoverPacks + ')(self.fetch.bind(self), "JY/")';
  return table ? '(' + routePictures + ')(' + request + ', "JY", ' + JSON.stringify(table) + ')' : request;
}

export function adaptWorker(source, files, table) {
  const call = 'fetch(new URL(shippedGameFile(path), root),';
  const transport = "import { gunzipSync as unpackPages } from './third-party/fflate/index.js';\n" +
    (table ? 'self.fetch = ' + jyTransport(table) + ';\n' : '') +
    'const pagesAssets = (' + assetTransport + ')(new URL("./web/", import.meta.url), ' +
    JSON.stringify(files) + ', ' + (table ? 'self.fetch' : jyTransport()) + ', () => unpackPages);\n';
  return transport + replaceOnce(source, call, 'pagesAssets.fetchAsset(new URL(shippedGameFile(path), root),');
}

export function adaptPage(source, name, files, hero, mirrors, game, pictures) {
  const depth = posix.dirname(name).split('/').filter(x => x !== '.').length;
  const prefix = '../'.repeat(depth);
  const fallback = "async () => (await import('" + prefix + "../shared/asset-codec/index.js')).gunzipSync";
  const fetch = 'globalThis.fetch.bind(globalThis)';
  const local = mirrors && Object.keys(mirrors).length
    ? '(' + snowAssetRoute + ')(' + fetch + ', ' + JSON.stringify(mirrors) + ')' : fetch;
  const recover = game ? '(' + recoverPacks + ')(' + local + ', ' + JSON.stringify(game + '/') + ')' : local;
  const request = pictures ? '(' + routePictures + ')(' + recover + ', ' + JSON.stringify(game) + ', ' + JSON.stringify(pictures) + ')' : recover;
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
  const integrity = 'sha256-' + createHash('sha256').update(packed).digest('base64');
  return { packed, entry: [bytes.length, digest(bytes).slice(0, 16), packed.length, integrity] };
}

export function packSite(directory) {
  const site = realpathSync(directory);
  if (site === realpathSync(repository) || existsSync(join(site, '.git')) ||
      !existsSync(join(site, 'showcase/games.js')) || existsSync(join(site, 'pages-version.json'))) {
    throw new Error('Expected an unstamped, disposable Pages export, never a checkout');
  }
  const groups = new Map();
  const art = new Map();
  const withArt = new Set(['FiveRegiments', 'SkyboundPress', 'StarBanner', 'LanternShadows', 'OneScroll',
    'Rally', 'FengshenChronicle', 'NezhaSea', 'LoveElective', 'InquestScrolls', 'PeachCreek']);
  const unreviewed = new Set();
  for (const item of readdirSync(site, { recursive: true, withFileTypes: true })) {
    if (item.isSymbolicLink()) throw new Error('Unexpected symlink in export');
    if (!item.isFile()) continue;
    const [game, ...segments] = relative(site, join(item.parentPath, item.name)).split(sep);
    const name = segments.join('/');
    const font = game === 'InquestScrolls' && /^assets\/fonts\/build\/blobs\/sha256\/[a-f0-9]{64}$/.test(name);
    if ((game === 'JY' && jyBoot.has(name)) || font || (withArt.has(game) && /^assets\/[a-zA-Z0-9_./-]+\.(png|webp|jpg|json|tmj)$/.test(name))) {
      if (game === 'LoveElective' && name !== 'assets/characters/remake/cover.webp') continue;
      const data = readFileSync(join(site, game, name));
      if (data.length > 0 && data.length <= 4 * 1024 * 1024) {
        if (!art.has(game)) art.set(game, Object.create(null));
        art.get(game)[name] = [data.length, 'sha256-' + createHash('sha256').update(data).digest('base64')];
      }
    }
    if (!/\.(?:glb|bin|html)$/i.test(name)) continue;
    if (!reviewed.has(game) && !(withArt.has(game) && name === 'index.html')) {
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
      // These already have a dedicated, early race on slow connections.
      const earlyRace = game === 'SnowTemple' && packed.length >= 256 * 1024;
      if (earlyRace) mirrors[name + '.pack'] = entry[3];
      writeFileSync(path + '.pack', packed, { flag: 'wx' });
      unlinkSync(path);
      files[game === 'JY' ? name.slice(4) : name] = earlyRace ? entry.slice(0, 2) : entry;
      summary.raw += bytes.length;
      summary.packed += packed.length;
      summary.count++;
      if (game === 'JY' && /^web\/jyx2\/(actors|home3d-actors|inn3d-actors)\//.test(name)) {
        summary.backup += bytes.length - packed.length;
      }
    }
    const count = Object.keys(files).length;
    if (!count && !art.has(game)) continue;
    if (count) summary.games[game] = count;
    const startup = game === 'JY' && art.get(game);
    if (startup) {
      const decoder = startup[jyDecoder];
      delete startup[jyDecoder];
      for (const name of ['index.html', 'browser/sevenzip-worker.js']) {
        const path = join(root, name);
        const script = 'self.fetch = ' + jyTransport(name === 'index.html' ? startup : { [jyDecoder]: decoder }) + ';\n';
        const before = read(path);
        const after = name === 'index.html' ? replaceOnce(before, '<meta charset="utf-8">', '<meta charset="utf-8">\n<script>\n' + script + '</script>') : script + before;
        summary.overhead += Buffer.byteLength(after) - Buffer.byteLength(before);
        writeFileSync(path, after);
      }
    }
    const pages = game === 'JY' ? ['browser-sw.mjs'] :
      names.filter(n => n === 'index.html' || /^tools\/.*\.html$/.test(n));
    if (game !== 'JY' && !pages.includes('index.html')) throw new Error('Missing entry: ' + game);
    for (const name of pages) {
      const path = join(root, name);
      const source = read(path);
      const result = game === 'JY' ? adaptWorker(source, files, startup) : name === 'index.html' ?
        adaptPage(source, name, files, game === 'Shanhai', mirrors, game, art.get(game)) :
        adaptPage(source, name, Object.fromEntries(Object.entries(files).map(([k, v]) => [k, v.slice(0, 2)])));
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
