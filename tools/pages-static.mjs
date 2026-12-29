// Protect native module and image requests that never pass through window.fetch.
// No navigation handling, persistent asset cache, game data or save routes.
import { brotliCompressSync, gzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, readdirSync, realpathSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAMES } from '../showcase/games.js';

const digest = data => createHash('sha256').update(data).digest('base64');
const here = fileURLToPath(new URL('../', import.meta.url));

export async function enableRecovery(folder, version) {
  const scope = 'https://egret.com/Demo/' + folder + '/';
  if (!location.href.startsWith(scope) || navigator.connection?.saveData) return;
  try {
    const sw = navigator.serviceWorker;
    if (!sw || !('integrity' in Request.prototype)) return;
    const path = scope + 'demo-static.js';
    const url = path + '?v=' + version;
    if (sw.controller?.scriptURL === url) return;
    const previous = await sw.getRegistration(scope);
    if (previous?.scope === scope && [previous.active, previous.installing, previous.waiting]
      .some(worker => worker && !worker.scriptURL.startsWith(path + '?v='))) return;
    const register = () => sw.register(url, { scope, updateViaCache: 'none' });
    let next;
    try { next = await register(); }
    catch (error) {
      // An interrupted worker download can leave every subsequent module
      // unprotected. Retry once, never on a policy or permission denial.
      if (error?.name !== 'TypeError') return;
      next = await register();
    }
    if (sw.controller?.scriptURL === url) return;
    const worker = next.installing ?? next.waiting ?? next.active;
    if (worker && worker.state !== 'activated') await new Promise(resolve => {
      worker.addEventListener('statechange', () => {
        if (worker.state === 'activated' || worker.state === 'redundant') resolve();
      });
    });
  } catch { /* Private browsing or unsupported workers use the existing loader. */ }
}

// One verified transfer for the menu's shared modules. The browser still
// links native ESM at the original URLs. Never concatenate executable code.
export function packTidewake(root, html, files) {
  const paths = [...new Set([...html.matchAll(/<link rel="modulepreload" href="\.\.\/(shared\/egret\/[a-f0-9]{40}\/[\w/.-]+\.js)">/g)]
    .map(match => match[1]))];
  if (!paths.length) return;
  const offsets = {};
  let length = 0;
  const parts = paths.map(path => {
    if (path.includes('..')) throw Error('Invalid startup URL ' + path);
    const bytes = readFileSync(join(root, path));
    // Two esbuild side-effect imports are intentionally empty. They still
    // need a successful module response before the browser can start.
    if (!bytes.length) files[path] = [0, 'sha256-' + digest(bytes), 'text/javascript'];
    if (files[path]?.[2] !== 'text/javascript') throw Error('Unverified startup URL ' + path);
    if (bytes.length !== files[path][0] || 'sha256-' + digest(bytes) !== files[path][1]) throw Error('Changed module ' + path);
    offsets[path] = length;
    length += bytes.length;
    return bytes;
  });
  if (length > 5 * 1024 * 1024) throw Error('Review Tidewake startup graph size');
  const raw = Buffer.concat(parts);
  const data = gzipSync(raw, { level: 9 });
  const name = 'Tidewake/engine-' + createHash('sha256').update(data).digest('hex').slice(0, 20) + '.pack';
  writeFileSync(join(root, name), data, { flag: 'wx' });
  // Optional HTTP representations, scoped to the two hashed startup files.
  // An ordinary static host still serves exactly the original ESM and gzip.
  const entry = html.match(/<script type="module" src="(src\/launch-[a-f0-9]{20}\.mjs)">/)?.[1];
  if (entry) {
    const script = join(root, 'Tidewake', entry);
    writeFileSync(script + '.br', brotliCompressSync(readFileSync(script)), { flag: 'wx' });
    writeFileSync(join(root, name + '.br'), brotliCompressSync(raw), { flag: 'wx' });
  }
  return { name, offsets, length, size: data.length, integrity: 'sha256-' + digest(data),
    sourceIntegrity: 'sha256-' + digest(raw) };
}

// Serialized only into Tidewake's worker. A single cancelled import must
// neither cancel the shared transfer nor consume a module recovery slot.
export function engineTransport(scope, pack) {
  let startup;
  async function download() {
    const controller = new AbortController();
    // A progressing transfer can legitimately take longer than five seconds.
    // Fetch integrity mode withholds the body until EOF, so authenticate the
    // bounded compressed body ourselves before decompressing any module.
    let idle;
    const progress = () => {
      clearTimeout(idle);
      idle = setTimeout(() => controller.abort(), 12000);
    };
    const deadline = setTimeout(() => controller.abort(), 60000);
    try {
      progress();
      const response = await scope.fetch(new URL('/Demo/' + pack.name, scope.location.origin), {
        mode: 'same-origin', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer',
        signal: controller.signal, priority: 'high',
        headers: { Accept: 'application/vnd.egret.modules, application/octet-stream' },
      });
      if (response.status !== 200 || !response.body) return;
      // Only the negotiated representation is already decoded by the HTTP
      // stack. Authenticate the exact bytes in either case before slicing.
      const plain = response.headers.get('Content-Type') === 'application/vnd.egret.modules';
      const data = new Uint8Array(plain ? pack.length : pack.size);
      const reader = response.body.getReader();
      let offset = 0;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (offset + value.byteLength > data.length) {
          controller.abort();
          return;
        }
        if (value.byteLength) progress();
        data.set(value, offset);
        offset += value.byteLength;
      }
      if (offset !== data.length) return;
      const hash = await crypto.subtle.digest('SHA-256', data);
      const expected = plain ? pack.sourceIntegrity : pack.integrity;
      if ('sha256-' + btoa(String.fromCharCode(...new Uint8Array(hash))) !== expected) return;
      if (plain) return data.buffer;
      const stream = new Response(data).body.pipeThrough(new DecompressionStream('gzip'));
      const bytes = await new Response(stream).arrayBuffer();
      if (bytes.byteLength === pack.length) return bytes;
    } finally {
      clearTimeout(idle);
      clearTimeout(deadline);
    }
  }
  // A first visit can start the shared request during installation. Do not
  // wait for the pack before activating the worker or starting the launch
  // script. No speculative transfer for background updates or other tabs.
  const loadPack = () => startup ??= download().catch(() => null);
  const home = 'https://egret.com/Demo/Tidewake/';
  if (scope.registration?.scope === home) scope.addEventListener('install', event => {
    if (scope.registration.active || scope.navigator.connection?.saveData ||
        typeof DecompressionStream !== 'function' || typeof TransformStream !== 'function' ||
        !('integrity' in Request.prototype)) return;
    event.waitUntil(scope.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(windows => {
      if (windows.some(client => client.url.startsWith(home))) void loadPack();
    }).catch(() => {})); // The first module request can always start it instead.
  });
  return async (request, path, record) => {
    if (!Object.hasOwn(pack.offsets, path) || typeof DecompressionStream !== 'function') return;
    request.signal.throwIfAborted();
    const bytes = await loadPack();
    request.signal.throwIfAborted();
    if (!bytes) return;
    const start = pack.offsets[path];
    return new Response(new Uint8Array(bytes, start, record[0]), {
      headers: { 'Content-Type': record[2], 'Cache-Control': 'no-store' },
    });
  };
}

export function protectStatic(scope, files, transport) {
  const origin = 'https://egret.com';
  if (scope.location.origin !== origin) return;
  scope.addEventListener('install', event => event.waitUntil(scope.skipWaiting()));
  scope.addEventListener('activate', event => event.waitUntil(scope.clients.claim()));

  // A wide modulepreload graph can otherwise start dozens of recovery timers
  // while the files are still waiting for their turn on one HTTP/2 connection.
  let modules = 0;
  const queue = [];
  async function readModule(request, path, record) {
    if (transport && !new URL(request.url).search) {
      const response = await transport(request, path, record);
      if (response) return response;
    }
    if (modules < 6) ++modules;
    else await new Promise(resolve => queue.push(resolve));
    try {
      return await read(request, path, record);
    } finally {
      if (queue.length) queue.shift()();
      else --modules;
    }
  }

  async function read(request, path, [bytes, integrity, mime]) {
    const local = new AbortController(), remote = new AbortController();
    const cancel = () => { local.abort(); remote.abort(); };
    const signal = request.signal;
    signal.throwIfAborted();
    signal.addEventListener('abort', cancel, { once: true });
    let timer, deadline, begin;
    const gate = new Promise(resolve => { begin = resolve; });
    const progress = () => { clearTimeout(timer); timer = setTimeout(begin, 12000); };
    progress();
    // Once headers are returned to the browser a broken module body cannot
    // be retried. Finish this bounded read before committing either source.
    const first = (async () => {
      const response = await scope.fetch(request, { signal: local.signal, redirect: 'error' });
      if (response.status >= 500 || response.status === 408) throw Error('Static source unavailable');
      if (response.status !== 200 || !response.body || response.redirected) return response;
      const incoming = response.body.pipeThrough(new TransformStream({
        transform(chunk, controller) { progress(); controller.enqueue(chunk); },
      }));
      const body = await new Response(incoming).arrayBuffer();
      // A gateway may report its truncated copy as a complete 200. Compare
      // decoded bytes, never the compressed Content-Length of the wire body.
      if (body.byteLength < bytes) throw Error('Truncated static file');
      const headers = new Headers(response.headers);
      headers.delete('Content-Encoding');
      headers.set('Content-Length', String(body.byteLength));
      return new Response(body, { headers });
    })().catch(error => { begin(); throw error; });

    const second = gate.then(async () => {
      remote.signal.throwIfAborted();
      deadline = setTimeout(() => remote.abort(), 120000);
      const url = new URL('/Demo/' + path, origin);
      url.searchParams.set('v', integrity.slice(7, 23));
      const response = await scope.fetch(url, {
        credentials: 'omit', mode: 'same-origin', cache: 'reload', referrerPolicy: 'no-referrer', redirect: 'error',
        integrity, signal: remote.signal,
      });
      if (response.status !== 200) throw Error('No verified copy');
      const data = await response.arrayBuffer();
      if (data.byteLength !== bytes) throw Error('Incomplete copy');
      // A synthetic response keeps import.meta.url and all relative module
      // resolutions at the requested game origin, including module Workers.
      return new Response(data, { headers: { 'Content-Type': mime, 'Cache-Control': 'no-store' } });
    });
    try {
      return await Promise.any([first, second]);
    } catch (error) {
      signal.throwIfAborted();
      throw error.errors?.[0] ?? error;
    } finally {
      clearTimeout(timer);
      clearTimeout(deadline);
      signal.removeEventListener('abort', cancel);
      cancel();
      begin();
    }
  }

  scope.addEventListener('fetch', event => {
    const request = event.request;
    if (request.method !== 'GET' || request.mode === 'navigate' || request.integrity ||
        typeof TransformStream !== 'function' ||
        request.headers.has('range') || request.headers.has('authorization') ||
        scope.navigator.connection?.saveData || !('integrity' in Request.prototype)) return;
    const url = new URL(request.url);
    if (url.origin !== origin || !url.pathname.startsWith('/Demo/')) return;
    const path = url.pathname.slice(6);
    if (!Object.hasOwn(files, path)) return;
    const record = files[path];
    event.respondWith(record[2] === 'text/javascript' ? readModule(request, path, record) : read(request, path, record));
  });
}

const mime = {
  mjs: 'text/javascript', js: 'text/javascript', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg',
  wasm: 'application/wasm', gz: 'application/gzip', woff2: 'font/woff2',
};

export function stageRecovery(directory) {
  const root = realpathSync(directory);
  if (root === realpathSync(here) || existsSync(join(root, '.git')) || existsSync(join(root, 'pages-version.json')) ||
      !existsSync(join(root, 'showcase/games.js'))) throw Error('Expected an unstamped Pages stage');
  const folders = new Set(GAMES.map(g => g.folder).filter(name => name !== 'JY'));
  const assets = new Map();
  for (const item of readdirSync(root, { recursive:true, withFileTypes:true })) {
    if (item.isSymbolicLink()) throw Error('Unexpected link in stage');
    if (!item.isFile()) continue;
    const file = join(item.parentPath, item.name);
    const name = relative(root, file).split(sep).join('/');
    const [folder] = name.split('/');
    if (!folders.has(folder) && !name.startsWith('shared/egret/')) continue;
    if (!/^[A-Za-z0-9._/-]+$/.test(name) || /\/(test|tools|vendor|doc|docs)\//.test(name)) continue;
    // Manifest fonts verify both their bytes and the final response URL.
    // The browser retains the original URL only across a worker response.
    const font = /^InquestScrolls\/assets\/fonts\/build\/blobs\/sha256\/[a-f0-9]{64}$/.test(name);
    const type = font ? 'application/octet-stream' :
      name === 'InquestScrolls/assets/fonts/song-chars.txt' ? 'text/plain;charset=utf-8' : mime[name.split('.').at(-1)];
    if (typeof type !== 'string') continue;
    const data = readFileSync(file);
    // Private compatibility aliases and their bridge aren't on the launch path.
    if (folder === 'shared' && (name.endsWith('/compat.js') || /from ['"](?:\.\.\/)+compat\.js['"]/.test(data.toString()))) continue;
    // A failed 200-byte re-export stops the entire module graph too.
    if ((!data.length || data.length < 8192 && type !== 'text/javascript') ||
        data.length > (name === 'InquestScrolls/runtime/canvaskit/canvaskit.wasm' ? 9 : 5) * 1024 * 1024) continue;
    if (!assets.has(folder)) assets.set(folder, {});
    assets.get(folder)[name] = [data.length, 'sha256-' + digest(data), type];
  }
  const written = [];
  for (const folder of folders) {
    const page = join(root, folder, 'index.html');
    if (!existsSync(page) || !assets.has(folder)) continue;
    const html = readFileSync(page, 'utf8');
    const indexes = [...html.matchAll(/<script type="module"([^>]*)>/g)];
    if (indexes.length !== 1 || html.includes('demoStaticReady')) continue;
    const [tag, attrs] = indexes[0];
    const src = attrs.match(/^ src="([a-zA-Z0-9._/?=-]+)"( onerror="window.showCampusRetry\(\)")?$/);
    if (attrs && !src) continue;
    const table = { ...assets.get(folder), ...(html.includes('../shared/egret/') ? assets.get('shared') : {}) };
    const pack = folder === 'Tidewake' && packTidewake(root, html, table);
    const transport = pack ? ',(' + engineTransport + ')(self,' + JSON.stringify(pack) + ')' : '';
    const worker = '(' + protectStatic + ')(self,' + JSON.stringify(table) + transport + ');\n';
    const version = digest(worker).replace(/[^a-zA-Z0-9]/g, '').slice(0, 20);
    // Speculative preloads can retain a failed response even after a worker
    // has taken control. Restore the hints before the first module executes.
    const register = '<script>globalThis.demoStaticReady=(async()=>{if(location.origin==="https://egret.com")' +
      '{let timer;try{await Promise.race([(' + enableRecovery + ')("' + folder + '","' + version + '"),' +
      'new Promise(r=>{timer=setTimeout(r,20000)})]);}finally{clearTimeout(timer)}}';
    // On slow connections start registration before the long Tidewake import
    // map and module list arrive. Only release hints after parsing them all.
    const early = pack && html.includes('<script type="importmap">');
    const hints =
      'for(const link of document.querySelectorAll("link[data-demo-hint]")){' +
      'link.rel=link.dataset.demoHint;link.removeAttribute("data-demo-hint");}';
    const wait = early
      ? '<script>globalThis.demoStaticReady=globalThis.demoStaticReady.then(()=>{' + hints + '})</script>'
      : register + hints + '})()</script>';
    const barrier = 'await globalThis.demoStaticReady;\n';
    const open = src ? 'await import(' + JSON.stringify('./' + src[1].replace(/^\.\//, '')) + ').catch(e=>{' +
      (src[2] ? 'window.showCampusRetry();' : 'globalThis.egretLaunch?.fail();') + 'throw e;});' : '';
    // Both conditional bundle lists create links in the head before boot.
    // An early failed preload poisons that URL in the document's module map.
    const staged = ['NineProvinces', 'StarBanner'].includes(folder)
      ? html.replace(/link\.rel\s*=\s*'modulepreload';/g, "link.dataset.demoHint = 'modulepreload';")
      : early ? html.replace('<script type="importmap">', () => register + '})()</script>\n<script type="importmap">') : html;
    const next = staged.replace(/(<link\b[^>]*?\s)rel="((?:module)?preload)"/gi, '$1data-demo-hint="$2"')
      .replace('</head>', () => wait + '\n</head>').replace(tag, () => '<script type="module">' + barrier + open);
    if (!next.includes('globalThis.demoStaticReady=')) throw Error('No head in ' + folder);
    writeFileSync(join(root, folder, 'demo-static.js'), worker, { flag:'wx' });
    writeFileSync(page, next);
    written.push(folder);
  }
  return written;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  console.log('Static recovery:', stageRecovery(process.argv[2]));
}
